mod intent_parser;
mod models;
mod routes;
mod scheduler;
mod tx_builder;

use std::{net::SocketAddr, sync::Arc};

use axum::Router;
use routes::AppState;
use scheduler::Scheduler;
use tokio::sync::RwLock;
use tower_http::{cors::CorsLayer, trace::TraceLayer};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| {
            "pot_copilot_backend=debug,tower_http=debug,axum=debug".into()
        }))
        .with(tracing_subscriber::fmt::layer())
        .init();

    let state = AppState {
        history: Arc::new(RwLock::new(Vec::new())),
        scheduler: Scheduler::new(),
    };

    let app = Router::new()
        .merge(routes::router(state))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http());

    let addr = SocketAddr::from(([127, 0, 0, 1], 8080));
    tracing::info!("POT Copilot backend listening on http://{addr}");

    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}
