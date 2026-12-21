// Scriptorium : point d entree Tauri (lot T2, squelette).
// Pour l instant, la fenetre affiche l interface actuelle (dist/renderer) ;
// les commandes qui remplaceront window.api arrivent dans les lots suivants.
// Aucune ecriture sur le disque dans ce lot.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;

// Dossier des donnees : le meme que la version Electron (%APPDATA%\scriptorium),
// pour que projets, sauvegardes et reglages restent a leur place.
// Tests automatiques : SCRIPTORIUM_USER_DATA (version de developpement seulement).
fn user_data_dir() -> PathBuf {
    if cfg!(debug_assertions) {
        if let Ok(dir) = std::env::var("SCRIPTORIUM_USER_DATA") {
            let path = PathBuf::from(dir);
            if path.is_absolute() {
                return path;
            }
        }
    }
    let base = std::env::var("APPDATA").map(PathBuf::from).unwrap_or_else(|_| PathBuf::from("."));
    base.join("scriptorium")
}

#[tauri::command]
fn user_data_path() -> String {
    user_data_dir().to_string_lossy().to_string()
}

#[tauri::command]
fn app_version(app: tauri::AppHandle) -> String {
    app.package_info().version.to_string()
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![user_data_path, app_version])
        .run(tauri::generate_context!())
        .expect("Scriptorium : demarrage impossible");
}
