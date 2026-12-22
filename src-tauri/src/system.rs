// src-tauri/src/system.rs
// Lot T9a : plein ecran de la fenetre et ouverture des liens externes.

use std::process::Command;

// Renvoie l etat obtenu.
#[tauri::command]
pub fn set_full_screen(window: tauri::WebviewWindow, enabled: bool) -> Result<bool, String> {
    window.set_fullscreen(enabled).map_err(|error| error.to_string())?;
    window.is_fullscreen().map_err(|error| error.to_string())
}

// Seules les adresses web sont ouvertes, dans le navigateur par defaut.
fn is_web_address(url: &str) -> bool {
    let lower = url.to_ascii_lowercase();
    (lower.starts_with("http://") || lower.starts_with("https://"))
        && url.len() <= 2048
        && !url.chars().any(|c| c.is_control() || c.is_whitespace())
}

#[tauri::command(async)]
pub fn open_external(url: String) -> Result<(), String> {
    if !is_web_address(&url) {
        return Err("adresse refusee".to_string());
    }
    // Tests (version de developpement) : l adresse est notee, rien ne s ouvre.
    if let Some(dir) = crate::test_data_dir() {
        return std::fs::write(dir.join("test-link.txt"), url).map_err(|error| error.to_string());
    }
    // Aucun interpreteur de commandes : l adresse reste un seul argument.
    Command::new("rundll32.exe")
        .arg("url.dll,FileProtocolHandler")
        .arg(&url)
        .spawn()
        .map(|_| ())
        .map_err(|error| error.to_string())
}
