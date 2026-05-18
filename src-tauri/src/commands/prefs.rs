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
    crate::prefs_store::save(&state.paths.prefs_file, &prefs)?;
    Ok(())
}
