use std::path::Path;

use anyhow::{anyhow, Result};
use parking_lot::Mutex;
use rusqlite::{params, Connection, OptionalExtension};

use crate::types::HistoryItem;

pub struct Db {
    pub conn: Mutex<Connection>,
}

impl Db {
    pub fn open(path: &Path) -> Result<Self> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let conn = Connection::open(path)?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.migrate()?;
        Ok(db)
    }

    fn migrate(&self) -> Result<()> {
        let conn = self.conn.lock();
        let version: i64 = conn
            .query_row("PRAGMA user_version;", [], |r| r.get(0))
            .unwrap_or(0);
        if version < 1 {
            conn.execute_batch(
                r#"
                CREATE TABLE IF NOT EXISTS history (
                    id TEXT PRIMARY KEY,
                    job_id TEXT NOT NULL,
                    source_kind TEXT NOT NULL,
                    source_value TEXT NOT NULL,
                    provider TEXT NOT NULL,
                    title TEXT NOT NULL,
                    duration_sec REAL,
                    model_id TEXT NOT NULL,
                    language TEXT,
                    output_dir TEXT NOT NULL,
                    output_files TEXT NOT NULL,
                    word_count INTEGER,
                    segment_count INTEGER,
                    avg_confidence REAL,
                    started_at INTEGER NOT NULL,
                    finished_at INTEGER NOT NULL,
                    run_time_sec REAL
                );
                CREATE INDEX IF NOT EXISTS history_finished_at ON history(finished_at DESC);
                PRAGMA user_version = 1;
                "#,
            )?;
        }
        Ok(())
    }

    pub fn insert_history(&self, item: &HistoryItem) -> Result<()> {
        let conn = self.conn.lock();
        conn.execute(
            r#"INSERT INTO history (
                id, job_id, source_kind, source_value, provider, title,
                duration_sec, model_id, language, output_dir, output_files,
                word_count, segment_count, avg_confidence, started_at, finished_at, run_time_sec
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"#,
            params![
                item.id,
                item.job_id,
                item.source_kind,
                item.source_value,
                item.provider,
                item.title,
                item.duration_sec,
                item.model_id,
                item.language,
                item.output_dir,
                serde_json::to_string(&item.output_files).unwrap_or_default(),
                item.word_count,
                item.segment_count,
                item.avg_confidence,
                item.started_at,
                item.finished_at,
                item.run_time_sec,
            ],
        )?;
        Ok(())
    }

    pub fn list_history(&self, limit: Option<u32>) -> Result<Vec<HistoryItem>> {
        let conn = self.conn.lock();
        let limit = limit.unwrap_or(500) as i64;
        let mut stmt = conn.prepare(
            r#"SELECT id, job_id, source_kind, source_value, provider, title,
                duration_sec, model_id, language, output_dir, output_files,
                word_count, segment_count, avg_confidence, started_at, finished_at, run_time_sec
               FROM history ORDER BY finished_at DESC LIMIT ?"#,
        )?;
        let rows = stmt.query_map([limit], |r| {
            let files_str: String = r.get(10)?;
            let output_files: Vec<String> = serde_json::from_str(&files_str).unwrap_or_default();
            Ok(HistoryItem {
                id: r.get(0)?,
                job_id: r.get(1)?,
                source_kind: r.get(2)?,
                source_value: r.get(3)?,
                provider: r.get(4)?,
                title: r.get(5)?,
                duration_sec: r.get(6)?,
                model_id: r.get(7)?,
                language: r.get(8)?,
                output_dir: r.get(9)?,
                output_files,
                word_count: r.get(11)?,
                segment_count: r.get(12)?,
                avg_confidence: r.get(13)?,
                started_at: r.get(14)?,
                finished_at: r.get(15)?,
                run_time_sec: r.get(16)?,
            })
        })?;
        let mut out = Vec::new();
        for row in rows {
            out.push(row?);
        }
        Ok(out)
    }

    pub fn delete_history(&self, id: &str) -> Result<()> {
        let conn = self.conn.lock();
        let affected = conn.execute("DELETE FROM history WHERE id = ?", [id])?;
        if affected == 0 {
            return Err(anyhow!("history item not found: {}", id));
        }
        Ok(())
    }

    pub fn get_history_by_job(&self, job_id: &str) -> Result<Option<HistoryItem>> {
        let conn = self.conn.lock();
        let mut stmt = conn.prepare(
            r#"SELECT id, job_id, source_kind, source_value, provider, title,
                duration_sec, model_id, language, output_dir, output_files,
                word_count, segment_count, avg_confidence, started_at, finished_at, run_time_sec
               FROM history WHERE job_id = ? ORDER BY finished_at DESC LIMIT 1"#,
        )?;
        let result = stmt
            .query_row([job_id], |r| {
                let files_str: String = r.get(10)?;
                let output_files: Vec<String> = serde_json::from_str(&files_str).unwrap_or_default();
                Ok(HistoryItem {
                    id: r.get(0)?,
                    job_id: r.get(1)?,
                    source_kind: r.get(2)?,
                    source_value: r.get(3)?,
                    provider: r.get(4)?,
                    title: r.get(5)?,
                    duration_sec: r.get(6)?,
                    model_id: r.get(7)?,
                    language: r.get(8)?,
                    output_dir: r.get(9)?,
                    output_files,
                    word_count: r.get(11)?,
                    segment_count: r.get(12)?,
                    avg_confidence: r.get(13)?,
                    started_at: r.get(14)?,
                    finished_at: r.get(15)?,
                    run_time_sec: r.get(16)?,
                })
            })
            .optional()?;
        Ok(result)
    }
}
