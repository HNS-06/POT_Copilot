use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TxAction {
    Transfer,
    Stake,
    ContractCall,
    BalanceQuery,
    CancelSchedule,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ParseRequest {
    pub prompt: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TxIntent {
    pub action: TxAction,
    pub token: String,
    pub amount: Option<f64>,
    pub recipient: Option<String>,
    pub schedule: Option<String>,
    pub memo: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BuildTxRequest {
    pub intent: TxIntent,
    pub account: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TxPreview {
    pub id: Uuid,
    pub summary: String,
    pub estimated_fee: String,
    pub unsigned_payload: String,
    pub requires_signature: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubmitRequest {
    pub preview_id: Uuid,
    pub signed_extrinsic: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubmitResponse {
    pub status: String,
    pub tx_hash: String,
    pub block_hash: Option<String>,
    pub explorer_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HistoryEntry {
    pub id: Uuid,
    pub summary: String,
    pub status: String,
    pub tx_hash: Option<String>,
    pub created_at: DateTime<Utc>,
}
