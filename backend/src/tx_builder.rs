use chrono::Utc;
use serde_json::json;
use uuid::Uuid;

use crate::models::{BuildTxRequest, TxAction, TxPreview};

pub fn build_transaction_preview(request: BuildTxRequest) -> TxPreview {
    let intent = request.intent;
    let summary = match intent.action {
        TxAction::Transfer => format!(
            "Transfer {} {} to {}{}",
            intent.amount.unwrap_or_default(),
            intent.token,
            intent.recipient.unwrap_or_else(|| "unknown recipient".to_string()),
            schedule_suffix(intent.schedule.as_deref())
        ),
        TxAction::Stake => format!(
            "Stake {} {}{}",
            intent.amount.unwrap_or_default(),
            intent.token,
            schedule_suffix(intent.schedule.as_deref())
        ),
        TxAction::ContractCall => "Prepare smart contract call".to_string(),
        TxAction::BalanceQuery => "Query POT account balance".to_string(),
        TxAction::CancelSchedule => "Cancel scheduled transaction".to_string(),
    };

    let unsigned_payload = json!({
        "chain": "portaldot",
        "pallet": "balances",
        "call": "transfer_allow_death",
        "account": request.account,
        "intent": intent,
        "nonce_strategy": "backend_preview_only_wallet_signs"
    })
    .to_string();

    TxPreview {
        id: Uuid::new_v4(),
        summary,
        estimated_fee: "0.015 POT".to_string(),
        unsigned_payload,
        requires_signature: true,
        created_at: Utc::now(),
    }
}

fn schedule_suffix(schedule: Option<&str>) -> String {
    schedule
        .map(|value| format!(" scheduled {value}"))
        .unwrap_or_default()
}
