use crate::models::{TxAction, TxIntent};

pub async fn parse_intent(prompt: &str) -> TxIntent {
    let normalized = prompt.trim().to_lowercase();

    if normalized.contains("balance") {
        return TxIntent {
            action: TxAction::BalanceQuery,
            token: "POT".to_string(),
            amount: None,
            recipient: None,
            schedule: None,
            memo: Some(prompt.to_string()),
        };
    }

    if normalized.contains("cancel") {
        return TxIntent {
            action: TxAction::CancelSchedule,
            token: "POT".to_string(),
            amount: None,
            recipient: None,
            schedule: extract_schedule(prompt),
            memo: Some(prompt.to_string()),
        };
    }

    if normalized.contains("stake") {
        return TxIntent {
            action: TxAction::Stake,
            token: "POT".to_string(),
            amount: extract_amount(prompt),
            recipient: None,
            schedule: extract_schedule(prompt),
            memo: Some(prompt.to_string()),
        };
    }

    TxIntent {
        action: TxAction::Transfer,
        token: "POT".to_string(),
        amount: extract_amount(prompt),
        recipient: extract_recipient(prompt),
        schedule: extract_schedule(prompt),
        memo: Some(prompt.to_string()),
    }
}

fn extract_amount(prompt: &str) -> Option<f64> {
    prompt
        .split_whitespace()
        .find_map(|part| part.trim_matches(|c: char| !c.is_ascii_digit() && c != '.').parse().ok())
}

fn extract_recipient(prompt: &str) -> Option<String> {
    let words: Vec<&str> = prompt.split_whitespace().collect();
    words
        .windows(2)
        .find(|window| window[0].eq_ignore_ascii_case("to"))
        .map(|window| window[1].trim_matches(|c: char| !c.is_alphanumeric()).to_string())
}

fn extract_schedule(prompt: &str) -> Option<String> {
    let lower = prompt.to_lowercase();
    for marker in [" every ", " after ", " at ", " tomorrow", " friday"] {
        if let Some(index) = lower.find(marker) {
            return Some(prompt[index..].trim().to_string());
        }
    }
    None
}
