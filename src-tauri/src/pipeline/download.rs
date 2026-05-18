use std::path::{Path, PathBuf};

use anyhow::{anyhow, Result};
use tauri::{AppHandle, Emitter};
use tokio_util::sync::CancellationToken;

use crate::events::{JobLogPayload, JobProgressPayload, JOB_LOG, JOB_PROGRESS};
use crate::process_runner::{run_streamed, Stream};
use crate::types::Prefs;

const STEP_ID: &str = "download";
const STEP_INDEX: usize = 0;

pub async fn run(
    app: AppHandle,
    job_id: String,
    url: String,
    work_dir: &Path,
    prefs: &Prefs,
    cancel: CancellationToken,
) -> Result<PathBuf> {
    if which::which("yt-dlp").is_err() {
        return Err(anyhow!(
            "yt-dlp not found. Install via Homebrew (brew install yt-dlp) or use the Setup wizard."
        ));
    }
    std::fs::create_dir_all(work_dir)?;
    let output_template = work_dir.join("source.%(ext)s");

    let mut args: Vec<String> = vec![
        "--newline".into(),
        "--no-playlist".into(),
        "--no-warnings".into(),
        "--no-part".into(),
        "-f".into(),
        format!(
            "bestaudio[ext=m4a]/bestaudio/best[height<={}]",
            prefs.max_link_quality.trim_end_matches('p')
        ),
        "-o".into(),
        output_template.to_string_lossy().to_string(),
        // Print final filepath so we can pick it up; yt-dlp prints it last.
        "--print".into(),
        "after_move:%(filepath)s".into(),
    ];
    if !prefs.browser_cookies.is_empty() {
        args.push("--cookies-from-browser".into());
        args.push(prefs.browser_cookies.clone());
    }
    args.push(url);
    let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();

    let app_for_lines = app.clone();
    let job_for_lines = job_id.clone();
    let final_path = std::sync::Arc::new(parking_lot::Mutex::new(None::<String>));
    let final_path_clone = final_path.clone();
    let progress_re = regex::Regex::new(r"(\d+(?:\.\d+)?)% of\s*~?\s*\S+\s+at\s+\S+\s+ETA\s+(\S+)").unwrap();

    let exit = run_streamed(
        "yt-dlp",
        &arg_refs,
        move |line, stream| {
            let _ = app_for_lines.emit(
                JOB_LOG,
                JobLogPayload {
                    job_id: job_for_lines.clone(),
                    step_id: STEP_ID.into(),
                    line: line.into(),
                    stream: match stream {
                        Stream::Stdout => "stdout".into(),
                        Stream::Stderr => "stderr".into(),
                    },
                },
            );
            if let Some(c) = progress_re.captures(line) {
                if let Ok(pct) = c[1].parse::<f32>() {
                    let _ = app_for_lines.emit(
                        JOB_PROGRESS,
                        JobProgressPayload {
                            job_id: job_for_lines.clone(),
                            step_index: STEP_INDEX,
                            step_id: STEP_ID.into(),
                            progress: pct.clamp(0.0, 99.5),
                            message: format!("[yt-dlp] {}%", pct as u32),
                            eta_sec: None,
                        },
                    );
                }
            }
            // The `--print after_move:%(filepath)s` lands on stdout as a plain line.
            if matches!(stream, Stream::Stdout) {
                let trimmed = line.trim();
                if !trimmed.is_empty() && std::path::Path::new(trimmed).is_absolute() {
                    *final_path_clone.lock() = Some(trimmed.to_string());
                }
            }
        },
        cancel,
    )
    .await?;

    if exit.cancelled {
        anyhow::bail!("cancelled");
    }
    if !exit.status.success() {
        anyhow::bail!("yt-dlp exited with {}", exit.status);
    }

    let resolved = final_path.lock().clone();
    if let Some(p) = resolved {
        return Ok(PathBuf::from(p));
    }
    // Fallback: scan work_dir for the newest non-WAV file.
    let entry = std::fs::read_dir(work_dir)?
        .filter_map(|e| e.ok())
        .filter(|e| {
            let n = e.file_name().to_string_lossy().to_string();
            n.starts_with("source.") && !n.ends_with(".wav")
        })
        .max_by_key(|e| e.metadata().and_then(|m| m.modified()).ok());
    let path = entry
        .map(|e| e.path())
        .ok_or_else(|| anyhow!("yt-dlp finished but no source file detected in {}", work_dir.display()))?;
    Ok(path)
}
