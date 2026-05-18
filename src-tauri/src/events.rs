use serde::Serialize;

use crate::types::{DepStatus, JobSnapshot, JobStats};

pub const JOB_CREATED: &str = "job:created";
pub const JOB_STATE: &str = "job:state";
pub const JOB_STEP: &str = "job:step";
pub const JOB_PROGRESS: &str = "job:progress";
pub const JOB_LOG: &str = "job:log";
pub const JOB_DONE: &str = "job:done";
pub const JOB_FAILED: &str = "job:failed";
pub const JOB_CANCELLED: &str = "job:cancelled";

pub const INSTALL_STARTED: &str = "install:started";
pub const INSTALL_STDOUT: &str = "install:stdout";
pub const INSTALL_DONE: &str = "install:done";
pub const INSTALL_FAILED: &str = "install:failed";

pub const MODEL_DOWNLOAD_PROGRESS: &str = "model:download:progress";
pub const MODEL_DOWNLOAD_DONE: &str = "model:download:done";

pub const DEPS_CHANGED: &str = "deps:changed";

#[derive(Debug, Serialize, Clone)]
pub struct JobCreatedPayload {
    pub job_id: String,
    pub snapshot: JobSnapshot,
}

#[derive(Debug, Serialize, Clone)]
pub struct JobStatePayload {
    pub job_id: String,
    pub state: String, // queued | running | done | failed | cancelled
}

#[derive(Debug, Serialize, Clone)]
pub struct JobStepPayload {
    pub job_id: String,
    pub step_index: usize,
    pub step_id: String,
    pub status: String, // "started" | "finished"
}

#[derive(Debug, Serialize, Clone)]
pub struct JobProgressPayload {
    pub job_id: String,
    pub step_index: usize,
    pub step_id: String,
    pub progress: f32,
    pub message: String,
    pub eta_sec: Option<f32>,
}

#[derive(Debug, Serialize, Clone)]
pub struct JobLogPayload {
    pub job_id: String,
    pub step_id: String,
    pub line: String,
    pub stream: String, // "stdout" | "stderr"
}

#[derive(Debug, Serialize, Clone)]
pub struct JobDonePayload {
    pub job_id: String,
    pub output_files: Vec<String>,
    pub stats: JobStats,
}

#[derive(Debug, Serialize, Clone)]
pub struct JobFailedPayload {
    pub job_id: String,
    pub step_id: String,
    pub error: String,
}

#[derive(Debug, Serialize, Clone)]
pub struct JobCancelledPayload {
    pub job_id: String,
}

#[derive(Debug, Serialize, Clone)]
pub struct InstallStdoutPayload {
    pub install_id: String,
    pub line: String,
    pub tone: String, // "good" | "warn" | "bad" | "dim"
}

#[derive(Debug, Serialize, Clone)]
pub struct InstallDonePayload {
    pub install_id: String,
    pub results: Vec<DepStatus>,
}

#[derive(Debug, Serialize, Clone)]
pub struct InstallFailedPayload {
    pub install_id: String,
    pub error: String,
}

#[derive(Debug, Serialize, Clone)]
pub struct ModelDownloadProgress {
    pub model_id: String,
    pub bytes_done: u64,
    pub bytes_total: Option<u64>,
    pub speed_bps: u64,
}

#[derive(Debug, Serialize, Clone)]
pub struct ModelDownloadDone {
    pub model_id: String,
    pub path: String,
}
