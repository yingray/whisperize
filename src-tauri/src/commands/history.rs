use tauri::State;

use crate::errors::{AppError, AppResult};
use crate::state::AppState;
use crate::types::HistoryItem;

#[tauri::command]
pub async fn list_history(
    state: State<'_, AppState>,
    limit: Option<u32>,
) -> AppResult<Vec<HistoryItem>> {
    state
        .db
        .list_history(limit)
        .map_err(|e| AppError::msg(e.to_string()))
}

#[tauri::command]
pub async fn delete_history_item(state: State<'_, AppState>, id: String) -> AppResult<()> {
    state
        .db
        .delete_history(&id)
        .map_err(|e| AppError::msg(e.to_string()))
}
