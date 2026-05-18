use std::path::Path;

use crate::types::ModelInfo;

#[derive(Clone)]
struct CatalogEntry {
    id: &'static str,
    filename: &'static str,
    display_name: &'static str,
    size_bytes: u64,
    download_url: Option<&'static str>,
    sha256: Option<&'static str>,
    languages: &'static str,
    ram_label: &'static str,
    accuracy: u8,
    speed_label: &'static str,
    notes: &'static str,
    is_default: bool,
}

const CATALOG: &[CatalogEntry] = &[
    CatalogEntry {
        id: "tiny",
        filename: "ggml-tiny.bin",
        display_name: "ggml-tiny.bin",
        size_bytes: 75 * 1024 * 1024,
        download_url: Some("https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin"),
        sha256: None,
        languages: "multilingual",
        ram_label: "~1 GB",
        accuracy: 1,
        speed_label: "~30×",
        notes: "Fastest. Good for quick drafts or low-power machines.",
        is_default: false,
    },
    CatalogEntry {
        id: "base",
        filename: "ggml-base.bin",
        display_name: "ggml-base.bin",
        size_bytes: 142 * 1024 * 1024,
        download_url: Some("https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin"),
        sha256: None,
        languages: "multilingual",
        ram_label: "~1 GB",
        accuracy: 2,
        speed_label: "~15×",
        notes: "Balanced speed and quality for everyday meeting audio.",
        is_default: false,
    },
    CatalogEntry {
        id: "small",
        filename: "ggml-small.bin",
        display_name: "ggml-small.bin",
        size_bytes: 466 * 1024 * 1024,
        download_url: Some("https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin"),
        sha256: None,
        languages: "multilingual",
        ram_label: "~2 GB",
        accuracy: 3,
        speed_label: "~6×",
        notes: "Strong on mixed-language conversations.",
        is_default: false,
    },
    CatalogEntry {
        id: "medium",
        filename: "ggml-medium.bin",
        display_name: "ggml-medium.bin",
        size_bytes: 1_500 * 1024 * 1024,
        download_url: Some("https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-medium.bin"),
        sha256: None,
        languages: "multilingual",
        ram_label: "~5 GB",
        accuracy: 4,
        speed_label: "~2×",
        notes: "Use for noisy audio or heavy accents.",
        is_default: false,
    },
    CatalogEntry {
        // Breeze ASR is not on whisper.cpp's official list. Users either
        // import the .bin manually or download from MediaTek-Research's HF.
        id: "breeze-asr-q5k",
        filename: "ggml-breeze-asr-q5k.bin",
        display_name: "ggml-breeze-asr-q5k.bin",
        size_bytes: 1_081_185_280,
        download_url: None,
        sha256: None,
        languages: "zh + multilingual",
        ram_label: "~3 GB",
        accuracy: 5,
        speed_label: "~3×",
        notes: "MediaTek Research — best-in-class for Chinese. Import the .bin manually for now.",
        is_default: true,
    },
];

pub fn list_with_installed(models_dir: &Path) -> Vec<ModelInfo> {
    let extra_dirs = crate::env_setup::extra_model_dirs();
    CATALOG
        .iter()
        .map(|e| {
            let installed = resolve_model_path(models_dir, &extra_dirs, e.filename).is_some();
            ModelInfo {
                id: e.id.into(),
                display_name: e.display_name.into(),
                filename: e.filename.into(),
                size_bytes: e.size_bytes,
                download_url: e.download_url.map(|s| s.to_string()),
                sha256: e.sha256.map(|s| s.to_string()),
                installed,
                languages: e.languages.into(),
                ram_label: e.ram_label.into(),
                accuracy: e.accuracy,
                speed_label: e.speed_label.into(),
                notes: e.notes.into(),
                is_default: e.is_default,
            }
        })
        .collect()
}

/// Locate a model .bin: prefer the app's own models dir, fall back to any
/// known external location (homebrew share dir, a sibling whisper.cpp clone,
/// etc.) so users with an existing setup don't have to re-download.
pub fn resolve_model_path(
    models_dir: &Path,
    extra_dirs: &[std::path::PathBuf],
    filename: &str,
) -> Option<std::path::PathBuf> {
    let primary = models_dir.join(filename);
    if primary.exists() {
        return Some(primary);
    }
    for d in extra_dirs {
        let p = d.join(filename);
        if p.exists() {
            return Some(p);
        }
    }
    None
}

#[allow(dead_code)]
pub fn find(id: &str) -> Option<CatalogEntry> {
    CATALOG.iter().find(|e| e.id == id).cloned()
}
