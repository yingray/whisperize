use tauri::{AppHandle, Manager, State};
use tokio_util::sync::CancellationToken;
use uuid::Uuid;

use crate::errors::{AppError, AppResult};
use crate::state::AppState;
use crate::types::DepStatus;

#[tauri::command]
pub async fn check_dependencies(_state: State<'_, AppState>) -> AppResult<Vec<DepStatus>> {
    let res = tokio::task::spawn_blocking(crate::deps_check::check_all)
        .await
        .map_err(|e| AppError::msg(format!("join: {e}")))?;
    Ok(res)
}

#[tauri::command]
pub async fn install_dependencies(app: AppHandle, ids: Vec<String>) -> AppResult<String> {
    if which::which("brew").is_err() {
        return Err(AppError::msg(
            "Homebrew is not installed. Visit https://brew.sh to install it first.",
        ));
    }
    let install_id = Uuid::new_v4().to_string();
    let cancel = CancellationToken::new();

    // Register cancellation token while we still hold a borrow of State.
    {
        let state = app.state::<AppState>();
        state.installs.lock().insert(install_id.clone(), cancel.clone());
    }

    let install_id_clone = install_id.clone();
    let app_clone = app.clone();
    tokio::spawn(async move {
        crate::brew::install_packages(app_clone.clone(), install_id_clone.clone(), ids, cancel).await;
        // Cleanup
        let state = app_clone.state::<AppState>();
        state.installs.lock().remove(&install_id_clone);
    });

    Ok(install_id)
}

#[tauri::command]
pub async fn cancel_install(state: State<'_, AppState>, install_id: String) -> AppResult<()> {
    if let Some(tok) = state.installs.lock().get(&install_id) {
        tok.cancel();
    }
    Ok(())
}
