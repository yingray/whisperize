mod brew;
mod commands;
mod db;
mod deps_check;
mod env_setup;
mod errors;
mod events;
mod model_catalog;
mod model_download;
mod paths;
mod pipeline;
mod prefs_store;
mod process_runner;
mod state;
mod types;

use tauri::Manager;

use crate::paths::AppPaths;
use crate::state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let _ = tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .with_target(false)
        .compact()
        .try_init();

    // Finder-launched apps don't inherit the user's shell PATH; without
    // this, which/Command can't find /opt/homebrew/bin/* or pyenv shims.
    env_setup::fix_path();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let handle = app.handle().clone();
            let paths = AppPaths::resolve(&handle)?;
            let prefs = prefs_store::load(&paths.prefs_file).unwrap_or_default();
            let db = db::Db::open(&paths.db_file).map_err(|e| Box::new(std::io::Error::other(e.to_string())))?;
            app.manage(AppState::new(paths, prefs, db));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::prefs::get_prefs,
            commands::prefs::set_prefs,
            commands::deps::check_dependencies,
            commands::deps::install_dependencies,
            commands::deps::cancel_install,
            commands::jobs::start_job,
            commands::jobs::cancel_job,
            commands::jobs::list_jobs,
            commands::jobs::get_job,
            commands::models::list_models,
            commands::models::download_model,
            commands::models::delete_model,
            commands::models::set_active_model,
            commands::history::list_history,
            commands::history::delete_history_item,
            commands::system::detect_hardware,
            commands::system::open_in_finder,
            commands::system::read_subtitle_file,
            commands::system::paste_from_clipboard,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
