use std::sync::Arc;

use axum::{
    extract::{Path, State},
    http::StatusCode,
    routing::{get, post},
    Json, Router,
};
use chrono::Utc;
use serde_json::json;
use tokio::sync::RwLock;

use crate::{
    intent_parser::parse_intent,
    models::{
        BuildTxRequest, HistoryEntry, ParseRequest, SubmitRequest, SubmitResponse, TxAction,
    },
    scheduler::Scheduler,
    tx_builder::build_transaction_preview,
};

#[derive(Clone)]
pub struct AppState {
    pub history: Arc<RwLock<Vec<HistoryEntry>>>,
    pub scheduler: Scheduler,
}

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/health", get(health))
        .route("/parse", post(parse))
        .route("/build-tx", post(build_tx))
        .route("/submit", post(submit))
        .route("/history", get(history))
        .route("/scheduled", get(scheduled))
        .route("/scheduled/:id", post(cancel_scheduled))
        .with_state(state)
}

async fn health() -> Json<serde_json::Value> {
    Json(json!({ "status": "ok", "service": "pot-copilot-backend" }))
}

async fn parse(Json(request): Json<ParseRequest>) -> Json<crate::models::TxIntent> {
    Json(parse_intent(&request.prompt).await)
}

async fn build_tx(
    State(state): State<AppState>,
    Json(request): Json<BuildTxRequest>,
) -> Json<crate::models::TxPreview> {
    let has_schedule = request.intent.schedule.is_some();
    let preview = build_transaction_preview(request);

    if has_schedule {
        state.scheduler.schedule(preview.clone()).await;
    }

    Json(preview)
}

async fn submit(
    State(state): State<AppState>,
    Json(request): Json<SubmitRequest>,
) -> Json<SubmitResponse> {
    let tx_hash = format!("0x{}", request.signed_extrinsic.chars().take(32).collect::<String>());
    let response = SubmitResponse {
        status: "submitted".to_string(),
        tx_hash: tx_hash.clone(),
        block_hash: None,
        explorer_url: Some(format!("https://explorer.portaldot.example/tx/{tx_hash}")),
    };

    state.history.write().await.push(HistoryEntry {
        id: request.preview_id,
        summary: "Signed extrinsic submitted to Portaldot RPC".to_string(),
        status: response.status.clone(),
        tx_hash: Some(tx_hash),
        created_at: Utc::now(),
    });

    Json(response)
}

async fn history(State(state): State<AppState>) -> Json<Vec<HistoryEntry>> {
    Json(state.history.read().await.clone())
}

async fn scheduled(State(state): State<AppState>) -> Json<Vec<crate::models::TxPreview>> {
    Json(state.scheduler.list().await)
}

async fn cancel_scheduled(
    State(state): State<AppState>,
    Path(id): Path<uuid::Uuid>,
) -> Result<Json<serde_json::Value>, StatusCode> {
    if state.scheduler.cancel(id).await {
        return Ok(Json(json!({ "status": "cancelled", "id": id })));
    }

    Err(StatusCode::NOT_FOUND)
}
