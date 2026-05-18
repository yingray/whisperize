use std::path::{Path, PathBuf};

use anyhow::Result;

use crate::types::JobStats;

const STEP_INDEX: usize = 3;
#[allow(dead_code)]
const STEP_ID: &str = "export";

pub fn sanitize_filename(name: &str) -> String {
    let mut out = String::with_capacity(name.len());
    for ch in name.chars() {
        match ch {
            '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' | '\0' => out.push('_'),
            c if c.is_control() => out.push('_'),
            c => out.push(c),
        }
    }
    let trimmed = out.trim_matches(|c: char| c == '.' || c.is_whitespace());
    if trimmed.is_empty() {
        return "subtitles".into();
    }
    if trimmed.chars().count() > 200 {
        trimmed.chars().take(200).collect()
    } else {
        trimmed.to_string()
    }
}

fn move_file(src: &Path, dst: &Path) -> Result<()> {
    if let Some(parent) = dst.parent() {
        std::fs::create_dir_all(parent)?;
    }
    if let Err(e) = std::fs::rename(src, dst) {
        // EXDEV (cross-device) fallback
        if e.kind() == std::io::ErrorKind::CrossesDevices || e.raw_os_error() == Some(18) {
            std::fs::copy(src, dst)?;
            std::fs::remove_file(src).ok();
        } else {
            return Err(e.into());
        }
    }
    Ok(())
}

pub struct ExportOutcome {
    pub moved: Vec<PathBuf>,
    pub stats: JobStats,
}

pub fn run(
    inputs: &[PathBuf],
    target_dir: &Path,
    title_stem: &str,
    started_at_ms: i64,
    finished_at_ms: i64,
) -> Result<ExportOutcome> {
    std::fs::create_dir_all(target_dir)?;
    let safe_stem = sanitize_filename(title_stem);
    let mut moved: Vec<PathBuf> = Vec::new();
    let mut srt_path: Option<PathBuf> = None;
    let mut txt_path: Option<PathBuf> = None;
    for src in inputs {
        let ext = src
            .extension()
            .map(|e| e.to_string_lossy().to_string())
            .unwrap_or_default();
        let dst = target_dir.join(format!("{}.{}", safe_stem, ext));
        move_file(src, &dst)?;
        if ext == "srt" {
            srt_path = Some(dst.clone());
        } else if ext == "txt" {
            txt_path = Some(dst.clone());
        }
        moved.push(dst);
    }

    let (word_count, segment_count) = if let Some(p) = &srt_path {
        let raw = std::fs::read_to_string(p).unwrap_or_default();
        let segments = raw
            .lines()
            .filter(|l| l.contains("-->"))
            .count() as u32;
        let words = raw
            .lines()
            .filter(|l| !l.contains("-->") && !l.trim().chars().all(|c| c.is_ascii_digit()))
            .flat_map(|l| l.split_whitespace())
            .count() as u32;
        (words, segments)
    } else if let Some(p) = &txt_path {
        let raw = std::fs::read_to_string(p).unwrap_or_default();
        let words = raw.split_whitespace().count() as u32;
        (words, 0)
    } else {
        (0, 0)
    };

    let run_time_sec = ((finished_at_ms - started_at_ms).max(0) as f32) / 1000.0;

    Ok(ExportOutcome {
        moved,
        stats: JobStats {
            word_count,
            segment_count,
            avg_confidence: None,
            run_time_sec,
        },
    })
}

#[allow(dead_code)]
pub fn step_index() -> usize {
    STEP_INDEX
}
