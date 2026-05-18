use std::collections::HashMap;
use std::sync::Arc;

use parking_lot::{Mutex, RwLock};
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
}

impl AppState {
    pub fn new(paths: AppPaths, prefs: Prefs, db: Db) -> Self {
        Self {
            paths,
            prefs: RwLock::new(prefs),
            jobs: Mutex::new(HashMap::new()),
            installs: Mutex::new(HashMap::new()),
            model_downloads: Mutex::new(HashMap::new()),
            db: Arc::new(db),
        }
    }
}
