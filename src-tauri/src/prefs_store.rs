use anyhow::{Context, Result};
use std::path::Path;

use crate::types::Prefs;

pub fn load(path: &Path) -> Result<Prefs> {
    if !path.exists() {
        return Ok(Prefs::default());
    }
    let raw = std::fs::read_to_string(path).with_context(|| format!("read {}", path.display()))?;
    // Tolerate partial schemas — merge missing fields from default.
    let parsed: serde_json::Value = serde_json::from_str(&raw).unwrap_or(serde_json::Value::Null);
    let default = serde_json::to_value(Prefs::default())?;
    let merged = merge(default, parsed);
    Ok(serde_json::from_value(merged)?)
}

pub fn save(path: &Path, prefs: &Prefs) -> Result<()> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let tmp = path.with_extension("json.tmp");
    let body = serde_json::to_string_pretty(prefs)?;
    std::fs::write(&tmp, body)?;
    std::fs::rename(&tmp, path)?;
    Ok(())
}

fn merge(base: serde_json::Value, overlay: serde_json::Value) -> serde_json::Value {
    use serde_json::Value;
    match (base, overlay) {
        (Value::Object(mut a), Value::Object(b)) => {
            for (k, v) in b {
                let existing = a.remove(&k).unwrap_or(Value::Null);
                a.insert(k, merge(existing, v));
            }
            Value::Object(a)
        }
        (_, Value::Null) => Value::Null,
        (base, overlay) if overlay.is_null() => base,
        (_, overlay) => overlay,
    }
}
