use std::path::PathBuf;

/// Apps launched from Finder / Spotlight do not inherit the shell's PATH —
/// they only get the system default `/usr/bin:/bin:/usr/sbin:/sbin`. So
/// `which::which("ffmpeg")` fails for Homebrew-installed binaries,
/// pyenv shims, etc. Patch PATH at startup so subprocesses + which see
/// the same binaries the user does in Terminal.
pub fn fix_path() {
    let mut paths: Vec<PathBuf> =
        std::env::split_paths(&std::env::var_os("PATH").unwrap_or_default()).collect();

    let mut extras: Vec<PathBuf> = vec![
        // Homebrew on Apple Silicon
        "/opt/homebrew/bin".into(),
        "/opt/homebrew/sbin".into(),
        // Homebrew on Intel
        "/usr/local/bin".into(),
        "/usr/local/sbin".into(),
        // MacPorts
        "/opt/local/bin".into(),
        "/opt/local/sbin".into(),
    ];
    if let Some(home) = dirs::home_dir() {
        // Common per-user prefixes for language version managers.
        for sub in [
            ".pyenv/shims",
            ".rbenv/shims",
            ".nodenv/shims",
            ".local/bin",
            "bin",
            ".cargo/bin",
        ] {
            extras.push(home.join(sub));
        }
    }

    for extra in extras.into_iter().rev() {
        if extra.exists() && !paths.contains(&extra) {
            paths.insert(0, extra);
        }
    }

    if let Ok(joined) = std::env::join_paths(paths) {
        std::env::set_var("PATH", joined);
    }
}

/// Other directories where `ggml-*.bin` files may already live —
/// e.g. a clone of whisper.cpp the user built before installing Whisperize.
pub fn extra_model_dirs() -> Vec<PathBuf> {
    let mut out: Vec<PathBuf> = Vec::new();
    let candidates = [
        // Homebrew whisper-cpp ships some sample models here.
        "/opt/homebrew/share/whisper-cpp/models",
        "/usr/local/share/whisper-cpp/models",
    ];
    for c in candidates {
        let p = PathBuf::from(c);
        if p.exists() {
            out.push(p);
        }
    }
    if let Some(home) = dirs::home_dir() {
        for sub in [
            "Library/Caches/whisper.cpp/models",
            "whisper.cpp/models",
            "ai-personal/google-meets-transcripts/whisper.cpp/models",
        ] {
            let p = home.join(sub);
            if p.exists() {
                out.push(p);
            }
        }
    }
    out
}
