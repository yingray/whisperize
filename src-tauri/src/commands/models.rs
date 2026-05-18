use tauri::{AppHandle, Manager, State};
use tokio_util::sync::CancellationToken;

use crate::errors::{AppError, AppResult};
use crate::state::AppState;
use crate::types::ModelInfo;

#[tauri::command]
pub async fn list_models(state: State<'_, AppState>) -> AppResult<Vec<ModelInfo>> {
    Ok(crate::model_catalog::list_with_installed(&state.paths.models))
}

#[tauri::command]
pub async fn download_model(app: AppHandle, model_id: String) -> AppResult<String> {
    let cancel = CancellationToken::new();
    {
        let state = app.state::<AppState>();
        state
            .model_downloads
            .lock()
            .insert(model_id.clone(), cancel.clone());
    }
    let model_id_clone = model_id.clone();
    let app_clone = app.clone();
    let res = crate::model_download::download(app_clone, model_id_clone.clone(), cancel).await;
    {
        let state = app.state::<AppState>();
        state.model_downloads.lock().remove(&model_id_clone);
    }
    let path = res.map_err(|e| AppError::msg(e.to_string()))?;
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn delete_model(state: State<'_, AppState>, model_id: String) -> AppResult<()> {
    let models_dir = state.paths.models.clone();
    let catalog = crate::model_catalog::list_with_installed(&models_dir);
    let target = catalog
        .into_iter()
        .find(|m| m.id == model_id)
        .ok_or_else(|| AppError::msg(format!("unknown model: {}", model_id)))?;
    let path = models_dir.join(&target.filename);
    if path.exists() {
        std::fs::remove_file(&path)?;
    }
    Ok(())
}

#[tauri::command]
pub async fn set_active_model(state: State<'_, AppState>, model_id: String) -> AppResult<()> {
    let next = {
        let mut w = state.prefs.write();
        w.active_model_id = model_id;
        w.clone()
    };
    crate::prefs_store::save(&state.paths.prefs_file, &next)?;
    Ok(())
}
