use tauri::State;

use crate::errors::AppResult;
use crate::state::AppState;
use crate::types::Prefs;

#[tauri::command]
pub async fn get_prefs(state: State<'_, AppState>) -> AppResult<Prefs> {
    Ok(state.prefs.read().clone())
}

#[tauri::command]
pub async fn set_prefs(state: State<'_, AppState>, prefs: Prefs) -> AppResult<()> {
    {
        *state.prefs.write() = prefs.clone();
    }
    state.grow_job_limit(prefs.max_concurrent_jobs.max(1) as usize);
    crate::prefs_store::save(&state.paths.prefs_file, &prefs)?;
    Ok(())
}
