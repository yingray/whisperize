use std::path::PathBuf;
use std::sync::Arc;

use anyhow::{anyhow, Result};
use parking_lot::Mutex;
use tauri::{AppHandle, Emitter, Manager};
use tokio_util::sync::CancellationToken;
use uuid::Uuid;

use crate::events::{
    JobCancelledPayload, JobCreatedPayload, JobDonePayload, JobFailedPayload, JobStatePayload,
    JobStepPayload, JOB_CANCELLED, JOB_CREATED, JOB_DONE, JOB_FAILED, JOB_STATE, JOB_STEP,
};
use crate::paths::expand_tilde;
use crate::pipeline::{export, extract, source, transcribe};
use crate::state::{AppState, JobHandle};
use crate::types::{JobOptions, JobSnapshot, JobSource, JobState};

pub struct PipelineInput {
    pub source: JobSource,
    pub options: JobOptions,
}

const STEP_IDS: [&str; 4] = ["download", "extract", "transcribe", "export"];

pub async fn run_pipeline(app: AppHandle, input: PipelineInput) -> Result<String> {
    let job_id = Uuid::new_v4().to_string();
    let started_at = chrono::Utc::now().timestamp_millis();

    let provider = source::provider_from_source(&input.source);
    let title = match &input.source {
        JobSource::File { path } => PathBuf::from(path)
            .file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or_else(|| path.clone()),
        JobSource::Url { url, .. } => url.clone(),
    };

    let snapshot = JobSnapshot {
        id: job_id.clone(),
        source: input.source.clone(),
        title: title.clone(),
        provider: provider.to_string(),
        duration_sec: None,
        state: JobState::Queued,
        active_step: 0,
        progress: 0.0,
        started_at,
        finished_at: None,
        output_files: Vec::new(),
        last_log_line: String::new(),
        eta_sec: None,
        stats: None,
        error: None,
    };

    let cancel = CancellationToken::new();
    let handle = Arc::new(Mutex::new(JobHandle {
        snapshot: snapshot.clone(),
        cancel: cancel.clone(),
    }));
    {
        let state = app.state::<AppState>();
        state.jobs.lock().insert(job_id.clone(), handle.clone());
    }

    let _ = app.emit(
        JOB_CREATED,
        JobCreatedPayload {
            job_id: job_id.clone(),
            snapshot: snapshot.clone(),
        },
    );

    let app_clone = app.clone();
    let job_id_clone = job_id.clone();
    let source_for_history = input.source.clone();
    let title_for_history = title.clone();
    let provider_for_history = provider.to_string();
    let model_id_for_history = input.options.model_id.clone();
    let language_for_history = input.options.language.clone();
    let output_dir_for_history = input.options.output_dir.clone();
    let input_for_task = input;

    tokio::spawn(async move {
        // Wait for a job slot — Semaphore caps how many pipelines run in
        // parallel. Permit drops on scope exit, freeing the slot.
        let permit = {
            let limit = {
                let state = app_clone.state::<AppState>();
                state.job_limit.clone()
            };
            match limit.acquire_owned().await {
                Ok(p) => p,
                Err(e) => {
                    let _ = app_clone.emit(
                        JOB_FAILED,
                        JobFailedPayload {
                            job_id: job_id_clone.clone(),
                            step_id: "queue".into(),
                            error: format!("job slot semaphore closed: {e}"),
                        },
                    );
                    return;
                }
            }
        };

        // Promote Queued -> Running and notify the UI.
        {
            let state = app_clone.state::<AppState>();
            let mut jobs = state.jobs.lock();
            if let Some(h) = jobs.get_mut(&job_id_clone) {
                h.lock().snapshot.state = JobState::Running;
            }
        }
        let _ = app_clone.emit(
            JOB_STATE,
            JobStatePayload {
                job_id: job_id_clone.clone(),
                state: "running".into(),
            },
        );

        let outcome = run_steps(app_clone.clone(), &job_id_clone, input_for_task, cancel.clone()).await;
        drop(permit);
        // Cleanup
        {
            let state = app_clone.state::<AppState>();
            state.jobs.lock().remove(&job_id_clone);
        }
        match outcome {
            Ok(done) => {
                // Persist to history
                let history_item = crate::types::HistoryItem {
                    id: uuid::Uuid::new_v4().to_string(),
                    job_id: job_id_clone.clone(),
                    source_kind: match &source_for_history {
                        JobSource::File { .. } => "file".into(),
                        JobSource::Url { .. } => "url".into(),
                    },
                    source_value: match &source_for_history {
                        JobSource::File { path } => path.clone(),
                        JobSource::Url { url, .. } => url.clone(),
                    },
                    provider: provider_for_history,
                    title: title_for_history,
                    duration_sec: done.duration_sec,
                    model_id: model_id_for_history,
                    language: language_for_history,
                    output_dir: output_dir_for_history.unwrap_or_else(|| {
                        let state = app_clone.state::<AppState>();
                        let s = state.prefs.read().save_location.clone();
                        s
                    }),
                    output_files: done.output_files.clone(),
                    word_count: Some(done.stats.word_count),
                    segment_count: Some(done.stats.segment_count),
                    avg_confidence: done.stats.avg_confidence,
                    started_at,
                    finished_at: chrono::Utc::now().timestamp_millis(),
                    run_time_sec: Some(done.stats.run_time_sec),
                };
                {
                    let state = app_clone.state::<AppState>();
                    let _ = state.db.insert_history(&history_item);
                }
                // Native notification
                use tauri_plugin_notification::NotificationExt;
                let _ = app_clone
                    .notification()
                    .builder()
                    .title("Whisperize")
                    .body(format!(
                        "Done — {} ({} segments)",
                        history_item.title,
                        history_item.segment_count.unwrap_or(0)
                    ))
                    .show();
                let _ = app_clone.emit(
                    JOB_DONE,
                    JobDonePayload {
                        job_id: job_id_clone,
                        output_files: done.output_files,
                        stats: done.stats,
                    },
                );
            }
            Err(err) => {
                if cancel.is_cancelled() {
                    let _ = app_clone.emit(
                        JOB_CANCELLED,
                        JobCancelledPayload {
                            job_id: job_id_clone,
                        },
                    );
                } else {
                    let _ = app_clone.emit(
                        JOB_FAILED,
                        JobFailedPayload {
                            job_id: job_id_clone,
                            step_id: "pipeline".into(),
                            error: err.to_string(),
                        },
                    );
                }
            }
        }
    });

    Ok(job_id)
}

struct StepsDone {
    output_files: Vec<String>,
    stats: crate::types::JobStats,
    duration_sec: Option<f64>,
}

async fn run_steps(
    app: AppHandle,
    job_id: &str,
    input: PipelineInput,
    cancel: CancellationToken,
) -> Result<StepsDone> {
    let started = chrono::Utc::now().timestamp_millis();
    let paths;
    let prefs;
    {
        let state = app.state::<AppState>();
        paths = state.paths.clone();
        prefs = state.prefs.read().clone();
    }
    let work_dir = paths.work.join(job_id);
    std::fs::create_dir_all(&work_dir)?;

    // Disk space sanity — refuse jobs when < 2 GB free in work dir.
    if let Ok(avail) = available_space(&paths.work) {
        if avail < 2 * 1024 * 1024 * 1024 {
            anyhow::bail!(
                "Less than 2 GB free in {} — free up space before running jobs.",
                paths.work.display()
            );
        }
    }

    // ── Step 0: Download (or copy) ──
    emit_step(&app, job_id, 0, "started");
    let source_path = match &input.source {
        JobSource::File { path } => {
            let src = expand_tilde(path);
            if !src.exists() {
                return Err(anyhow!("input file not found: {}", src.display()));
            }
            let dst = work_dir.join(
                src.file_name()
                    .map(|n| n.to_os_string())
                    .unwrap_or_else(|| std::ffi::OsString::from("source")),
            );
            tokio::fs::copy(&src, &dst).await?;
            dst
        }
        JobSource::Url { url, .. } => {
            // P4 — yt-dlp wrapper.
            crate::pipeline::download::run(
                app.clone(),
                job_id.to_string(),
                url.clone(),
                &work_dir,
                &prefs,
                cancel.clone(),
            )
            .await?
        }
    };
    emit_step(&app, job_id, 0, "finished");

    // ── Step 1: Extract → 16kHz mono WAV ──
    emit_step(&app, job_id, 1, "started");
    let duration_sec = extract::probe_duration(&source_path).await.ok().flatten();
    let wav_path = work_dir.join("audio_16k.wav");
    extract::run(
        app.clone(),
        job_id.to_string(),
        extract::ExtractOptions {
            input: source_path.clone(),
            output_wav: wav_path.clone(),
            trim_trailing_silence: input.options.trim_trailing_silence,
            speed_2x: input.options.speed_2x,
        },
        duration_sec,
        cancel.clone(),
    )
    .await?;
    emit_step(&app, job_id, 1, "finished");

    // ── Step 2: Transcribe ──
    emit_step(&app, job_id, 2, "started");
    let model_filename = crate::model_catalog::list_with_installed(&paths.models)
        .into_iter()
        .find(|m| m.id == input.options.model_id)
        .ok_or_else(|| anyhow!("unknown model id: {}", input.options.model_id))?
        .filename;
    let extra_model_dirs = crate::env_setup::extra_model_dirs();
    let model_path =
        crate::model_catalog::resolve_model_path(&paths.models, &extra_model_dirs, &model_filename)
            .ok_or_else(|| {
                anyhow!(
                    "model file {} not found in {} or known fallback locations",
                    model_filename,
                    paths.models.display()
                )
            })?;
    let cores = std::thread::available_parallelism()
        .map(|n| n.get() as u32)
        .unwrap_or(8);
    let produced = transcribe::run(
        app.clone(),
        job_id.to_string(),
        transcribe::TranscribeOptions {
            model_path,
            input_wav: wav_path.clone(),
            output_prefix: work_dir.join("transcript"),
            language: input.options.language.clone(),
            formats: input.options.formats.clone(),
            threads: cores,
        },
        cancel.clone(),
    )
    .await?;
    emit_step(&app, job_id, 2, "finished");

    // ── Step 3: Export ──
    emit_step(&app, job_id, 3, "started");
    let target_dir = expand_tilde(
        input
            .options
            .output_dir
            .clone()
            .unwrap_or_else(|| prefs.save_location.clone()),
    );
    let stem = source_path
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| "subtitles".into());
    let finished = chrono::Utc::now().timestamp_millis();
    let outcome = export::run(&produced, &target_dir, &stem, started, finished)?;
    if !prefs.keep_intermediate {
        let _ = std::fs::remove_file(work_dir.join("audio_16k.wav"));
        let _ = std::fs::remove_file(&source_path);
    }
    emit_step(&app, job_id, 3, "finished");

    Ok(StepsDone {
        output_files: outcome
            .moved
            .into_iter()
            .map(|p| p.to_string_lossy().to_string())
            .collect(),
        stats: outcome.stats,
        duration_sec,
    })
}

#[cfg(unix)]
fn available_space(path: &std::path::Path) -> Result<u64> {
    use std::ffi::CString;
    use std::os::unix::ffi::OsStrExt;
    let c = CString::new(path.as_os_str().as_bytes())?;
    let mut buf: libc::statvfs = unsafe { std::mem::zeroed() };
    let rc = unsafe { libc::statvfs(c.as_ptr(), &mut buf) };
    if rc != 0 {
        anyhow::bail!("statvfs failed: {}", std::io::Error::last_os_error());
    }
    Ok(buf.f_bavail as u64 * buf.f_frsize as u64)
}

#[cfg(not(unix))]
fn available_space(_path: &std::path::Path) -> Result<u64> {
    Ok(u64::MAX)
}

fn emit_step(app: &AppHandle, job_id: &str, idx: usize, status: &str) {
    let _ = app.emit(
        JOB_STEP,
        JobStepPayload {
            job_id: job_id.to_string(),
            step_index: idx,
            step_id: STEP_IDS[idx].to_string(),
            status: status.to_string(),
        },
    );
}
