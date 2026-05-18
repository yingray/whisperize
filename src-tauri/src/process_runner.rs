use std::process::Stdio;

use anyhow::{anyhow, Result};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;
use tokio_util::sync::CancellationToken;

#[derive(Debug, Clone, Copy)]
pub enum Stream {
    Stdout,
    Stderr,
}

pub struct ExitInfo {
    pub status: std::process::ExitStatus,
    pub cancelled: bool,
}

/// Spawn a process and stream each line of stdout/stderr to `on_line`.
/// `cancel` causes the child to be killed and the future to resolve.
pub async fn run_streamed<F>(
    bin: &str,
    args: &[&str],
    on_line: F,
    cancel: CancellationToken,
) -> Result<ExitInfo>
where
    F: Fn(&str, Stream) + Send + Sync + 'static,
{
    let mut cmd = Command::new(bin);
    cmd.args(args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);

    let mut child = cmd
        .spawn()
        .map_err(|e| anyhow!("spawn {} failed: {}", bin, e))?;

    let stdout = child.stdout.take().ok_or_else(|| anyhow!("no stdout"))?;
    let stderr = child.stderr.take().ok_or_else(|| anyhow!("no stderr"))?;

    let on_line = std::sync::Arc::new(on_line);
    let on_out = on_line.clone();
    let on_err = on_line.clone();

    let t_out = tokio::spawn(async move {
        let mut reader = BufReader::new(stdout).lines();
        while let Ok(Some(line)) = reader.next_line().await {
            on_out(&line, Stream::Stdout);
        }
    });
    let t_err = tokio::spawn(async move {
        let mut reader = BufReader::new(stderr).lines();
        while let Ok(Some(line)) = reader.next_line().await {
            on_err(&line, Stream::Stderr);
        }
    });

    let status = tokio::select! {
        s = child.wait() => {
            s.map_err(|e| anyhow!("wait failed: {}", e))?
        }
        _ = cancel.cancelled() => {
            let _ = child.start_kill();
            let s = child.wait().await.map_err(|e| anyhow!("wait after cancel: {}", e))?;
            let _ = t_out.await;
            let _ = t_err.await;
            return Ok(ExitInfo { status: s, cancelled: true });
        }
    };

    let _ = t_out.await;
    let _ = t_err.await;
    Ok(ExitInfo { status, cancelled: false })
}

pub fn classify_brew_tone(line: &str) -> &'static str {
    if line.starts_with("==>") {
        "good"
    } else if line.starts_with("Warning") {
        "warn"
    } else if line.starts_with("Error") || line.contains("==> Errors") {
        "bad"
    } else if line.trim().is_empty() {
        "dim"
    } else {
        "dim"
    }
}
