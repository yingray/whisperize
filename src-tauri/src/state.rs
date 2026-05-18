use std::collections::HashMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;

use parking_lot::{Mutex, RwLock};
use tokio::sync::Semaphore;
use tokio_util::sync::CancellationToken;

use crate::db::Db;
use crate::paths::AppPaths;
use crate::types::{JobSnapshot, Prefs};

pub struct JobHandle {
    pub snapshot: JobSnapshot,
    pub cancel: CancellationToken,
}

pub struct AppState {
    pub paths: AppPaths,
    pub prefs: RwLock<Prefs>,
    pub jobs: Mutex<HashMap<String, Arc<Mutex<JobHandle>>>>,
    pub installs: Mutex<HashMap<String, CancellationToken>>,
    pub model_downloads: Mutex<HashMap<String, CancellationToken>>,
    pub db: Arc<Db>,
    /// Caps the number of pipelines running in parallel. Sized from
    /// `prefs.max_concurrent_jobs` at boot; can only grow at runtime.
    pub job_limit: Arc<Semaphore>,
    /// Tracks the active permit count so set_prefs can grow the
    /// semaphore (shrinking takes effect on restart).
    pub job_limit_current: AtomicUsize,
}

impl AppState {
    pub fn new(paths: AppPaths, prefs: Prefs, db: Db) -> Self {
        let limit = prefs.max_concurrent_jobs.max(1) as usize;
        Self {
            paths,
            prefs: RwLock::new(prefs),
            jobs: Mutex::new(HashMap::new()),
            installs: Mutex::new(HashMap::new()),
            model_downloads: Mutex::new(HashMap::new()),
            db: Arc::new(db),
            job_limit: Arc::new(Semaphore::new(limit)),
            job_limit_current: AtomicUsize::new(limit),
        }
    }

    /// Grow the live job-limit semaphore. Shrinking is intentionally
    /// not supported (would block in-flight jobs); takes effect at
    /// next restart.
    pub fn grow_job_limit(&self, new_limit: usize) {
        let current = self.job_limit_current.load(Ordering::SeqCst);
        if new_limit > current {
            self.job_limit.add_permits(new_limit - current);
            self.job_limit_current.store(new_limit, Ordering::SeqCst);
        }
    }
}
