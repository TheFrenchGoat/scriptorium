// src-tauri/src/files.rs
// Lot T7a : fenetres de fichiers. Seul un chemin choisi par l utilisateur
// dans une de ces fenetres peut recevoir un export.

use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

static APPROVED: Mutex<Vec<PathBuf>> = Mutex::new(Vec::new());
const MAX_COVER_BYTES: u64 = 30 * 1024 * 1024;

#[derive(serde::Deserialize)]
pub struct Filter {
    name: String,
    extensions: Vec<String>,
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Options {
    title: Option<String>,
    default_path: Option<String>,
    filters: Option<Vec<Filter>>,
}

// Tests (version de developpement) : la reponse est lue dans test-dialog.txt,
// aucune fenetre n est ouverte.
fn test_choice() -> Option<Option<PathBuf>> {
    let dir = crate::test_data_dir()?;
    let text = fs::read_to_string(dir.join("test-dialog.txt")).unwrap_or_default();
    let text = text.trim();
    Some(if text.is_empty() { None } else { Some(PathBuf::from(text)) })
}

fn dialog(window: &tauri::WebviewWindow, options: Options) -> rfd::FileDialog {
    let mut dialog = rfd::FileDialog::new().set_parent(window);
    if let Some(title) = options.title {
        dialog = dialog.set_title(title);
    }
    if let Some(default_path) = options.default_path {
        let path = Path::new(&default_path);
        if let Some(parent) = path.parent().filter(|parent| parent.is_dir()) {
            dialog = dialog.set_directory(parent);
        }
        if let Some(name) = path.file_name() {
            dialog = dialog.set_file_name(name.to_string_lossy());
        }
    }
    for filter in options.filters.unwrap_or_default() {
        dialog = dialog.add_filter(filter.name, &filter.extensions);
    }
    dialog
}

fn approve(chosen: Option<PathBuf>) -> Option<String> {
    let path = chosen?;
    if let Ok(mut list) = APPROVED.lock() {
        list.push(path.clone());
    }
    Some(path.to_string_lossy().into_owned())
}

#[tauri::command(async)]
pub fn pick_save(window: tauri::WebviewWindow, options: Options) -> Option<String> {
    approve(match test_choice() {
        Some(choice) => choice,
        None => dialog(&window, options).save_file(),
    })
}

#[tauri::command(async)]
pub fn pick_open(window: tauri::WebviewWindow, options: Options) -> Option<String> {
    approve(match test_choice() {
        Some(choice) => choice,
        None => dialog(&window, options).pick_file(),
    })
}

// Fichier temporaire complet, puis remplacement : jamais de fichier a moitie ecrit.
#[tauri::command(async)]
pub fn export_write(path: String, data: Vec<u8>) -> Result<(), String> {
    let target = PathBuf::from(&path);
    let allowed = APPROVED.lock().map(|list| list.contains(&target)).unwrap_or(false);
    if !allowed {
        return Err(format!("chemin non choisi par l utilisateur: {}", path));
    }
    let mut temp_name = target.as_os_str().to_os_string();
    temp_name.push(format!(".{}.tmp", std::process::id()));
    let temp = PathBuf::from(temp_name);
    let result = fs::File::create(&temp)
        .and_then(|mut file| {
            file.write_all(&data)?;
            file.sync_all()
        })
        .and_then(|()| fs::rename(&temp, &target));
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result.map_err(|error| format!("ecriture: {}", error))
}

// Image de couverture : seuls un JPEG ou un PNG de 30 Mo au plus sont rendus.
#[tauri::command(async)]
pub fn read_cover(path: String) -> tauri::ipc::Response {
    let fits = fs::metadata(&path)
        .map(|meta| meta.is_file() && meta.len() <= MAX_COVER_BYTES)
        .unwrap_or(false);
    let mut data = if fits { fs::read(&path).unwrap_or_default() } else { Vec::new() };
    let png = data.len() > 8 && data.starts_with(&[0x89, 0x50, 0x4e, 0x47]);
    let jpeg = data.len() > 3 && data.starts_with(&[0xff, 0xd8, 0xff]);
    if !png && !jpeg {
        data.clear();
    }
    tauri::ipc::Response::new(data)
}

// Lot T7b : contenu d un fichier choisi par l utilisateur (import).
const MAX_IMPORT_BYTES: u64 = 200 * 1024 * 1024;

#[tauri::command(async)]
pub fn import_read(path: String) -> Result<tauri::ipc::Response, String> {
    let source = PathBuf::from(&path);
    let allowed = APPROVED.lock().map(|list| list.contains(&source)).unwrap_or(false);
    if !allowed {
        return Err(format!("chemin non choisi par l utilisateur: {}", path));
    }
    let meta = fs::metadata(&source).map_err(|error| format!("lecture: {}", error))?;
    if !meta.is_file() || meta.len() > MAX_IMPORT_BYTES {
        return Err("fichier trop volumineux ou illisible".to_string());
    }
    let data = fs::read(&source).map_err(|error| format!("lecture: {}", error))?;
    Ok(tauri::ipc::Response::new(data))
}


// Avertissement au demarrage (projet abime ou illisible). Dans les tests,
// le message est note dans test-warning.txt, sans ouvrir de fenetre.
#[tauri::command(async)]
pub fn warn_user(window: tauri::WebviewWindow, message: String) {
    if let Some(dir) = crate::test_data_dir() {
        let _ = fs::write(dir.join("test-warning.txt"), message);
        return;
    }
    rfd::MessageDialog::new()
        .set_parent(&window)
        .set_level(rfd::MessageLevel::Warning)
        .set_title("Scriptorium")
        .set_description(message)
        .show();
}
