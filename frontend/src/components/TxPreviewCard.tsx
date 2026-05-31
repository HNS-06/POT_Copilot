import { useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronUp, Clock, Copy, ExternalLink, HelpCircle, Loader2 } from 'lucide-react';
import type { TxPreview, TxIntent } from '../types';

interface TxPreviewCardProps {
  intent: TxIntent;
  preview: TxPreview;
  txStatus?: 'pending' | 'signing' | 'signed' | 'submitted' | 'in_block' | 'finalized' | 'cancelled' | 'failed';
  errorReason?: string;
  networkName: string;
  onApprove: () => Promise<void>;
  onCancel: () => void;
}

export default function TxPreviewCard({
  intent,
  preview,
  txStatus = 'pending',
  errorReason,
  networkName,
  onApprove,
  onCancel,
}: TxPreviewCardProps) {
  const [showExtrinsic, setShowExtrinsic] = useState(false);
  const [copiedHex, setCopiedHex] = useState(false);

  // Parse details
  const amount = intent.amount || 0;
  const action = intent.action.toUpperCase();

  // Color mappings
  const actionBadgeColors: Record<string, string> = {
    TRANSFER: 'bg-emerald-950/60 border-emerald-800 text-emerald-400',
    SCHEDULE: 'bg-blue-950/60 border-blue-800 text-blue-400',
    QUERY: 'bg-zinc-900 border-zinc-700 text-zinc-400',
    STAKE: 'bg-amber-950/60 border-amber-850 text-amber-400',
    CANCEL_SCHEDULE: 'bg-red-950/60 border-red-800 text-red-400',
  };

  // Human-readable summary helper
  const renderSummary = () => {
    if (intent.action === 'transfer') {
      const recipientName = intent.recipient || 'unknown';
      const shortRecipient = recipientName.length > 8 ? `${recipientName.slice(0, 5)}...${recipientName.slice(-4)}` : recipientName;
      return `Send ${amount.toFixed(2)} POT → ${shortRecipient}`;
    }
    if (intent.action === 'stake') {
      return `Stake ${amount.toFixed(2)} POT`;
    }
    if (intent.action === 'balance_query') {
      return `Query POT balance`;
    }
    if (intent.action === 'cancel_schedule') {
      return `Cancel automated schedule`;
    }
    return preview.summary;
  };

  // Raw extrinsic mock hex generator
  const getRawHex = () => {
    try {
      const payloadObj = JSON.parse(preview.unsigned_payload);
      const str = JSON.stringify(payloadObj);
      let hex = '0x';
      for (let i = 0; i < str.length; i++) {
        hex += str.charCodeAt(i).toString(16);
      }
      return hex.slice(0, 120) + '...';
    } catch {
      return '0x2b005c48b264906f3b006a...';
    }
  };

  const copyHex = () => {
    navigator.clipboard.writeText(getRawHex());
    setCopiedHex(true);
    setTimeout(() => setCopiedHex(false), 2000);
  };

  // Status mapping to integer for stepper
  const getStepIndex = () => {
    switch (txStatus) {
      case 'pending': return -1;
      case 'signing': return 0;
      case 'signed': return 1;
      case 'submitted': return 2;
      case 'in_block': return 3;
      case 'finalized': return 4;
      default: return -1;
    }
  };

  const stepIndex = getStepIndex();

  const steps = [
    { label: 'Signed', desc: 'Authorize' },
    { label: 'Submitted', desc: 'Broadcast' },
    { label: 'In Block', desc: 'Included' },
    { label: 'Finalized', desc: 'Anchored' },
  ];

  return (
    <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-4 my-2 text-zinc-100 shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
        <span className={`text-[10px] border px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${actionBadgeColors[action] || 'bg-zinc-900 text-zinc-400'}`}>
          {action}
        </span>
        <span className="text-[10px] text-zinc-500 font-mono tracking-wider">
          {networkName}
        </span>
      </div>

      {/* Summary */}
      <div className="space-y-1">
        <h4 className="text-sm font-bold text-zinc-200">{renderSummary()}</h4>
        <p className="text-[11px] text-zinc-500 leading-snug">Blueprint: {preview.summary}</p>
      </div>

      {txStatus === 'pending' ? (
        /* Unapproved Draft View */
        <>
          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-2 bg-zinc-900/30 rounded-lg p-3 border border-zinc-900 text-xs">
            <div className="col-span-2 flex items-center justify-between border-b border-zinc-900 pb-1.5 mb-1.5 text-zinc-500 font-bold uppercase text-[9px]">
              <span>Extrinsic Specifications</span>
              <span>ESTIMATED</span>
            </div>

            <div>
              <span className="text-zinc-500 block">Amount</span>
              <span className="font-semibold text-zinc-200">{amount.toFixed(2)} POT</span>
            </div>
            <div>
              <span className="text-zinc-500 block">To Address</span>
              <span className="font-semibold text-zinc-200 truncate block max-w-[120px]" title={intent.recipient}>
                {intent.recipient || 'N/A'}
              </span>
            </div>
            <div className="mt-1">
              <span className="text-zinc-500 block">Gas Fee Limit</span>
              <span className="font-semibold text-zinc-200">0.001 POT</span>
            </div>
            <div className="mt-1">
              <span className="text-zinc-500 block">Total Deducted</span>
              <span className="font-semibold text-emerald-400 font-mono">{(amount + 0.001).toFixed(3)} POT</span>
            </div>
          </div>

          {/* Schedule specific specs */}
          {intent.schedule && (
            <div className="bg-blue-950/20 border border-blue-900/40 rounded-lg p-3 text-xs space-y-1">
              <div className="text-blue-400 font-bold uppercase text-[9px] tracking-wider mb-1 flex items-center gap-1.5">
                <Clock size={11} />
                Recurrence Rule
              </div>
              <div className="grid grid-cols-2 gap-1 text-[11px]">
                <div>
                  <span className="text-zinc-500">Frequency:</span>
                  <span className="text-zinc-300 ml-1 font-semibold capitalize">{intent.schedule}</span>
                </div>
                <div>
                  <span className="text-zinc-500">Total Runs:</span>
                  <span className="text-zinc-300 ml-1">Unlimited</span>
                </div>
                <div className="col-span-2">
                  <span className="text-zinc-500">Estimated Next Run:</span>
                  <span className="text-zinc-300 ml-1 font-semibold">
                    {new Date(Date.now() + 24*3600*1000).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Collapsible raw extrinsic payload */}
          <div className="rounded-lg border border-zinc-900 bg-zinc-950/40">
            <button
              onClick={() => setShowExtrinsic(!showExtrinsic)}
              className="flex w-full items-center justify-between px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/30 transition-all duration-200"
              type="button"
            >
              <span>Raw Extrinsic Hex</span>
              {showExtrinsic ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            {showExtrinsic && (
              <div className="border-t border-zinc-900 p-2.5 bg-zinc-950/90 flex flex-col gap-2">
                <code className="text-[10px] text-zinc-400 font-mono break-all leading-normal bg-zinc-950 select-all p-1.5 border border-zinc-900 rounded block">
                  {getRawHex()}
                </code>
                <button
                  onClick={copyHex}
                  className="self-end text-[9px] uppercase tracking-wider font-bold text-emerald-400 flex items-center gap-1 bg-zinc-900 px-2 py-1 rounded hover:bg-zinc-800 transition-colors"
                  type="button"
                >
                  {copiedHex ? (
                    <>
                      <Check size={10} />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy size={10} />
                      Copy Hex
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Approval Buttons */}
          <div className="flex gap-2.5 pt-1">
            <button
              onClick={onApprove}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] px-3.5 py-2 text-xs font-bold text-zinc-950 transition-all duration-200"
              type="button"
            >
              <Check size={14} />
              Approve & Sign
            </button>
            <button
              onClick={onCancel}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 bg-zinc-900/40 hover:bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-all duration-200"
              type="button"
            >
              Cancel
            </button>
          </div>
        </>
      ) : txStatus === 'cancelled' ? (
        /* Cancelled State */
        <div className="bg-zinc-900/30 border border-zinc-900 rounded-lg p-3 text-center py-6">
          <span className="text-zinc-500 font-semibold text-xs">Transaction drafting cancelled.</span>
        </div>
      ) : txStatus === 'failed' ? (
        /* Failed State */
        <div className="bg-red-950/20 border border-red-900/40 rounded-lg p-3 text-center py-4 space-y-1">
          <span className="text-red-400 font-bold text-xs uppercase tracking-wider">Transaction Failed</span>
          <p className="text-[11px] text-zinc-400 font-mono">{errorReason || 'Insufficient Balance'}</p>
        </div>
      ) : (
        /* Active Transaction Stepper View */
        <div className="space-y-4">
          <div className="flex items-center justify-between border-t border-zinc-900 pt-3">
            <span className="text-[10px] uppercase text-zinc-500 font-bold">Transaction Lifecycle</span>
            <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
              {txStatus === 'finalized' ? 'Extrinsic Finalized' : 'Extrinsic Executing'}
            </span>
          </div>

          {/* Progress Stepper Row */}
          <div className="grid grid-cols-4 gap-2 text-center text-[10px] relative">
            {/* Connecting progress lines */}
            <div className="absolute top-[13px] left-[12.5%] right-[12.5%] h-0.5 bg-zinc-900 -z-10"></div>
            {stepIndex >= 0 && (
              <div
                className="absolute top-[13px] left-[12.5%] h-0.5 bg-emerald-500 -z-10 transition-all duration-700"
                style={{ width: `${(stepIndex / 3) * 75}%` }}
              ></div>
            )}

            {steps.map((step, idx) => {
              const isCompleted = idx < stepIndex;
              const isActive = idx === stepIndex;
              const isFuture = idx > stepIndex;

              return (
                <div key={idx} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`h-7 w-7 rounded-full flex items-center justify-center border transition-all duration-300 ${
                      isCompleted
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-400'
                        : isActive
                          ? 'bg-zinc-950 border-emerald-500 text-emerald-400 shadow-md shadow-emerald-500/20'
                          : 'bg-zinc-950 border-zinc-900 text-zinc-600'
                    }`}
                  >
                    {isCompleted ? (
                      <Check size={11} className="stroke-[2.5]" />
                    ) : isActive ? (
                      <Loader2 size={11} className="animate-spin text-emerald-400" />
                    ) : (
                      <span className="text-[10px] font-mono">{idx + 1}</span>
                    )}
                  </div>
                  <div>
                    <span className={`block font-bold leading-none ${isActive ? 'text-zinc-200' : isCompleted ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      {step.label}
                    </span>
                    <span className="text-[8px] text-zinc-600 block mt-0.5">{step.desc}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
