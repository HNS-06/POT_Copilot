import { FormEvent, useEffect, useRef, useState } from 'react';
import { Bot, Cpu, RefreshCw, Send, Sliders, Sparkles, User, Keyboard } from 'lucide-react';
import type { ChatMessage, TxAction, TxIntent } from './types';
import TxPreviewCard from './components/TxPreviewCard';

// Suggested actions updated as requested
const suggestions = [
  'send 10 POT to Alice',
  'stake 50 POT',
  'schedule 5 POT transfer every Friday',
  'check my balance',
  'cancel all schedules',
  'show recent transactions',
];

// Sub-component for character-by-character streaming text effect
function StreamingText({ text, messageId, isLatest }: { text: string; messageId: string; isLatest: boolean }) {
  const [displayedText, setDisplayedText] = useState('');
  const streamedMapRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    // If it was already streamed, or it is not the latest assistant message, show full text immediately
    if (!isLatest || streamedMapRef.current[messageId]) {
      setDisplayedText(text);
      return;
    }

    let currentIndex = 0;
    setDisplayedText('');
    
    const interval = setInterval(() => {
      setDisplayedText((prev) => text.slice(0, currentIndex + 1));
      currentIndex++;
      if (currentIndex >= text.length) {
        clearInterval(interval);
        streamedMapRef.current[messageId] = true;
      }
    }, 12); // Speed optimized for reading pace (~12ms per char)

    return () => clearInterval(interval);
  }, [text, messageId, isLatest]);

  return <span>{displayedText}</span>;
}

interface ChatInterfaceProps {
  messages: ChatMessage[];
  onSubmit: (prompt: string) => Promise<void>;
  onRebuild: (messageId: string, updatedIntent: TxIntent) => Promise<void>;
  onApproveTx: (messageId: string) => Promise<void>;
  onCancelTx: (messageId: string) => void;
  loading: boolean;
  networkName: string;
}

export default function ChatInterface({
  messages,
  onSubmit,
  onRebuild,
  onApproveTx,
  onCancelTx,
  loading,
  networkName,
}: ChatInterfaceProps) {
  const [prompt, setPrompt] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Intent parameter editor state
  const [editingIntentId, setEditingIntentId] = useState<string | null>(null);
  const [editAction, setEditAction] = useState<TxAction>('transfer');
  const [editToken, setEditToken] = useState('POT');
  const [editAmount, setEditAmount] = useState<string>('');
  const [editRecipient, setEditRecipient] = useState('');
  const [editSchedule, setEditSchedule] = useState('');
  const [updating, setUpdating] = useState(false);

  // Get ID of the last assistant message in history to control streaming scope
  const assistantMessages = messages.filter((m) => m.sender === 'assistant');
  const latestAssistantMsgId = assistantMessages.length > 0 ? assistantMessages[assistantMessages.length - 1].id : '';

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function submitForm() {
    if (!prompt.trim() || loading) return;
    const currentPrompt = prompt;
    setPrompt('');
    await onSubmit(currentPrompt);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter key submits prompt, Shift+Enter inputs a newline
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitForm();
    }
  }

  function startEditing(msgId: string, intent: TxIntent) {
    setEditingIntentId(msgId);
    setEditAction(intent.action);
    setEditToken(intent.token || 'POT');
    setEditAmount(intent.amount?.toString() || '');
    setEditRecipient(intent.recipient || '');
    setEditSchedule(intent.schedule || '');
  }

  async function saveAndRebuild(msgId: string) {
    setUpdating(true);
    try {
      const updated: TxIntent = {
        action: editAction,
        token: editToken,
        amount: editAmount ? parseFloat(editAmount) : undefined,
        recipient: editRecipient || undefined,
        schedule: editSchedule || undefined,
        memo: 'Edited manually',
      };
      await onRebuild(msgId, updated);
      setEditingIntentId(null);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <section className="glass-panel glass-panel-glow rounded-xl flex flex-col h-[550px] overflow-hidden transition-all duration-300">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-900 px-6 py-3.5 bg-zinc-950/20">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Sparkles size={14} className="animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-zinc-100">AI Copilot Chat</h2>
            <p className="text-[9px] text-zinc-500 font-mono uppercase tracking-wider">Cognitive Memory Buffer</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-zinc-900/60 border border-zinc-800/80 px-2.5 py-1 rounded-full text-[10px] font-semibold text-zinc-400">
          <Keyboard size={12} className="text-zinc-500" />
          <span>Enter ➜ Send | Shift+Enter ➜ Newline</span>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.map((msg) => {
          const isLatestAssistant = msg.id === latestAssistantMsgId;
          const hasTxPreview = msg.intent && msg.preview;

          return (
            <article
              key={msg.id}
              className={`flex gap-3 max-w-[85%] ${
                msg.sender === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
              } animate-message-in`}
            >
              {/* Avatar */}
              <div
                className={`flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-full border ${
                  msg.sender === 'user'
                    ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-400'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                }`}
              >
                {msg.sender === 'user' ? <User size={14} /> : <Bot size={14} />}
              </div>

              {/* Message content */}
              <div className="space-y-2.5">
                <div
                  className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'rounded-tr-none bg-emerald-900/20 text-emerald-100 border border-emerald-800/30'
                      : 'rounded-tl-none bg-zinc-900/50 text-zinc-200 border border-zinc-800/50'
                  }`}
                >
                  {msg.sender === 'assistant' ? (
                    <StreamingText text={msg.text} messageId={msg.id} isLatest={isLatestAssistant} />
                  ) : (
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  )}

                  {/* Confidence rating indicator */}
                  {msg.confidence && msg.sender === 'assistant' && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Confidence:</span>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                          msg.confidence === 'high'
                            ? 'bg-emerald-950 text-emerald-400'
                            : msg.confidence === 'medium'
                              ? 'bg-amber-950 text-amber-400'
                              : 'bg-red-950 text-red-400'
                        }`}
                      >
                        {msg.confidence === 'high'
                          ? 'High'
                          : msg.confidence === 'medium'
                            ? 'Medium — verify fields'
                            : 'Low — clarify request'}
                      </span>
                    </div>
                  )}

                  {/* Execution logs */}
                  {msg.statusLogs && msg.statusLogs.length > 0 && (
                    <div className="mt-3.5 space-y-1 bg-zinc-950/80 border border-zinc-900/60 rounded-lg p-3 font-mono text-[10px] text-zinc-500 shadow-inner">
                      <div className="flex items-center gap-1 border-b border-zinc-900 pb-1 mb-1.5">
                        <Cpu size={11} className="text-emerald-400" />
                        <span className="uppercase font-bold tracking-wider text-[8px] text-zinc-400">Parsing logs</span>
                      </div>
                      {msg.statusLogs.map((log, index) => (
                        <div key={index} className="flex items-start gap-1">
                          <span className="text-emerald-500 shrink-0">›</span>
                          <span className={index === msg.statusLogs!.length - 1 && msg.isGenerating ? 'text-zinc-300 animate-pulse' : 'text-zinc-500'}>
                            {log}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Section 2: Inline Rich Transaction Preview Card */}
                {hasTxPreview && (
                  <div className="space-y-2">
                    {/* Collapsible Intent details for manual tweaking */}
                    {editingIntentId === msg.id ? (
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4 space-y-3 max-w-md">
                        <div className="flex items-center justify-between border-b border-zinc-900 pb-2">
                          <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1">
                            <Sliders size={12} className="text-emerald-400" />
                            Adjust intent parameters
                          </span>
                        </div>
                        <div className="space-y-3 text-xs">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Action</label>
                              <select
                                value={editAction}
                                onChange={(e) => setEditAction(e.target.value as TxAction)}
                                className="w-full rounded border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-zinc-200 outline-none focus:border-emerald-500/50"
                              >
                                <option value="transfer">Transfer</option>
                                <option value="stake">Stake</option>
                                <option value="balance_query">Balance Query</option>
                                <option value="cancel_schedule">Cancel Schedule</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Token</label>
                              <input
                                type="text"
                                value={editToken}
                                onChange={(e) => setEditToken(e.target.value)}
                                className="w-full rounded border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-zinc-200 outline-none focus:border-emerald-500/50"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Amount</label>
                              <input
                                type="number"
                                step="any"
                                value={editAmount}
                                onChange={(e) => setEditAmount(e.target.value)}
                                placeholder="0.0"
                                className="w-full rounded border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-zinc-200 outline-none focus:border-emerald-500/50"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Recipient</label>
                              <input
                                type="text"
                                value={editRecipient}
                                onChange={(e) => setEditRecipient(e.target.value)}
                                placeholder="Address / Name"
                                className="w-full rounded border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-zinc-200 outline-none focus:border-emerald-500/50"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Schedule Recurrence</label>
                            <input
                              type="text"
                              value={editSchedule}
                              onChange={(e) => setEditSchedule(e.target.value)}
                              placeholder="e.g. every Friday"
                              className="w-full rounded border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-zinc-200 outline-none focus:border-emerald-500/50"
                            />
                          </div>

                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={() => saveAndRebuild(msg.id)}
                              disabled={updating}
                              className="flex-1 inline-flex items-center justify-center gap-1 rounded bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 font-bold text-zinc-950 disabled:opacity-60 text-xs"
                              type="button"
                            >
                              <RefreshCw size={11} className={updating ? 'animate-spin' : ''} />
                              Update Payload
                            </button>
                            <button
                              onClick={() => setEditingIntentId(null)}
                              className="rounded border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-zinc-300 font-medium text-xs"
                              type="button"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Rich Preview Card Component */
                      <TxPreviewCard
                        intent={msg.intent!}
                        preview={msg.preview!}
                        txStatus={msg.txStatus || 'pending'}
                        errorReason={msg.errorReason}
                        networkName={networkName}
                        onApprove={() => onApproveTx(msg.id)}
                        onCancel={() => onCancelTx(msg.id)}
                      />
                    )}

                    {/* Show Adjust trigger when not editing and tx is still pending */}
                    {(!msg.txStatus || msg.txStatus === 'pending') && editingIntentId !== msg.id && (
                      <button
                        onClick={() => startEditing(msg.id, msg.intent!)}
                        className="text-[10px] text-zinc-500 hover:text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5 ml-2 cursor-pointer transition-colors"
                        type="button"
                      >
                        <Sliders size={10} />
                        Adjust intention fields
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
        {loading && (
          <div className="flex gap-3 max-w-[85%]">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-500">
              <Bot size={14} />
            </div>
            <div className="rounded-2xl rounded-tl-none bg-zinc-900/30 border border-zinc-800/40 px-4 py-2.5 text-sm text-zinc-500">
              {/* Section 1.1: Typing indicator (animated 3-dot pulse) */}
              <div className="flex items-center gap-1 py-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Suggested Quick Queries - horizontal scrolling on mobile */}
      <div className="px-6 py-2.5 border-t border-zinc-900/60 bg-zinc-950/15 overflow-hidden">
        <p className="text-[9px] uppercase text-zinc-500 font-bold tracking-wider mb-1.5">Quick Actions</p>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none flex-nowrap whitespace-nowrap">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              className="inline-block rounded-full border border-zinc-800 hover:border-emerald-500/25 bg-zinc-900/30 hover:bg-emerald-950/10 px-3.5 py-1 text-xs text-zinc-400 hover:text-emerald-400 transition-all duration-200"
              type="button"
              onClick={() => setPrompt(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {/* Input area */}
      <div className="p-4 border-t border-zinc-900 bg-zinc-950/40 relative">
        <form
          className="relative flex flex-col rounded-xl border border-zinc-900 hover:border-zinc-800 bg-zinc-950/80 p-1.5 transition-all duration-200"
          onSubmit={(e) => {
            e.preventDefault();
            submitForm();
          }}
        >
          <textarea
            ref={inputRef}
            className="w-full resize-none bg-transparent pl-3 pr-14 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none min-h-[44px] max-h-[120px]"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a blockchain action (e.g. send 10 POT to Alice)"
            disabled={loading}
            rows={1}
          />
          <div className="flex items-center justify-between mt-1 px-2.5 pb-1">
            <span className="text-[10px] text-zinc-600 font-semibold uppercase tracking-wider">PORTALDOT ASSISTANT</span>
            {/* Section 1.10: Character count indicator */}
            <span className="text-[9px] text-zinc-600 font-mono">
              {prompt.length} / 280 chars
            </span>
          </div>
          <button
            className="absolute right-3.5 top-3.5 p-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-900 disabled:opacity-40 text-zinc-950 disabled:text-zinc-600 transition-all duration-200"
            type="submit"
            disabled={loading || !prompt.trim()}
            aria-label="Send prompt"
          >
            <Send size={13} />
          </button>
        </form>
      </div>
    </section>
  );
}
