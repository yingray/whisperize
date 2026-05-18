use std::path::PathBuf;

use anyhow::{anyhow, Result};
use futures_util::StreamExt;
use sha2::{Digest, Sha256};
use tauri::{AppHandle, Emitter, Manager};
use tokio::io::AsyncWriteExt;
use tokio_util::sync::CancellationToken;

use crate::events::{
    ModelDownloadDone, ModelDownloadProgress, MODEL_DOWNLOAD_DONE, MODEL_DOWNLOAD_PROGRESS,
};
use crate::state::AppState;

pub async fn download(app: AppHandle, model_id: String, cancel: CancellationToken) -> Result<PathBuf> {
    let (url, sha256, filename, models_dir) = {
        let state = app.state::<AppState>();
        let info = crate::model_catalog::list_with_installed(&state.paths.models)
            .into_iter()
            .find(|m| m.id == model_id)
            .ok_or_else(|| anyhow!("unknown model: {}", model_id))?;
        let url = info
            .download_url
            .ok_or_else(|| anyhow!("model {} has no download URL — import the .bin manually", model_id))?;
        (url, info.sha256, info.filename, state.paths.models.clone())
    };
    std::fs::create_dir_all(&models_dir)?;
    let tmp_path = models_dir.join(format!(".tmp.{}", filename));
    let final_path = models_dir.join(&filename);

    let client = reqwest::Client::builder()
        .user_agent("Whisperize/0.1")
        .build()?;
    let resp = client.get(&url).send().await?.error_for_status()?;
    let total = resp.content_length();

    let mut hasher = Sha256::new();
    let mut file = tokio::fs::File::create(&tmp_path).await?;
    let mut stream = resp.bytes_stream();
    let mut downloaded: u64 = 0;
    let mut last_emit = std::time::Instant::now();
    let started = std::time::Instant::now();

    while let Some(chunk) = stream.next().await {
        if cancel.is_cancelled() {
            let _ = tokio::fs::remove_file(&tmp_path).await;
            return Err(anyhow!("cancelled"));
        }
        let bytes = chunk?;
        hasher.update(&bytes);
        file.write_all(&bytes).await?;
        downloaded += bytes.len() as u64;
        if last_emit.elapsed() > std::time::Duration::from_millis(100) {
            let elapsed = started.elapsed().as_secs_f64().max(0.001);
            let speed = (downloaded as f64 / elapsed) as u64;
            let _ = app.emit(
                MODEL_DOWNLOAD_PROGRESS,
                ModelDownloadProgress {
                    model_id: model_id.clone(),
                    bytes_done: downloaded,
                    bytes_total: total,
                    speed_bps: speed,
                },
            );
            last_emit = std::time::Instant::now();
        }
    }
    file.flush().await?;
    drop(file);

    if let Some(expected) = sha256 {
        let got = hex(&hasher.finalize());
        if !got.eq_ignore_ascii_case(&expected) {
            let _ = tokio::fs::remove_file(&tmp_path).await;
            anyhow::bail!(
                "checksum mismatch for {} (expected {}, got {})",
                model_id,
                expected,
                got
            );
        }
    }

    tokio::fs::rename(&tmp_path, &final_path).await?;
    let _ = app.emit(
        MODEL_DOWNLOAD_DONE,
        ModelDownloadDone {
            model_id,
            path: final_path.to_string_lossy().to_string(),
        },
    );
    Ok(final_path)
}

fn hex(bytes: &[u8]) -> String {
    let mut s = String::with_capacity(bytes.len() * 2);
    for b in bytes {
        use std::fmt::Write;
        let _ = write!(s, "{:02x}", b);
    }
    s
}
