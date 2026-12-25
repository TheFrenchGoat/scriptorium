// src-tauri/src/menu.rs
// Lot T9b : menu du clic droit. Les entrees de navigateur sont retirees,
// le correcteur et le copier-coller restent, le commentaire est ajoute.

use std::sync::Mutex;

use webview2_com::Microsoft::Web::WebView2::Win32::*;
use webview2_com::{take_pwstr, ContextMenuRequestedEventHandler, CustomItemSelectedEventHandler};
use windows_core::{Interface, BOOL, HSTRING, PWSTR};

static COMMENT_LABEL: Mutex<String> = Mutex::new(String::new());

const REMOVED: [&str; 20] = [
    "back", "forward", "reload", "saveAs", "print", "share", "webCapture", "webSelect",
    "inspectElement", "createQrCode", "emoji", "saveImageAs", "copyImage", "copyImageLocation",
    "saveLinkAs", "copyLinkLocation", "openLinkInNewWindow", "copyLinkToHighlight",
    "writingDirection", "pasteAndMatchStyle",
];

#[tauri::command]
pub fn set_comment_label(label: String) {
    if let Ok(mut current) = COMMENT_LABEL.lock() {
        *current = label.chars().take(80).collect();
    }
}

fn comment_label() -> String {
    let current = COMMENT_LABEL.lock().map(|label| label.clone()).unwrap_or_default();
    if current.is_empty() {
        "Ajouter un commentaire".to_string()
    } else {
        current
    }
}

unsafe fn name_of(item: &ICoreWebView2ContextMenuItem) -> windows_core::Result<String> {
    let mut value = PWSTR::null();
    item.Name(&mut value)?;
    Ok(take_pwstr(value))
}

unsafe fn is_separator(item: &ICoreWebView2ContextMenuItem) -> windows_core::Result<bool> {
    let mut kind = COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_COMMAND;
    item.Kind(&mut kind)?;
    Ok(kind == COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_SEPARATOR)
}

unsafe fn count(items: &ICoreWebView2ContextMenuItemCollection) -> windows_core::Result<u32> {
    let mut total = 0;
    items.Count(&mut total)?;
    Ok(total)
}

// Retire les entrees inutiles, puis les separateurs en trop.
unsafe fn clean(items: &ICoreWebView2ContextMenuItemCollection) -> windows_core::Result<()> {
    let mut index = count(items)?;
    while index > 0 {
        index -= 1;
        let name = name_of(&items.GetValueAtIndex(index)?)?;
        if REMOVED.contains(&name.as_str()) {
            items.RemoveValueAtIndex(index)?;
        }
    }
    let mut index = 0;
    let mut previous_separator = true;
    while index < count(items)? {
        let separator = is_separator(&items.GetValueAtIndex(index)?)?;
        if separator && previous_separator {
            items.RemoveValueAtIndex(index)?;
        } else {
            previous_separator = separator;
            index += 1;
        }
    }
    let total = count(items)?;
    if total > 0 && is_separator(&items.GetValueAtIndex(total - 1)?)? {
        items.RemoveValueAtIndex(total - 1)?;
    }
    Ok(())
}

unsafe fn prepare(
    view: &tauri::WebviewWindow,
    environment: &ICoreWebView2Environment9,
    args: &ICoreWebView2ContextMenuRequestedEventArgs,
) -> windows_core::Result<()> {
    let items = args.MenuItems()?;
    clean(&items)?;
    let target = args.ContextMenuTarget()?;
    let mut editable = BOOL::default();
    let mut selection = BOOL::default();
    target.IsEditable(&mut editable)?;
    target.HasSelection(&mut selection)?;
    let label = comment_label();
    if editable.as_bool() && selection.as_bool() {
        let separator = environment.CreateContextMenuItem(
            &HSTRING::new(),
            None,
            COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_SEPARATOR,
        )?;
        items.InsertValueAtIndex(count(&items)?, &separator)?;
        let item = environment.CreateContextMenuItem(
            &HSTRING::from(label.as_str()),
            None,
            COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_COMMAND,
        )?;
        let page = view.clone();
        let selected = CustomItemSelectedEventHandler::create(Box::new(move |_, _| {
            let _ = page.eval("window.__scriptoriumAddComment && window.__scriptoriumAddComment()");
            Ok(())
        }));
        let mut token = 0;
        item.add_CustomItemSelected(&selected, &mut token)?;
        items.InsertValueAtIndex(count(&items)?, &item)?;
    }
    // Dictionnaire : mot selectionne ou mot sous la souris.
    if editable.as_bool() || selection.as_bool() {
        let text = if label.starts_with("Add") { "Look up in dictionary" } else { "Chercher dans le dictionnaire" };
        let item = environment.CreateContextMenuItem(
            &HSTRING::from(text),
            None,
            COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_COMMAND,
        )?;
        let page = view.clone();
        let selected = CustomItemSelectedEventHandler::create(Box::new(move |_, _| {
            let _ = page.eval("window.__scriptoriumDico && window.__scriptoriumDico()");
            Ok(())
        }));
        let mut token = 0;
        item.add_CustomItemSelected(&selected, &mut token)?;
        items.InsertValueAtIndex(count(&items)?, &item)?;
    }
    
// Tests (version de developpement) : le menu est note, pas affiche.
    if let Some(dir) = crate::test_data_dir() {
        let mut lines = Vec::new();
        for index in 0..count(&items)? {
            let item = items.GetValueAtIndex(index)?;
            let mut value = PWSTR::null();
            item.Label(&mut value)?;
            lines.push(format!("{}|{}", name_of(&item)?, take_pwstr(value)));
        }
        let _ = std::fs::write(dir.join("test-menu.txt"), lines.join("\n"));
        args.SetHandled(true)?;
    }
    Ok(())
}

pub fn install(view: &tauri::WebviewWindow) -> tauri::Result<()> {
    let page = view.clone();
    view.with_webview(move |platform| {
        let result: windows_core::Result<()> = (|| unsafe {
            let core = platform.controller().CoreWebView2()?;
            // Raccourcis de navigateur coupes (recharger, imprimer, etc.).
            core.Settings()?
                .cast::<ICoreWebView2Settings3>()?
                .SetAreBrowserAcceleratorKeysEnabled(false)?;
            let environment = core
                .cast::<ICoreWebView2_2>()?
                .Environment()?
                .cast::<ICoreWebView2Environment9>()?;
            let handler = ContextMenuRequestedEventHandler::create(Box::new(
                move |_, args: Option<ICoreWebView2ContextMenuRequestedEventArgs>| {
                    if let Some(args) = args {
                        prepare(&page, &environment, &args)?;
                    }
                    Ok(())
                },
            ));
            let mut token = 0;
            core.cast::<ICoreWebView2_11>()?
                .add_ContextMenuRequested(&handler, &mut token)
        })();
        if let Err(error) = result {
            eprintln!("menu contextuel : {}", error);
        }
    })
}
