// src-tauri/src/pdf.rs
// Lot T8 : export PDF. Le document est charge dans une fenetre cachee, puis
// imprime par WebView2 avec les memes reglages que la version Electron
// (Page.printToPDF, fonds imprimes, taille de page donnee par le CSS).

use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::mpsc;
use std::thread;
use std::time::Duration;

use base64::Engine;
use tauri::{WebviewUrl, WebviewWindow, WebviewWindowBuilder};
use webview2_com::CallDevToolsProtocolMethodCompletedHandler;
use windows_core::HSTRING;

static COUNTER: AtomicU64 = AtomicU64::new(0);
const TIMEOUT: Duration = Duration::from_secs(120);

// Memes corrections avant impression que la version Electron (ipc/files.ts).
const PREPARE: &str = r##"
  document.querySelectorAll(".scene-heading, .element, .screenplay-scene-heading, .screenplay-element-content")
    .forEach((element) => {
      Array.from(element.childNodes).forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE && node.textContent) node.textContent = node.textContent.trim();
      });
    });
  const style = document.createElement("style");
  style.dataset.scriptoriumPdfFix = "true";
  style.textContent = `
    html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
    body { color: #111 !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    .screenplay-print-document { width: auto !important; min-height: 0 !important; margin: 0 !important;
      padding: 0 !important; box-sizing: border-box !important; color: #111 !important;
      background: #fff !important; box-shadow: none !important; border: 0 !important; }
    .screenplay-scene { break-inside: auto; page-break-inside: auto; }
    .scene-heading, .screenplay-scene-heading { margin-top: 1.2em !important; margin-bottom: 1.2em !important;
      padding: 0 !important; color: #111 !important; background: transparent !important;
      break-after: avoid !important; page-break-after: avoid !important; }
    .screenplay-scene:first-child .scene-heading,
    .screenplay-scene:first-child .screenplay-scene-heading { margin-top: 0 !important; }
    .element, .screenplay-element-content { min-height: 1.2em; padding: 0 !important; color: #111 !important;
      background: transparent !important; white-space: pre-wrap !important; overflow-wrap: break-word !important; }
    .screenplay-scene-meta, .screenplay-element-type-indicator, .screenplay-scene::before,
    .screenplay-scene::after, .screenplay-element::before, .screenplay-scene-heading::before { display: none !important; }
  `;
  document.head.appendChild(style);
  if (document.fonts) { try { await document.fonts.ready; } catch (error) {} }
  await Promise.all(Array.from(document.images, (image) => image.decode().catch(() => {})));
  await new Promise((resolve) => setTimeout(resolve, 250));
  return true;
"##;

// Appelle le protocole de developpement de WebView2 et attend la reponse.
fn call(view: &WebviewWindow, method: &str, params: String) -> Result<serde_json::Value, String> {
    let (sender, receiver) = mpsc::channel::<Result<String, String>>();
    let method = HSTRING::from(method);
    let params = HSTRING::from(params.as_str());
    view.with_webview(move |platform| {
        let failed = sender.clone();
        let handler = CallDevToolsProtocolMethodCompletedHandler::create(Box::new(
            move |result: windows_core::Result<()>, json: String| {
                let _ = sender.send(result.map(|()| json).map_err(|error| error.to_string()));
                Ok(())
            },
        ));
        let called = unsafe {
            platform
                .controller()
                .CoreWebView2()
                .and_then(|core| core.CallDevToolsProtocolMethod(&method, &params, &handler))
        };
        if let Err(error) = called {
            let _ = failed.send(Err(error.to_string()));
        }
    })
    .map_err(|error| error.to_string())?;
    let json = receiver.recv_timeout(TIMEOUT).map_err(|_| "pdf : delai depasse".to_string())??;
    serde_json::from_str(&json).map_err(|error| error.to_string())
}

fn evaluate(view: &WebviewWindow, expression: String) -> Result<serde_json::Value, String> {
    let params = serde_json::json!({ "expression": expression, "awaitPromise": true, "returnByValue": true });
    let reply = call(view, "Runtime.evaluate", params.to_string())?;
    if let Some(details) = reply.get("exceptionDetails") {
        return Err(format!("pdf : {}", details));
    }
    Ok(reply["result"]["value"].clone())
}

fn print(view: &WebviewWindow, html: &str) -> Result<Vec<u8>, String> {
    let ready = "location.href === \"about:blank\" && document.readyState === \"complete\"";
    let mut attempts = 0;
    while evaluate(view, ready.to_string()).ok() != Some(serde_json::Value::Bool(true)) {
        attempts += 1;
        if attempts > 200 {
            return Err("pdf : fenetre non prete".to_string());
        }
        thread::sleep(Duration::from_millis(50));
    }
    thread::sleep(Duration::from_millis(200));
    let text = serde_json::to_string(html).map_err(|error| error.to_string())?;
    evaluate(view, format!("document.open(); document.write({}); document.close(); true", text))?;
    evaluate(view, format!("(async () => {{ {} }})()", PREPARE))?;
    let options = serde_json::json!({ "printBackground": true, "preferCSSPageSize": true });
    let reply = call(view, "Page.printToPDF", options.to_string())?;
    let data = reply["data"].as_str().ok_or("pdf : reponse vide")?;
    base64::engine::general_purpose::STANDARD
        .decode(data)
        .map_err(|error| error.to_string())
}

#[tauri::command(async)]
pub fn export_pdf(app: tauri::AppHandle, path: String, html: String) -> Result<(), String> {
    let label = format!("pdf-{}", COUNTER.fetch_add(1, Ordering::SeqCst));
    let url = "about:blank".parse().map_err(|_| "pdf : adresse".to_string())?;
    let builder = WebviewWindowBuilder::new(&app, label, WebviewUrl::External(url))
        .visible(false)
        .skip_taskbar(true)
        .focused(false);
    let view = crate::configure(builder).build().map_err(|error| error.to_string())?;
    let result = print(&view, &html);
    let _ = view.destroy();
    // Meme ecriture securisee que les autres exports (chemin choisi seulement).
    crate::files::export_write(path, result?)
}
