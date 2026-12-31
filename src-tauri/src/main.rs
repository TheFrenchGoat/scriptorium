// Scriptorium : point d entree Tauri.
// Lot T2 : la fenetre affiche l interface actuelle (dist/renderer).
// Lot T3 : la fenetre est creee ici (et non par tauri.conf.json) pour que les
// tests automatiques puissent, dans la version de developpement seulement,
// ranger la memoire du navigateur dans leur dossier temporaire et ouvrir un
// port de debogage sur lequel Playwright se branche.
// Lot T5a : lecture et ecriture dans le dossier de donnees (voir disk.rs).

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;
use std::time::Duration;
use tauri::{Manager, WebviewWindowBuilder, WindowEvent};

mod disk;
mod files;
mod menu;
mod pdf;
mod system;
mod grammar;
mod update;
mod usage;

// Reglages par defaut de WebView2 dans Tauri, gardes quand on en ajoute un.
const WEBVIEW_DEFAULT_ARGS: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection";

// Dossier de test (version de developpement seulement) : SCRIPTORIUM_USER_DATA.
fn test_data_dir() -> Option<PathBuf> {
    if !cfg!(debug_assertions) {
        return None;
    }
    let dir = std::env::var("SCRIPTORIUM_USER_DATA").ok()?;
    let path = PathBuf::from(dir);
    if path.is_absolute() {
        Some(path)
    } else {
        None
    }
}

// Port de debogage des tests (version de developpement seulement).
fn test_debug_port() -> Option<u16> {
    if !cfg!(debug_assertions) {
        return None;
    }
    std::env::var("SCRIPTORIUM_DEBUG_PORT").ok()?.trim().parse::<u16>().ok()
}

// Dossier des donnees : le meme que la version Electron (%APPDATA%/scriptorium),
// pour que projets, sauvegardes et reglages restent a leur place.
fn user_data_dir() -> PathBuf {
    if let Some(dir) = test_data_dir() {
        return dir;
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

// Lot T5d: la fenetre se ferme apres l enregistrement.
static CLOSING: AtomicBool = AtomicBool::new(false);
// Delai maximal si l interface ne repond pas.
const CLOSE_TIMEOUT: Duration = Duration::from_secs(16);

#[tauri::command]
fn close_ready(window: tauri::WebviewWindow) {
    let _ = window.destroy();
}

// Demande de fermeture pour les tests (version de developpement seulement).
#[tauri::command]
fn test_close(window: tauri::WebviewWindow) {
    if cfg!(debug_assertions) {
        let _ = window.close();
    }
}

fn on_window_event(window: &tauri::Window, event: &WindowEvent) {
    if let WindowEvent::CloseRequested { api, .. } = event {
        api.prevent_close();
        if CLOSING.swap(true, Ordering::SeqCst) {
            return;
        }
        if let Some(view) = window.app_handle().get_webview_window(window.label()) {
            if view.eval("window.__scriptoriumBeforeClose && window.__scriptoriumBeforeClose()").is_err() {
                let _ = view.destroy();
                return;
            }
        }
        let target = window.clone();
        thread::spawn(move || {
            thread::sleep(CLOSE_TIMEOUT);
            let _ = target.destroy();
        });
    }
}

// Reglages communs a toutes les fenetres : WebView2 exige les memes pour
// la fenetre principale et la fenetre cachee du PDF (lot T8).
fn configure<'a, R: tauri::Runtime, M: Manager<R>>(
    mut builder: WebviewWindowBuilder<'a, R, M>,
) -> WebviewWindowBuilder<'a, R, M> {
    if let Some(dir) = test_data_dir() {
        builder = builder.data_directory(dir.join("webview"));
    }
    if let Some(port) = test_debug_port() {
        builder = builder.additional_browser_args(&format!(
            "{} --remote-debugging-port={}",
            WEBVIEW_DEFAULT_ARGS, port
        ));
    }
    builder
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            user_data_path,
            app_version,
            disk::data_read_text,
            disk::data_write_text,
            disk::data_list,
            disk::data_exists,
            disk::data_mkdir,
            disk::data_rename,
            disk::data_delete_backup,
            disk::data_remove_backup_dir,
            files::pick_save,
            files::pick_open,
            files::export_write,
            files::read_cover,
            files::import_read,
            files::warn_user,
            pdf::export_pdf,
            system::set_full_screen,
            system::open_external,
            grammar::lt_java,
            grammar::lt_start,
            grammar::lt_check,
            grammar::lt_pick_folder,
            grammar::lt_install,
            update::update_check,
            update::update_download,
            update::update_progress,
            update::update_install,
     menu::set_comment_label,
     usage::usage_active,
     usage::usage_send,
            close_ready,
            test_close
        ])
        .on_window_event(on_window_event)
        .setup(|app| {
            let config = app
                .config()
                .app
                .windows
                .first()
                .cloned()
                .ok_or("fenetre absente de tauri.conf.json")?;
            let view = configure(WebviewWindowBuilder::from_config(app.handle(), &config)?).build()?;
            menu::install(&view)?;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Scriptorium : demarrage impossible")
        // Lot T10 : le serveur Java est arrete avec le programme.
        .run(|_app, event| {
            if let tauri::RunEvent::Exit = event {
                grammar::stop();
            }
        });
}
