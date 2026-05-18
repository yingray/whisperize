use tauri::{AppHandle, State};

use crate::errors::{AppError, AppResult};
use crate::pipeline::{run_pipeline, PipelineInput};
use crate::state::AppState;
use crate::types::{JobOptions, JobSnapshot, JobSource};

#[tauri::command]
pub async fn start_job(
    app: AppHandle,
    source: JobSource,
    options: JobOptions,
) -> AppResult<String> {
    run_pipeline(app, PipelineInput { source, options })
        .await
        .map_err(|e| AppError::msg(e.to_string()))
}

#[tauri::command]
pub async fn cancel_job(state: State<'_, AppState>, job_id: String) -> AppResult<()> {
    if let Some(handle) = state.jobs.lock().get(&job_id).cloned() {
        handle.lock().cancel.cancel();
    }
    Ok(())
}

#[tauri::command]
pub async fn list_jobs(state: State<'_, AppState>) -> AppResult<Vec<JobSnapshot>> {
    let jobs = state.jobs.lock();
    Ok(jobs.values().map(|h| h.lock().snapshot.clone()).collect())
}

#[tauri::command]
pub async fn get_job(state: State<'_, AppState>, job_id: String) -> AppResult<JobSnapshot> {
    let jobs = state.jobs.lock();
    jobs.get(&job_id)
        .map(|h| h.lock().snapshot.clone())
        .ok_or_else(|| AppError::msg(format!("job not found: {}", job_id)))
}
