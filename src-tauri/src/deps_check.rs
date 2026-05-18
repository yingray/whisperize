use regex::Regex;
use std::process::Command;

use crate::types::DepStatus;

#[derive(Clone, Copy)]
struct DepDescriptor {
    id: &'static str,
    args: &'static [&'static str],
    version_regex: &'static str,
}

const DEPS: &[DepDescriptor] = &[
    DepDescriptor {
        id: "ffmpeg",
        args: &["-version"],
        version_regex: r"ffmpeg version (\S+)",
    },
    DepDescriptor {
        id: "yt-dlp",
        args: &["--version"],
        version_regex: r"^(\d{4}\.\d{2}\.\d{2})",
    },
    DepDescriptor {
        id: "whisper-cli",
        args: &["--help"],
        // whisper.cpp version prints in --help banner; tolerate multiple shapes.
        version_regex: r"whisper\.?cpp\s*v?(\d+\.\d+(?:\.\d+)?)",
    },
];

fn check_one(d: DepDescriptor) -> DepStatus {
    let path = which::which(d.id).ok();
    let installed = path.is_some();
    let version = path.as_ref().and_then(|p| {
        let out = Command::new(p).args(d.args).output().ok()?;
        // whisper-cli sometimes prints version to stderr; combine both.
        let stdout = String::from_utf8_lossy(&out.stdout);
        let stderr = String::from_utf8_lossy(&out.stderr);
        let combined = format!("{}\n{}", stdout, stderr);
        Regex::new(d.version_regex)
            .ok()
            .and_then(|re| re.captures(&combined))
            .and_then(|c| c.get(1).map(|m| m.as_str().to_string()))
    });
    let brew_installed = path
        .as_ref()
        .map(|p| {
            let s = p.to_string_lossy();
            s.contains("/opt/homebrew/") || s.contains("/usr/local/Cellar/")
        })
        .unwrap_or(false);
    DepStatus {
        id: d.id.into(),
        installed,
        version,
        path: path.map(|p| p.to_string_lossy().to_string()),
        brew_installed,
        latest: None,
    }
}

pub fn check_all() -> Vec<DepStatus> {
    DEPS.iter().copied().map(check_one).collect()
}
