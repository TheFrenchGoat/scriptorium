// src-tauri/src/disk.rs
// Lot T5a : acces au disque pour l interface, limite au dossier de donnees.
// Les chemins sont relatifs a ce dossier. Seules les sauvegardes peuvent etre effacees.

use std::ffi::OsStr;
use std::fs;
use std::io::{self, ErrorKind, Write};
use std::path::{Component, Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::thread;
use std::time::Duration;

static TEMP_COUNTER: AtomicU64 = AtomicU64::new(0);

#[derive(serde::Serialize)]
pub struct Entry {
    name: String,
    #[serde(rename = "isFile")]
    is_file: bool,
}

// Refuse tout chemin qui pourrait sortir du dossier de donnees.
fn resolve(relative: &str) -> Result<PathBuf, String> {
    let path = Path::new(relative);
    let normal = path.components().all(|part| matches!(part, Component::Normal(_)));
    if relative.is_empty() || relative.contains(":") || !normal {
        return Err(format!("chemin refuse: {}", relative));
    }
    Ok(crate::user_data_dir().join(path))
}

fn message(action: &str, error: io::Error) -> String {
    format!("{}: {}", action, error)
}

// Reessaie si un antivirus ou l indexation retient le fichier.
fn retry<T>(mut action: impl FnMut() -> io::Result<T>) -> io::Result<T> {
    let mut attempt: u64 = 1;
    loop {
        match action() {
            Err(error)
                if attempt < 5
                    && (error.kind() == ErrorKind::PermissionDenied
                        || error.raw_os_error() == Some(32)) =>
            {
                thread::sleep(Duration::from_millis(100 * attempt));
                attempt += 1;
            }
            result => return result,
        }
    }
}

// Ecriture securisee : fichier temporaire complet, puis remplacement.
fn write_atomic(target: &Path, content: &str) -> io::Result<()> {
    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent)?;
    }
    let mut temp_name = target.as_os_str().to_os_string();
    temp_name.push(format!(
        ".{}-{}.tmp",
        std::process::id(),
        TEMP_COUNTER.fetch_add(1, Ordering::SeqCst)
    ));
    let temp = PathBuf::from(temp_name);
    let written = fs::File::create(&temp).and_then(|mut file| {
        file.write_all(content.as_bytes())?;
        file.sync_all()
    });
    let result = written.and_then(|()| retry(|| fs::rename(&temp, target)));
    if result.is_err() {
        // Seul notre fichier temporaire est retire.
        let _ = fs::remove_file(&temp);
    }
    result
}

// None si le fichier n existe pas.
#[tauri::command(async)]
pub fn data_read_text(path: String) -> Result<Option<String>, String> {
    let target = resolve(&path)?;
    match retry(|| fs::read(&target)) {
        Ok(bytes) => Ok(Some(String::from_utf8_lossy(&bytes).into_owned())),
        Err(error) if error.kind() == ErrorKind::NotFound => Ok(None),
        Err(error) => Err(message("lecture", error)),
    }
}

#[tauri::command(async)]
pub fn data_write_text(path: String, content: String) -> Result<(), String> {
    let target = resolve(&path)?;
    write_atomic(&target, &content).map_err(|error| message("ecriture", error))
}

// Liste vide si le dossier n existe pas.
#[tauri::command(async)]
pub fn data_list(path: String) -> Result<Vec<Entry>, String> {
    let target = resolve(&path)?;
    let reader = match fs::read_dir(&target) {
        Ok(reader) => reader,
        Err(error) if error.kind() == ErrorKind::NotFound => return Ok(Vec::new()),
        Err(error) => return Err(message("liste", error)),
    };
    let mut entries = Vec::new();
    for item in reader {
        let item = item.map_err(|error| message("liste", error))?;
        let kind = item.file_type().map_err(|error| message("liste", error))?;
        entries.push(Entry {
            name: item.file_name().to_string_lossy().into_owned(),
            is_file: kind.is_file(),
        });
    }
    Ok(entries)
}

#[tauri::command(async)]
pub fn data_exists(path: String) -> Result<bool, String> {
    resolve(&path)?
        .try_exists()
        .map_err(|error| message("recherche", error))
}

#[tauri::command(async)]
pub fn data_mkdir(path: String) -> Result<(), String> {
    let target = resolve(&path)?;
    fs::create_dir_all(&target).map_err(|error| message("dossier", error))
}

// Ne remplace jamais un fichier deja present.
#[tauri::command(async)]
pub fn data_rename(from: String, to: String) -> Result<(), String> {
    let source = resolve(&from)?;
    let destination = resolve(&to)?;
    if destination.exists() {
        return Err(format!("destination deja presente: {}", to));
    }
    retry(|| fs::rename(&source, &destination)).map_err(|error| message("renommage", error))
}

// Lot T6 : effacement limite au dossier backups.
fn backup_path(relative: &str, parts: usize) -> Result<PathBuf, String> {
    let mut components = Path::new(relative).components();
    let first = components.next();
    if first != Some(Component::Normal(OsStr::new("backups"))) || components.count() + 1 != parts {
        return Err(format!("chemin refuse: {}", relative));
    }
    resolve(relative)
}

// Un fichier backups/projet/nom.json seulement.
#[tauri::command(async)]
pub fn data_delete_backup(path: String) -> Result<(), String> {
    if !path.ends_with(".json") {
        return Err(format!("chemin refuse: {}", path));
    }
    let target = backup_path(&path, 3)?;
    retry(|| fs::remove_file(&target)).map_err(|error| message("suppression", error))
}

// Un dossier backups/projet vide seulement.
#[tauri::command(async)]
pub fn data_remove_backup_dir(path: String) -> Result<(), String> {
    let target = backup_path(&path, 2)?;
    fs::remove_dir(&target).map_err(|error| message("suppression", error))
}
