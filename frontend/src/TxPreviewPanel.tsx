import { useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronUp, Clock, Eye, EyeOff, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import type { TxPreview, WalletAccount } from './types';

export default function TxPreviewPanel({
  preview,
  account,
  onApprove,
  onCancel,
}: {
  preview: TxPreview | null;
  account: WalletAccount | null;
  onApprove: () => Promise<void>;
  onCancel: () => void;
}) {
  const [showPayload, setShowPayload] = useState(false);
  const [signing, setSigning] = useState(false);

  async function handleSign() {
    setSigning(true);
    try {
      await onApprove();
    } finally {
      setSigning(false);
    }
  }

  const signerName = account?.name ?? 'Dev Account';
  const signerAddress = account?.address
    ? `${account.address.slice(0, 6)}...${account.address.slice(-6)}`
    : '5Dev...1111';

  return (
    <section className="glass-panel glass-panel-glow rounded-xl p-6 transition-all duration-300 relative overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-4">
        <h2 className="text-lg font-semibold tracking-wide text-zinc-100 flex items-center gap-2">
          <ShieldCheck className="text-emerald-400" size={18} />
          Transaction Preview
        </h2>
        {preview && (
          <span className="text-[10px] bg-emerald-950/60 border border-emerald-900/30 text-emerald-400 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            Ready
          </span>
        )}
      </div>

      {!preview ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <ShieldAlert className="text-zinc-600 mb-3" size={32} />
          <p className="text-sm text-zinc-500">No pending transaction needs approval.</p>
        </div>
      ) : (
        <div className="space-y-5 animate-slide-up relative">
          {/* Hologram signing overlay */}
          {signing && (
            <div className="absolute inset-0 z-30 bg-zinc-950/90 rounded-lg flex flex-col items-center justify-center backdrop-blur-sm">
              <div className="scanner-line"></div>
              <div className="relative flex h-12 w-12 items-center justify-center mb-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-20"></span>
                <div className="relative inline-flex rounded-full h-8 w-8 bg-emerald-950 border border-emerald-500 items-center justify-center text-emerald-400">
                  <ShieldCheck size={18} className="animate-pulse" />
                </div>
              </div>
              <p className="text-sm font-semibold text-zinc-100">Signing Transaction...</p>
              <p className="text-xs text-zinc-500 font-mono mt-1">Polkadot extension interface active</p>
            </div>
          )}

          {/* Transaction Ticket Box */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-5 relative overflow-hidden shadow-inner">
            {/* Ambient Background Grid for ticket */}
            <div className="absolute inset-0 opacity-[0.02] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none"></div>

            <div className="text-center pb-4 mb-4 border-b border-dashed border-zinc-800 relative z-10">
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Extrinsic Blueprint</span>
              <h3 className="text-base font-bold text-zinc-200 mt-1">{preview.summary}</h3>
            </div>

            {/* Visual flow visualizer */}
            <div className="flex items-center justify-between gap-2 bg-zinc-900/50 rounded-lg p-3 border border-zinc-800/50 mb-4 text-xs z-10 relative">
              <div className="text-center flex-1 min-w-0">
                <span className="text-[9px] text-zinc-500 uppercase font-bold block mb-1">Sender</span>
                <span className="font-mono text-zinc-300 truncate block bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800/50">
                  {signerAddress}
                </span>
              </div>
              <div className="flex flex-col items-center justify-center text-zinc-500 shrink-0 px-2">
                <ArrowRight size={14} className="text-emerald-400 animate-pulse" />
              </div>
              <div className="text-center flex-1 min-w-0">
                <span className="text-[9px] text-zinc-500 uppercase font-bold block mb-1">Action Flow</span>
                <span className="font-mono text-emerald-400 font-semibold truncate block bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800/50">
                  {preview.summary.split(' ')[0]}
                </span>
              </div>
            </div>

            {/* Detail Grid */}
            <dl className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg bg-zinc-900/40 p-3 border border-zinc-800/40">
                <dt className="text-zinc-500 font-bold uppercase text-[9px] tracking-wider">Estimated Gas Fee</dt>
                <dd className="mt-1 font-semibold text-zinc-200">{preview.estimated_fee}</dd>
              </div>
              <div className="rounded-lg bg-zinc-900/40 p-3 border border-zinc-800/40">
                <dt className="text-zinc-500 font-bold uppercase text-[9px] tracking-wider">Authorized Signer</dt>
                <dd className="mt-1 font-semibold text-zinc-200 truncate" title={signerName}>
                  {signerName}
                </dd>
              </div>
              <div className="rounded-lg bg-zinc-900/40 p-3 border border-zinc-800/40">
                <dt className="text-zinc-500 font-bold uppercase text-[9px] tracking-wider">Signature Requirement</dt>
                <dd className="mt-1 font-semibold text-amber-400 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping"></span>
                  {preview.requires_signature ? 'Required' : 'Optional'}
                </dd>
              </div>
              <div className="rounded-lg bg-zinc-900/40 p-3 border border-zinc-800/40">
                <dt className="text-zinc-500 font-bold uppercase text-[9px] tracking-wider">Created Timestamp</dt>
                <dd className="mt-1 font-semibold text-zinc-200 flex items-center gap-1.5">
                  <Clock size={11} className="text-zinc-500" />
                  {new Date(preview.created_at).toLocaleTimeString()}
                </dd>
              </div>
            </dl>
          </div>

          {/* JSON Payload Accordion */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/20 overflow-hidden">
            <button
              onClick={() => setShowPayload(!showPayload)}
              className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30 transition-colors"
              type="button"
            >
              <span className="flex items-center gap-1.5">
                {showPayload ? <EyeOff size={13} /> : <Eye size={13} />}
                Unsigned Payload JSON
              </span>
              {showPayload ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {showPayload && (
              <div className="border-t border-zinc-800 p-3 bg-zinc-950">
                <pre className="max-h-40 overflow-y-auto text-[10px] text-emerald-400/90 font-mono leading-relaxed pr-1 select-all">
                  {JSON.stringify(JSON.parse(preview.unsigned_payload), null, 2)}
                </pre>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            <button
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] px-4 py-3 text-sm font-semibold text-zinc-950 transition-all duration-200 shadow-lg shadow-emerald-500/10"
              onClick={handleSign}
              type="button"
            >
              <Check size={16} />
              Sign & Submit
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-zinc-900 hover:bg-zinc-800 active:scale-[0.98] px-4 py-3 text-sm font-semibold text-zinc-300 transition-all duration-200"
              onClick={onCancel}
              type="button"
            >
              <X size={16} />
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
