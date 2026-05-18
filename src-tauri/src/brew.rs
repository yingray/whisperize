use tauri::{AppHandle, Emitter};
use tokio_util::sync::CancellationToken;

use crate::events::{
    InstallDonePayload, InstallFailedPayload, InstallStdoutPayload, INSTALL_DONE, INSTALL_FAILED,
    INSTALL_STARTED, INSTALL_STDOUT,
};
use crate::process_runner::{classify_brew_tone, run_streamed};

pub async fn install_packages(
    app: AppHandle,
    install_id: String,
    packages: Vec<String>,
    cancel: CancellationToken,
) {
    let _ = app.emit(
        INSTALL_STARTED,
        serde_json::json!({
            "install_id": install_id,
            "packages": packages,
        }),
    );

    let args: Vec<String> = std::iter::once("install".to_string())
        .chain(packages.iter().cloned())
        .collect();
    let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();

    let app_for_lines = app.clone();
    let install_id_for_lines = install_id.clone();
    let result = run_streamed(
        "brew",
        &arg_refs,
        move |line, _stream| {
            let tone = classify_brew_tone(line);
            let _ = app_for_lines.emit(
                INSTALL_STDOUT,
                InstallStdoutPayload {
                    install_id: install_id_for_lines.clone(),
                    line: line.to_string(),
                    tone: tone.to_string(),
                },
            );
        },
        cancel.clone(),
    )
    .await;

    match result {
        Ok(info) if info.cancelled => {
            let _ = app.emit(
                INSTALL_FAILED,
                InstallFailedPayload {
                    install_id,
                    error: "cancelled".to_string(),
                },
            );
        }
        Ok(info) if info.status.success() => {
            let results = crate::deps_check::check_all();
            let _ = app.emit(
                INSTALL_DONE,
                InstallDonePayload {
                    install_id,
                    results,
                },
            );
        }
        Ok(info) => {
            let _ = app.emit(
                INSTALL_FAILED,
                InstallFailedPayload {
                    install_id,
                    error: format!("brew exited with {}", info.status),
                },
            );
        }
        Err(e) => {
            let _ = app.emit(
                INSTALL_FAILED,
                InstallFailedPayload {
                    install_id,
                    error: e.to_string(),
                },
            );
        }
    }
}
