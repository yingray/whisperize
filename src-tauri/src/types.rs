use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DepStatus {
    pub id: String,
    pub installed: bool,
    pub version: Option<String>,
    pub path: Option<String>,
    pub brew_installed: bool,
    pub latest: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModelInfo {
    pub id: String,
    pub display_name: String,
    pub filename: String,
    pub size_bytes: u64,
    pub download_url: Option<String>,
    pub sha256: Option<String>,
    pub installed: bool,
    pub languages: String,
    pub ram_label: String,
    pub accuracy: u8,
    pub speed_label: String,
    pub notes: String,
    pub is_default: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum JobSource {
    Url { url: String, provider: Option<String> },
    File { path: String },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JobOptions {
    pub model_id: String,
    pub language: Option<String>,
    pub formats: Vec<String>,
    pub output_dir: Option<String>,
    pub speed_2x: bool,
    pub trim_trailing_silence: bool,
    pub keep_intermediate: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum JobState {
    Queued,
    Running,
    Paused,
    Done,
    Failed,
    Cancelled,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct JobStats {
    pub word_count: u32,
    pub segment_count: u32,
    pub avg_confidence: Option<f32>,
    pub run_time_sec: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JobSnapshot {
    pub id: String,
    pub source: JobSource,
    pub title: String,
    pub provider: String,
    pub duration_sec: Option<f64>,
    pub state: JobState,
    pub active_step: usize,
    pub progress: f32,
    pub started_at: i64,
    pub finished_at: Option<i64>,
    pub output_files: Vec<String>,
    pub last_log_line: String,
    pub eta_sec: Option<f32>,
    pub stats: Option<JobStats>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HistoryItem {
    pub id: String,
    pub job_id: String,
    pub source_kind: String,
    pub source_value: String,
    pub provider: String,
    pub title: String,
    pub duration_sec: Option<f64>,
    pub model_id: String,
    pub language: Option<String>,
    pub output_dir: String,
    pub output_files: Vec<String>,
    pub word_count: Option<u32>,
    pub segment_count: Option<u32>,
    pub avg_confidence: Option<f32>,
    pub started_at: i64,
    pub finished_at: i64,
    pub run_time_sec: Option<f32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareInfo {
    pub cpu_brand: String,
    pub cores: u32,
    pub ram_gb: u32,
    pub metal_available: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Prefs {
    pub theme: String,
    pub density: String,
    pub accent: String,
    pub font: String,
    pub default_format: String,
    pub save_location: String,
    pub open_when_done: bool,
    pub max_chars_per_line: u32,
    pub max_link_quality: String,
    pub browser_cookies: String,
    pub concurrent_downloads: u32,
    pub auto_vad: bool,
    pub language_hints: Vec<String>,
    pub keep_intermediate: bool,
    pub active_model_id: String,
    #[serde(default = "default_max_concurrent_jobs")]
    pub max_concurrent_jobs: u32,
}

fn default_max_concurrent_jobs() -> u32 {
    3
}

impl Default for Prefs {
    fn default() -> Self {
        Self {
            theme: "light".into(),
            density: "compact".into(),
            accent: "indigo".into(),
            font: "inter".into(),
            default_format: "srt".into(),
            save_location: "~/Movies/Subs".into(),
            open_when_done: true,
            max_chars_per_line: 28,
            max_link_quality: "480p".into(),
            browser_cookies: "".into(),
            concurrent_downloads: 2,
            auto_vad: true,
            language_hints: vec!["zh".into(), "en".into()],
            keep_intermediate: false,
            active_model_id: "breeze-asr-q5k".into(),
            max_concurrent_jobs: default_max_concurrent_jobs(),
        }
    }
}
