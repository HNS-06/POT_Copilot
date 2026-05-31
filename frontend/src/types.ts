export type TxAction =
  | 'transfer'
  | 'stake'
  | 'contract_call'
  | 'balance_query'
  | 'cancel_schedule';

export interface TxIntent {
  action: TxAction;
  token: string;
  amount?: number;
  recipient?: string;
  schedule?: string;
  memo?: string;
}

export interface TxPreview {
  id: string;
  summary: string;
  estimated_fee: string;
  unsigned_payload: string;
  requires_signature: boolean;
  created_at: string;
}

export interface HistoryEntry {
  id: string;
  summary: string;
  status: string;
  tx_hash?: string;
  created_at: string;
}

export interface WalletAccount {
  address: string;
  name?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  intent?: TxIntent;
  preview?: TxPreview;
  statusLogs?: string[];
  isGenerating?: boolean;
  txStatus?: 'pending' | 'signing' | 'signed' | 'submitted' | 'in_block' | 'finalized' | 'cancelled' | 'failed';
  errorReason?: string;
  confidence?: 'high' | 'medium' | 'low';
}

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface Contact {
  name: string;
  address: string;
}


