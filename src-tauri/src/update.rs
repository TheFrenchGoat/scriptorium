// src-tauri/src/update.rs
// Lot T11c2: mises a jour signees (GitHub). L interface garde l etat,
// ce module cherche, telecharge, verifie la signature et installe.

use std::sync::atomic::{AtomicU8, Ordering};
use std::sync::Mutex;
use std::time::Duration;

use tauri_plugin_updater::{Update, UpdaterExt};

static FOUND: Mutex<Option<Update>> = Mutex::new(None);
static BYTES: Mutex<Option<Vec<u8>>> = Mutex::new(None);
static PERCENT: AtomicU8 = AtomicU8::new(0);

// Tests (version de developpement): adresse puis cle publique d essai.
fn test_settings() -> Option<(String, String)> {
    let dir = crate::test_data_dir()?;
    let text = std::fs::read_to_string(dir.join("test-update.txt")).ok()?;
    let mut lines = text.lines();
    Some((lines.next()?.trim().to_string(), lines.next()?.trim().to_string()))
}

fn found() -> Result<Update, String> {
    let guard = FOUND.lock().map_err(|error| error.to_string())?;
    guard.clone().ok_or_else(|| "aucune mise a jour".to_string())
}

// Version disponible, ou rien.
#[tauri::command]
pub async fn update_check(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let test = test_settings();
    if cfg!(debug_assertions) && test.is_none() {
        return Err("dev".to_string());
    }
    let handle = app.clone();
    let mut builder = app
        .updater_builder()
        .timeout(Duration::from_secs(30))
        .on_before_exit(move || {
            crate::grammar::stop();
            handle.cleanup_before_exit();
        });
    if let Some((url, pubkey)) = test {
        let url = url.parse().map_err(|_| "adresse refusee".to_string())?;
        builder = builder
            .endpoints(vec![url])
            .map_err(|error| error.to_string())?
            .pubkey(pubkey);
    }
    let updater = builder.build().map_err(|error| error.to_string())?;
    let result = updater.check().await.map_err(|error| error.to_string())?;
    let version = result.as_ref().map(|update| update.version.clone());
    let stored = result.map(|mut update| {
        update.timeout = Some(Duration::from_secs(600));
        update
    });
    *FOUND.lock().map_err(|error| error.to_string())? = stored;
    *BYTES.lock().map_err(|error| error.to_string())? = None;
    Ok(version)
}

// Le telechargement est refuse si la signature ne correspond pas.
#[tauri::command]
pub async fn update_download() -> Result<(), String> {
    let update = found()?;
    PERCENT.store(0, Ordering::SeqCst);
    let mut done: u64 = 0;
    let bytes = update
        .download(
            move |chunk, total| {
                done += chunk as u64;
                if let Some(total) = total.filter(|total| *total > 0) {
                    PERCENT.store((done * 100 / total).min(100) as u8, Ordering::SeqCst);
                }
            },
            || {},
        )
        .await
        .map_err(|error| error.to_string())?;
    *BYTES.lock().map_err(|error| error.to_string())? = Some(bytes);
    Ok(())
}

#[tauri::command]
pub fn update_progress() -> u8 {
    PERCENT.load(Ordering::SeqCst)
}

// Lance l installateur puis quitte le programme.
#[tauri::command(async)]
pub fn update_install() -> Result<(), String> {
    let update = found()?;
    let bytes = BYTES
        .lock()
        .map_err(|error| error.to_string())?
        .clone()
        .ok_or_else(|| "mise a jour non telechargee".to_string())?;
    // Tests: la version est notee, rien n est installe.
    if let Some(dir) = crate::test_data_dir() {
        return std::fs::write(dir.join("test-install.txt"), update.version)
            .map_err(|error| error.to_string());
    }
    update.install(bytes).map_err(|error| error.to_string())
}
