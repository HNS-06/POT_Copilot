use std::{collections::HashMap, sync::Arc};

use tokio::sync::RwLock;
use uuid::Uuid;

use crate::models::TxPreview;

#[derive(Clone, Default)]
pub struct Scheduler {
    scheduled: Arc<RwLock<HashMap<Uuid, TxPreview>>>,
}

impl Scheduler {
    pub fn new() -> Self {
        Self::default()
    }

    pub async fn schedule(&self, preview: TxPreview) {
        self.scheduled.write().await.insert(preview.id, preview);
    }

    pub async fn list(&self) -> Vec<TxPreview> {
        self.scheduled.read().await.values().cloned().collect()
    }

    pub async fn cancel(&self, id: Uuid) -> bool {
        self.scheduled.write().await.remove(&id).is_some()
    }
}
