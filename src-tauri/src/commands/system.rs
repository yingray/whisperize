use std::path::PathBuf;

use tauri::{AppHandle, State};

use crate::errors::{AppError, AppResult};
use crate::state::AppState;
use crate::types::HardwareInfo;

#[tauri::command]
pub async fn detect_hardware(_state: State<'_, AppState>) -> AppResult<HardwareInfo> {
    use sysinfo::System;
    let mut sys = System::new_all();
    sys.refresh_all();
    let cpu_brand = sys
        .cpus()
        .first()
        .map(|c| c.brand().to_string())
        .unwrap_or_else(|| "Unknown CPU".into());
    let cores = sys.cpus().len() as u32;
    let ram_gb = ((sys.total_memory() as f64) / (1024.0 * 1024.0 * 1024.0)).round() as u32;
    // whisper-cli built via brew on macOS arm64 ships with Metal — treat
    // the binary's presence as proxy for Metal availability for now.
    let metal_available = cfg!(target_os = "macos")
        && cfg!(target_arch = "aarch64")
        && which::which("whisper-cli").is_ok();
    Ok(HardwareInfo {
        cpu_brand,
        cores,
        ram_gb,
        metal_available,
    })
}

#[tauri::command]
pub async fn open_in_finder(path: String) -> AppResult<()> {
    let expanded = crate::paths::expand_tilde(&path);
    let path_str = expanded.to_string_lossy().to_string();
    std::process::Command::new("open")
        .arg(&path_str)
        .spawn()
        .map_err(|e| AppError::msg(format!("open failed: {}", e)))?;
    Ok(())
}

#[tauri::command]
pub async fn read_subtitle_file(path: String) -> AppResult<String> {
    let expanded: PathBuf = crate::paths::expand_tilde(&path);
    Ok(std::fs::read_to_string(&expanded)?)
}

#[tauri::command]
pub async fn paste_from_clipboard(_app: AppHandle) -> AppResult<String> {
    // Clipboard reads happen through the clipboard-manager plugin on the
    // frontend; this stub stays for symmetry / future server-side use.
    Ok(String::new())
}
