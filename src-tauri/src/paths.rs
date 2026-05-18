use anyhow::{Context, Result};
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

#[derive(Clone, Debug)]
pub struct AppPaths {
    pub data: PathBuf,
    pub models: PathBuf,
    pub work: PathBuf,
    pub logs: PathBuf,
    pub job_logs: PathBuf,
    pub prefs_file: PathBuf,
    pub db_file: PathBuf,
    pub default_output: PathBuf,
}

impl AppPaths {
    pub fn resolve(app: &AppHandle) -> Result<Self> {
        let data = app
            .path()
            .app_data_dir()
            .context("resolve app_data_dir")?;
        let models = data.join("models");
        let work = data.join("work");
        let logs = data.join("logs");
        let job_logs = logs.join("jobs");
        let prefs_file = data.join("prefs.json");
        let db_file = data.join("whisperize.db");
        let default_output = dirs::home_dir()
            .context("resolve home dir")?
            .join("Movies")
            .join("Subs");
        for p in [&data, &models, &work, &logs, &job_logs, &default_output] {
            if !p.exists() {
                std::fs::create_dir_all(p).with_context(|| format!("mkdir {}", p.display()))?;
            }
        }
        Ok(Self {
            data,
            models,
            work,
            logs,
            job_logs,
            prefs_file,
            db_file,
            default_output,
        })
    }
}

pub fn expand_tilde<S: AsRef<str>>(path: S) -> PathBuf {
    let s = path.as_ref();
    if let Some(stripped) = s.strip_prefix("~/") {
        if let Some(home) = dirs::home_dir() {
            return home.join(stripped);
        }
    }
    PathBuf::from(s)
}
