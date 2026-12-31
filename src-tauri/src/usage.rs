// src-tauri/src/usage.rs
// Compteur anonyme (Aptabase, serveurs de l Union europeenne). L interface ne
// l appelle qu avec l accord de l utilisateur (voir src/renderer/lib/usage.ts).
// Seuls trois signaux fixes peuvent partir : ni texte, ni nom, ni identifiant.

use std::fs;
use std::io::Write;
use std::process::Stdio;

const URL: &str = "https://eu.aptabase.com/api/v0/events";
const KEY_FILE: &str = include_str!("../compteur.txt");
const EVENTS: [&str; 3] = ["premiere_fois", "actif_jour", "actif_mois"];

fn valid(key: &str) -> bool {
    key.strip_prefix("A-EU-")
 .map(|rest| !rest.is_empty() && rest.len() <= 40 && rest.chars().all(|c| c.is_ascii_alphanumeric()))
        .unwrap_or(false)
}

fn key() -> Option<String> {
    // Les tests ont leur propre identifiant et n envoient jamais rien.
    let text = match crate::test_data_dir() {
        Some(dir) => fs::read_to_string(dir.join("test-usage-key.txt")).unwrap_or_default(),
        None => KEY_FILE.to_string(),
    };
    text.trim_start_matches('\u{feff}').lines().map(str::trim).find(|line| valid(line)).map(str::to_string)
}

#[tauri::command]
pub fn usage_active() -> bool {
    key().is_some()
}

#[tauri::command(async)]
pub fn usage_send(app: tauri::AppHandle, events: Vec<String>, stamp: String, session: String) -> Result<(), String> {
    let key = key().ok_or("compteur inactif")?;
    if events.is_empty() || events.iter().any(|name| !EVENTS.contains(&name.as_str())) {
        return Err("signal inconnu".to_string());
    }
    let version = app.package_info().version.to_string();
    let list: Vec<serde_json::Value> = events
        .iter()
        .map(|name| {
     serde_json::json!({
         "timestamp": stamp,
         "sessionId": session,
  "eventName": name,
         "systemProps": {
      "isDebug": cfg!(debug_assertions),
      "osName": "Windows",
      "appVersion": version,
      "sdkVersion": format!("scriptorium@{}", version)
         },
         "props": {}
     })
        })
 .collect();
    let body = serde_json::Value::Array(list).to_string();
    if let Some(dir) = crate::test_data_dir() {
        if dir.join("test-usage-fail.txt").exists() {
     return Err("envoi refuse".to_string());
        }
 let path = dir.join("test-usage.txt");
        let before = fs::read_to_string(&path).unwrap_or_default();
 return fs::write(path, before + &body + "\n").map_err(|error| error.to_string());
    }
    let mut child = crate::grammar::system_tool("curl.exe")
        .args(["-s", "--fail", "--connect-timeout", "10", "--max-time", "20", "-o", "NUL", "--data-binary", "@-"])
 .args(["-H", "Content-Type: application/json"])
        .arg("-H")
        .arg(format!("App-Key: {}", key))
        .arg(URL)
 .stdin(Stdio::piped())
        .stdout(Stdio::null())
 .spawn()
        .map_err(|error| error.to_string())?;
    if let Some(mut input) = child.stdin.take() {
        input.write_all(body.as_bytes()).map_err(|error| error.to_string())?;
    }
    match child.wait() {
        Ok(status) if status.success() => Ok(()),
 Ok(status) => Err(format!("envoi impossible ({})", status.code().unwrap_or(-1))),
        Err(error) => Err(error.to_string()),
    }
}
