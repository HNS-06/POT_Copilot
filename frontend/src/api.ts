import type { HistoryEntry, TxIntent, TxPreview } from './types';

const jsonHeaders = { 'Content-Type': 'application/json' };

export async function parsePrompt(prompt: string): Promise<TxIntent> {
  const response = await fetch('/api/parse', {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ prompt }),
  });
  return response.json();
}

export async function buildTx(intent: TxIntent, account?: string): Promise<TxPreview> {
  const response = await fetch('/api/build-tx', {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ intent, account }),
  });
  return response.json();
}

export async function submitTx(previewId: string, signedExtrinsic: string) {
  const response = await fetch('/api/submit', {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ preview_id: previewId, signed_extrinsic: signedExtrinsic }),
  });
  return response.json();
}

export async function getHistory(): Promise<HistoryEntry[]> {
  const response = await fetch('/api/history');
  return response.json();
}

export async function getScheduled(): Promise<TxPreview[]> {
  const response = await fetch('/api/scheduled');
  return response.json();
}

export async function cancelScheduled(id: string): Promise<{ status: string; id: string }> {
  const response = await fetch(`/api/scheduled/${id}`, {
    method: 'POST',
    headers: jsonHeaders,
  });
  if (!response.ok) {
    throw new Error('Failed to cancel schedule');
  }
  return response.json();
}

