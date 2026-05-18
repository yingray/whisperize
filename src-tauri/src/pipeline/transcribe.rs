use std::path::PathBuf;

use anyhow::{anyhow, Result};
use regex::Regex;
use tauri::{AppHandle, Emitter};
use tokio_util::sync::CancellationToken;

use crate::events::{JobLogPayload, JobProgressPayload, JOB_LOG, JOB_PROGRESS};
use crate::process_runner::{run_streamed, Stream};

const STEP_ID: &str = "transcribe";
const STEP_INDEX: usize = 2;

pub struct TranscribeOptions {
    pub model_path: PathBuf,
    pub input_wav: PathBuf,
    pub output_prefix: PathBuf,
    pub language: Option<String>,
    pub formats: Vec<String>,
    pub threads: u32,
}

pub async fn run(
    app: AppHandle,
    job_id: String,
    opts: TranscribeOptions,
    cancel: CancellationToken,
) -> Result<Vec<PathBuf>> {
    if !opts.model_path.exists() {
        return Err(anyhow!(
            "Whisper model not found at {}. Download it from the Models tab.",
            opts.model_path.display()
        ));
    }

    let model_str = opts.model_path.to_string_lossy().to_string();
    let input_str = opts.input_wav.to_string_lossy().to_string();
    let prefix_str = opts.output_prefix.to_string_lossy().to_string();
    let lang = opts.language.unwrap_or_else(|| "auto".to_string());

    let mut args: Vec<String> = vec![
        "-m".into(),
        model_str,
        "-f".into(),
        input_str,
        "-l".into(),
        lang,
        "-of".into(),
        prefix_str,
        "-nth".into(),
        "0.3".into(),
        "-t".into(),
        opts.threads.to_string(),
        "--print-progress".into(),
    ];
    for fmt in &opts.formats {
        match fmt.as_str() {
            "srt" => args.push("-osrt".into()),
            "txt" => args.push("-otxt".into()),
            "vtt" => args.push("-ovtt".into()),
            "json" => args.push("-oj".into()),
            _ => {}
        }
    }
    let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();

    let progress_re = Regex::new(r"progress\s*=\s*(\d+)%").unwrap();
    let app_for_lines = app.clone();
    let job_for_lines = job_id.clone();

    let exit = run_streamed(
        "whisper-cli",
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
                            message: format!("[whisper] progress {}%", pct as u32),
                            eta_sec: None,
                        },
                    );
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
        anyhow::bail!("whisper-cli exited with {}", exit.status);
    }

    // Resolve output files. whisper-cli writes <prefix>.<ext>.
    let mut produced: Vec<PathBuf> = Vec::new();
    for fmt in &opts.formats {
        let ext = match fmt.as_str() {
            "srt" => "srt",
            "txt" => "txt",
            "vtt" => "vtt",
            "json" => "json",
            _ => continue,
        };
        let mut p = opts.output_prefix.clone();
        p.set_extension(ext);
        if p.exists() {
            produced.push(p);
        }
    }
    Ok(produced)
}
