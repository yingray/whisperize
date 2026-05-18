use std::path::{Path, PathBuf};

use anyhow::{anyhow, Result};
use tauri::{AppHandle, Emitter};
use tokio_util::sync::CancellationToken;

use crate::events::{JobLogPayload, JobProgressPayload, JOB_LOG, JOB_PROGRESS};
use crate::process_runner::{run_streamed, Stream};

const STEP_ID: &str = "extract";
const STEP_INDEX: usize = 1;

pub struct ExtractOptions {
    pub input: PathBuf,
    pub output_wav: PathBuf,
    pub trim_trailing_silence: bool,
    pub speed_2x: bool,
}

/// Use ffprobe to read source duration in seconds.
pub async fn probe_duration(path: &Path) -> Result<Option<f64>> {
    let output = tokio::process::Command::new("ffprobe")
        .args([
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "csv=p=0",
        ])
        .arg(path)
        .output()
        .await
        .map_err(|e| anyhow!("ffprobe spawn: {e}"))?;
    if !output.status.success() {
        return Ok(None);
    }
    let s = String::from_utf8_lossy(&output.stdout);
    Ok(s.trim().parse::<f64>().ok())
}

pub async fn run(
    app: AppHandle,
    job_id: String,
    opts: ExtractOptions,
    duration_sec: Option<f64>,
    cancel: CancellationToken,
) -> Result<()> {
    if let Some(parent) = opts.output_wav.parent() {
        std::fs::create_dir_all(parent)?;
    }

    // Build ffmpeg filter: optional 2x atempo + optional trailing-silence trim.
    let mut filters: Vec<String> = Vec::new();
    if opts.speed_2x {
        filters.push("atempo=2.0".into());
    }
    if opts.trim_trailing_silence {
        filters.push(
            "areverse,silenceremove=start_periods=1:start_silence=2:start_threshold=-40dB,areverse"
                .into(),
        );
    }
    let filter_chain = if filters.is_empty() {
        "anull".to_string()
    } else {
        filters.join(",")
    };

    let input_str = opts.input.to_string_lossy().to_string();
    let output_str = opts.output_wav.to_string_lossy().to_string();
    let args: Vec<String> = vec![
        "-hide_banner".into(),
        "-nostats".into(),
        "-y".into(),
        "-i".into(),
        input_str,
        "-vn".into(),
        "-af".into(),
        filter_chain,
        "-ar".into(),
        "16000".into(),
        "-ac".into(),
        "1".into(),
        "-c:a".into(),
        "pcm_s16le".into(),
        "-progress".into(),
        "pipe:1".into(),
        output_str,
    ];
    let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();

    let job_for_lines = job_id.clone();
    let app_for_lines = app.clone();
    let total = duration_sec.unwrap_or(0.0);

    let exit = run_streamed(
        "ffmpeg",
        &arg_refs,
        move |line, stream| {
            // Stream raw line as log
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
            // Parse `-progress` key=value
            if total > 0.0 {
                if let Some(rest) = line.strip_prefix("out_time_ms=") {
                    if let Ok(ms) = rest.trim().parse::<f64>() {
                        let current = ms / 1_000_000.0;
                        let pct = ((current / total) * 100.0).clamp(0.0, 99.5);
                        let _ = app_for_lines.emit(
                            JOB_PROGRESS,
                            JobProgressPayload {
                                job_id: job_for_lines.clone(),
                                step_index: STEP_INDEX,
                                step_id: STEP_ID.into(),
                                progress: pct as f32,
                                message: format!("[ffmpeg] {} / {} sec", current as u32, total as u32),
                                eta_sec: Some(((total - current).max(0.0)) as f32),
                            },
                        );
                    }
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
        anyhow::bail!("ffmpeg exited with {}", exit.status);
    }
    Ok(())
}
