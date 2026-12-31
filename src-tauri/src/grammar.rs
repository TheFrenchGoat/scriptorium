// src-tauri/src/grammar.rs
// Lot T10 : serveur LanguageTool local. Les requetes et le telechargement
// passent par curl.exe et l extraction par tar.exe (fournis avec Windows).
// Les erreurs sont des codes traduits par l interface.

use std::fs;
use std::io::{Read, Write};
use std::os::windows::process::CommandExt;
use std::os::windows::io::AsRawHandle;
use std::ffi::c_void;
use std::net::{Ipv6Addr, SocketAddr, TcpListener, TcpStream};
use std::sync::OnceLock;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};
use std::thread;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

const NO_WINDOW: u32 = 0x08000000;
const DOWNLOAD_URL: &str = "https://languagetool.org/download/LanguageTool-stable.zip";
const PREFIX: &str = "languagetool-install-";
const JAR: &str = "languagetool-server.jar";

struct Server {
    child: Child,
    port: u16,
    ready: bool,
    id: u64,
}

static SERVER: Mutex<Option<Server>> = Mutex::new(None);
static START: Mutex<()> = Mutex::new(());
static INSTALLING: AtomicBool = AtomicBool::new(false);
static NEXT_ID: AtomicU64 = AtomicU64::new(1);

// Java est attache au programme : Windows l arrete avec lui, meme apres un plantage.
#[repr(C)]
#[derive(Default)]
struct BasicLimits {
    process_time: i64,
    job_time: i64,
    flags: u32,
    min_set: usize,
    max_set: usize,
    active: u32,
    affinity: usize,
    priority: u32,
    scheduling: u32,
}

#[repr(C)]
#[derive(Default)]
struct ExtendedLimits {
    basic: BasicLimits,
    io: [u64; 6],
    process_memory: usize,
    job_memory: usize,
    peak_process: usize,
    peak_job: usize,
}

unsafe extern "system" {
    fn CreateJobObjectW(attributes: *const c_void, name: *const u16) -> *mut c_void;
    fn SetInformationJobObject(job: *mut c_void, class: i32, info: *const c_void, length: u32) -> i32;
    fn AssignProcessToJobObject(job: *mut c_void, process: *mut c_void) -> i32;
}

static JOB: OnceLock<usize> = OnceLock::new();

fn bind_to_program(child: &Child) {
    let job = *JOB.get_or_init(|| unsafe {
        let job = CreateJobObjectW(std::ptr::null(), std::ptr::null());
        if !job.is_null() {
            let mut limits = ExtendedLimits::default();
            // Arret des processus attaches a la fermeture du programme.
            limits.basic.flags = 0x2000;
            let info = &limits as *const ExtendedLimits as *const c_void;
            SetInformationJobObject(job, 9, info, std::mem::size_of::<ExtendedLimits>() as u32);
        }
        job as usize
    });
    if job != 0 {
        unsafe {
            AssignProcessToJobObject(job as *mut c_void, child.as_raw_handle() as *mut c_void);
        }
    }
}

fn port_free(port: u16) -> bool {
    let v4 = SocketAddr::from(([127, 0, 0, 1], port));
    let v6 = SocketAddr::from((Ipv6Addr::LOCALHOST, port));
    let wait = Duration::from_millis(300);
    if TcpStream::connect_timeout(&v4, wait).is_ok() || TcpStream::connect_timeout(&v6, wait).is_ok() {
        return false;
    }
    TcpListener::bind(v4).is_ok()
}

fn server() -> MutexGuard<'static, Option<Server>> {
    SERVER.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

pub fn system_tool(name: &str) -> Command {
    let root = std::env::var("SystemRoot").unwrap_or_else(|_| "C:/Windows".to_string());
    let mut command = Command::new(PathBuf::from(root).join("System32").join(name));
    command.creation_flags(NO_WINDOW).stdin(Stdio::null()).stderr(Stdio::null());
    command
}

fn emit(window: &tauri::WebviewWindow, payload: serde_json::Value) {
    let script = format!("window.__scriptoriumGrammar && window.__scriptoriumGrammar({})", payload);
    let _ = window.eval(script.as_str());
}

fn progress(window: &tauri::WebviewWindow, phase: &str, percent: u64) {
    emit(window, serde_json::json!({ "type": "progress", "phase": phase, "percent": percent }));
}

// Jar dans le dossier choisi ou dans un sous-dossier direct.
fn find_jar(folder: &Path) -> Option<PathBuf> {
    let direct = folder.join(JAR);
    if direct.is_file() {
        return Some(direct);
    }
    fs::read_dir(folder)
        .ok()?
        .filter_map(|entry| entry.ok())
        .map(|entry| entry.path().join(JAR))
        .find(|path| path.is_file())
}

fn has_libs(jar: &Path) -> bool {
    let libs = match jar.parent() {
        Some(parent) => parent.join("libs"),
        None => return false,
    };
    fs::read_dir(libs)
        .map(|entries| {
            entries
                .filter_map(|entry| entry.ok())
                .any(|entry| entry.file_name().to_string_lossy().to_lowercase().ends_with(".jar"))
        })
        .unwrap_or(false)
}

fn complete(folder: &Path) -> bool {
    find_jar(folder).map(|jar| has_libs(&jar)).unwrap_or(false)
}

pub fn stop() {
    let taken = server().take();
    if let Some(mut running) = taken {
        let _ = running.child.kill();
        let _ = running.child.wait();
    }
}

#[tauri::command(async)]
pub fn lt_java() -> serde_json::Value {
    let output = Command::new("java").arg("-version").creation_flags(NO_WINDOW).output();
    let output = match output {
        Ok(output) if output.status.success() => output,
        _ => return serde_json::json!({ "available": false, "major": null, "outdated": false }),
    };
    let text = String::from_utf8_lossy(&output.stderr).into_owned();
    let major = text.split_once("version ").and_then(|(_, rest)| {
        let mut numbers = rest
            .split(|c: char| !c.is_ascii_digit())
            .filter(|part| !part.is_empty())
            .filter_map(|part| part.parse::<u32>().ok());
        match numbers.next() {
            Some(1) => numbers.next(),
            other => other,
        }
    });
    let outdated = major.map(|value| value < 17).unwrap_or(false);
    serde_json::json!({ "available": true, "major": major, "outdated": outdated })
}

fn answers(port: u16) -> bool {
    system_tool("curl.exe")
        .args(["-s", "-f", "--noproxy", "*", "--max-time", "2", "-o", "NUL"])
        .arg(format!("http://127.0.0.1:{}/v2/languages", port))
        .status()
        .map(|status| status.success())
        .unwrap_or(false)
}

// Previent l interface si le serveur s arrete apres son demarrage.
fn watch(window: tauri::WebviewWindow, id: u64) {
    thread::spawn(move || loop {
        thread::sleep(Duration::from_millis(500));
        let mut guard = server();
        match guard.as_mut() {
            Some(running) if running.id == id => {
                if matches!(running.child.try_wait(), Ok(None)) {
                    continue;
                }
                *guard = None;
                drop(guard);
                emit(&window, serde_json::json!({ "type": "stopped" }));
                return;
            }
            _ => return,
        }
    });
}

#[tauri::command(async)]
pub fn lt_start(window: tauri::WebviewWindow, folder: String, port: u16) -> Result<u16, String> {
    if INSTALLING.load(Ordering::SeqCst) {
        return Err("ltInstallWait".to_string());
    }
    let jar = find_jar(Path::new(&folder)).ok_or("ltJarNotFound")?;
    if !has_libs(&jar) {
        return Err("ltInstallIncompleteLibs".to_string());
    }
    let _only_one = START.lock().unwrap_or_else(|poisoned| poisoned.into_inner());
    if let Some(running) = server().as_mut() {
        let near = running.port >= port && running.port < port.saturating_add(20);
        if near && running.ready && matches!(running.child.try_wait(), Ok(None)) {
            return Ok(running.port);
        }
    }
    stop();
    // Port occupe par un autre programme : on prend le suivant.
    let port = (port..port.saturating_add(20)).find(|value| port_free(*value)).unwrap_or(port);
    let mut child = Command::new("java")
        .arg("-cp")
        .arg(&jar)
        .arg("org.languagetool.server.HTTPServer")
        .arg("--port")
        .arg(port.to_string())
        .current_dir(jar.parent().ok_or("ltJarNotFound")?)
        .creation_flags(NO_WINDOW)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| format!("ltServerExited|-|{}", error))?;
    bind_to_program(&child);
    let tail = Arc::new(Mutex::new(Vec::<u8>::new()));
    if let Some(mut errors) = child.stderr.take() {
        let tail = tail.clone();
        thread::spawn(move || {
            let mut buffer = [0u8; 1024];
            while let Ok(count) = errors.read(&mut buffer) {
                if count == 0 {
                    break;
                }
                if let Ok(mut text) = tail.lock() {
                    text.extend_from_slice(&buffer[..count]);
                    let extra = text.len().saturating_sub(2000);
                    text.drain(..extra);
                }
            }
        });
    }
    let id = NEXT_ID.fetch_add(1, Ordering::SeqCst);
    *server() = Some(Server { child, port, ready: false, id });
    let deadline = Instant::now() + Duration::from_secs(60);
    loop {
        let exited = match server().as_mut() {
            Some(running) if running.id == id => running.child.try_wait().ok().flatten(),
            _ => return Err("ltServerNoResponse".to_string()),
        };
        if let Some(status) = exited {
            stop();
            thread::sleep(Duration::from_millis(200));
            let detail = tail.lock().map(|text| String::from_utf8_lossy(&text).trim().to_string()).unwrap_or_default();
            return Err(format!("ltServerExited|{}|{}", status.code().unwrap_or(-1), detail));
        }
        if answers(port) {
            break;
        }
        if Instant::now() > deadline {
            stop();
            return Err("ltStartTimeout".to_string());
        }
        thread::sleep(Duration::from_millis(500));
    }
    if let Some(running) = server().as_mut() {
        running.ready = true;
    }
    watch(window, id);
    Ok(port)
}

#[tauri::command(async)]
pub fn lt_check(port: u16, body: String) -> Result<serde_json::Value, String> {
    let ready = server().as_ref().map(|running| running.ready && running.port == port).unwrap_or(false);
    if !ready {
        return Err("ltServerNotStarted".to_string());
    }
    let mut child = system_tool("curl.exe")
        .args(["-s", "--noproxy", "*", "--max-time", "60", "--data-binary", "@-", "-w", "|%{http_code}"])
        .arg(format!("http://127.0.0.1:{}/v2/check", port))
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .map_err(|_| "ltServerNoResponse")?;
    if let Some(mut input) = child.stdin.take() {
        input.write_all(body.as_bytes()).map_err(|_| "ltServerNoResponse")?;
    }
    let output = child.wait_with_output().map_err(|_| "ltServerNoResponse")?;
    if output.status.code() == Some(28) {
        return Err("ltServerSlow".to_string());
    }
    if !output.status.success() {
        return Err("ltServerNoResponse".to_string());
    }
    let text = String::from_utf8_lossy(&output.stdout).into_owned();
    let (reply, status) = text.rsplit_once("|").ok_or("ltServerNoResponse")?;
    Ok(serde_json::json!({ "status": status.trim().parse::<u16>().unwrap_or(0), "body": reply }))
}

// Fenetre de choix du dossier. jar vaut false si LanguageTool n y est pas.
#[tauri::command(async)]
pub fn lt_pick_folder(window: tauri::WebviewWindow, title: String) -> serde_json::Value {
    let chosen = match crate::test_data_dir() {
        Some(dir) => {
            let text = fs::read_to_string(dir.join("test-dialog.txt")).unwrap_or_default();
            Some(PathBuf::from(text.trim())).filter(|path| !path.as_os_str().is_empty())
        }
        None => rfd::FileDialog::new().set_parent(&window).set_title(title).pick_folder(),
    };
    match chosen {
        Some(path) => serde_json::json!({ "folder": path.to_string_lossy(), "jar": find_jar(&path).is_some() }),
        None => serde_json::Value::Null,
    }
}

fn download(window: &tauri::WebviewWindow, url: &str, zip: &Path) -> Result<(), String> {
    let head = system_tool("curl.exe")
        .args(["-s", "-I", "-L", "--connect-timeout", "20", "--max-time", "60"])
        .arg(url)
        .output();
    let total = head
        .ok()
        .and_then(|output| {
            String::from_utf8_lossy(&output.stdout)
                .lines()
                .filter_map(|line| line.to_ascii_lowercase().strip_prefix("content-length:")?.trim().parse::<u64>().ok())
                .last()
        })
        .unwrap_or(0);
    let mut child = system_tool("curl.exe")
        .args(["-s", "-L", "--fail", "--connect-timeout", "20", "--speed-limit", "1", "--speed-time", "30"])
        .args(["-w", "%{http_code}", "-o"])
        .arg(zip)
        .arg(url)
        .stdout(Stdio::piped())
        .spawn()
        .map_err(|error| error.to_string())?;
    let mut last = 0;
    while child.try_wait().map_err(|error| error.to_string())?.is_none() {
        let size = fs::metadata(zip).map(|meta| meta.len()).unwrap_or(0);
        if total > 0 {
            let percent = (size * 100 / total).min(100);
            if percent != last {
                last = percent;
                progress(window, "download", percent);
            }
        }
        thread::sleep(Duration::from_millis(200));
    }
    let output = child.wait_with_output().map_err(|error| error.to_string())?;
    if output.status.success() {
        return Ok(());
    }
    let status = String::from_utf8_lossy(&output.stdout).trim().to_string();
    Err(format!("curl|{}|{}", output.status.code().unwrap_or(-1), status))
}

fn extract(zip: &Path, target: &Path) -> Result<(), String> {
    let mut child = system_tool("tar.exe")
        .arg("-xf")
        .arg(zip)
        .arg("-C")
        .arg(target)
        .spawn()
        .map_err(|error| error.to_string())?;
    let deadline = Instant::now() + Duration::from_secs(600);
    loop {
        if let Some(status) = child.try_wait().map_err(|error| error.to_string())? {
            if status.success() {
                return Ok(());
            }
            return Err(format!("ltTarFailed|{}", status.code().unwrap_or(-1)));
        }
        if Instant::now() > deadline {
            let _ = child.kill();
            return Err("ltExtractTimeout".to_string());
        }
        thread::sleep(Duration::from_millis(200));
    }
}

// Restes d installations interrompues, sauf celui qui sert actuellement.
fn clean(data: &Path, configured: &str) {
    let entries = match fs::read_dir(data) {
        Ok(entries) => entries,
        Err(_) => return,
    };
    for entry in entries.filter_map(|entry| entry.ok()) {
        let path = entry.path();
        let named = entry.file_name().to_string_lossy().starts_with(PREFIX);
        let used = !configured.is_empty() && Path::new(configured).starts_with(&path);
        if named && !used && entry.file_type().map(|kind| kind.is_dir()).unwrap_or(false) {
            let _ = fs::remove_dir_all(path);
        }
    }
}

// L ancienne installation est mise de cote et retiree seulement apres succes.
fn install(window: &tauri::WebviewWindow, url: &str, zip: &Path, stage: &Path, stamp: u128) -> Result<String, String> {
    let data = crate::user_data_dir();
    progress(window, "download", 0);
    download(window, url, zip)?;
    progress(window, "extract", 0);
    fs::create_dir_all(stage).map_err(|error| error.to_string())?;
    extract(zip, stage)?;
    if !complete(stage) {
        return Err("ltArchiveIncomplete".to_string());
    }
    if server().is_some() {
        stop();
        emit(window, serde_json::json!({ "type": "stopped" }));
        thread::sleep(Duration::from_millis(500));
    }
    let target = data.join("languagetool");
    let old = data.join(format!("{}old-{}", PREFIX, stamp));
    if target.exists() {
        fs::rename(&target, &old).map_err(|_| "ltInstallIncompleteAfterExtract")?;
    }
    let mut place = stage.to_path_buf();
    for _ in 0..5 {
        if fs::rename(stage, &target).is_ok() {
            place = target.clone();
            break;
        }
        thread::sleep(Duration::from_millis(400));
    }
    let jar = find_jar(&place).filter(|jar| has_libs(jar)).ok_or("ltInstallIncompleteAfterExtract")?;
    if old.exists() {
        let _ = fs::remove_dir_all(&old);
    }
    progress(window, "extract", 100);
    Ok(jar.parent().ok_or("ltJarNotFound")?.to_string_lossy().into_owned())
}

#[tauri::command(async)]
pub fn lt_install(window: tauri::WebviewWindow, configured: String) -> Result<String, String> {
    if INSTALLING.swap(true, Ordering::SeqCst) {
        return Err("ltInstallAlreadyRunning".to_string());
    }
    // Tests (version de developpement) : archive locale indiquee par le test.
    let url = match crate::test_data_dir() {
        Some(dir) => fs::read_to_string(dir.join("test-lt-url.txt")).unwrap_or_default().trim().to_string(),
        None => DOWNLOAD_URL.to_string(),
    };
    let stamp = SystemTime::now().duration_since(UNIX_EPOCH).map(|time| time.as_millis()).unwrap_or(0);
    let data = crate::user_data_dir();
    let stage = data.join(format!("{}{}", PREFIX, stamp));
    let zip = std::env::temp_dir().join(format!("scriptorium-languagetool-{}.zip", stamp));
    clean(&data, &configured);
    let result = install(&window, &url, &zip, &stage, stamp);
    if result.is_err() && stage.exists() {
        let _ = fs::remove_dir_all(&stage);
    }
    let _ = fs::remove_file(&zip);
    INSTALLING.store(false, Ordering::SeqCst);
    result
}
