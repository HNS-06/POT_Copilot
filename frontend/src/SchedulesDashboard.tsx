import { useState } from 'react';
import { Calendar, Trash2, Pause, Play, AlertTriangle, Clock, RefreshCw } from 'lucide-react';
import type { TxPreview } from './types';

interface SchedulesDashboardProps {
  schedules: TxPreview[];
  pausedSchedules: Set<string>;
  onTogglePause: (id: string) => void;
  onCancel: (id: string) => Promise<void>;
}

export default function SchedulesDashboard({
  schedules,
  pausedSchedules,
  onTogglePause,
  onCancel,
}: SchedulesDashboardProps) {
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // Dynamic details generators based on schedule UUID to simulate real data
  const getScheduleStats = (id: string, summary: string) => {
    const code = id.charCodeAt(0) + id.charCodeAt(1);
    const amountMatch = summary.match(/\b\d+(\.\d+)?\b/);
    const amount = amountMatch ? parseFloat(amountMatch[0]) : 5;
    
    const days = (code % 5) + 1;
    const hours = code % 24;
    const runs = (code % 8) + 2;
    const totalRuns = code % 2 === 0 ? 10 : null; // alternate between limited and unlimited

    return {
      countdown: `Next run in ${days}d ${hours}h`,
      runs,
      totalSent: runs * amount,
      totalRuns,
      amount
    };
  };

  async function handleConfirmCancel(id: string) {
    setCancellingId(id);
    try {
      await onCancel(id);
      setConfirmCancelId(null);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section className="glass-panel glass-panel-glow rounded-xl p-6 transition-all duration-300">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-4">
        <h2 className="text-sm font-bold tracking-wide text-zinc-100 flex items-center gap-2">
          <Calendar className="text-emerald-400" size={16} />
          Active Automated Schedules
        </h2>
        <span className="text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-400 font-bold px-2 py-0.5 rounded-full font-mono">
          {schedules.length} RUNNING
        </span>
      </div>

      <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
        {schedules.length === 0 ? (
          <p className="text-xs text-zinc-500 py-8 text-center leading-normal">No active recurring tasks scheduled.</p>
        ) : (
          schedules.map((schedule) => {
            const isPaused = pausedSchedules.has(schedule.id);
            const stats = getScheduleStats(schedule.id, schedule.summary);
            const isConfirming = confirmCancelId === schedule.id;

            return (
              <article
                key={schedule.id}
                className={`p-4 rounded-xl border transition-all duration-300 space-y-3 relative overflow-hidden ${
                  isPaused
                    ? 'bg-zinc-950/20 border-zinc-900/80 opacity-70'
                    : 'bg-zinc-950/50 border-zinc-900 hover:border-zinc-850'
                }`}
              >
                {/* Visual Scanner effect if canceling */}
                {cancellingId === schedule.id && (
                  <div className="absolute inset-0 bg-zinc-950/80 z-10 flex items-center justify-center">
                    <Loader size={16} className="text-red-400 animate-spin" />
                  </div>
                )}

                {/* Inline Confirmation overlay */}
                {isConfirming && (
                  <div className="absolute inset-0 bg-zinc-950/95 z-20 p-3 flex flex-col justify-center items-center text-center space-y-2.5 animate-fade-in">
                    <AlertTriangle size={16} className="text-red-400 animate-bounce" />
                    <span className="text-[10px] font-bold text-zinc-200 uppercase tracking-wider">Cancel Schedule?</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleConfirmCancel(schedule.id)}
                        className="bg-red-500 hover:bg-red-600 text-zinc-950 text-[10px] font-bold px-3 py-1.5 rounded-lg transition-colors"
                        type="button"
                      >
                        Yes, Cancel
                      </button>
                      <button
                        onClick={() => setConfirmCancelId(null)}
                        className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-[10px] font-bold px-3 py-1.5 rounded-lg hover:border-zinc-700 transition-colors"
                        type="button"
                      >
                        No
                      </button>
                    </div>
                  </div>
                )}

                {/* Card Title & Badges */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-zinc-200 leading-snug">{schedule.summary}</h3>
                    <p className="text-[10px] text-zinc-500 font-mono mt-0.5">ID: {schedule.id.slice(0, 8)}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border shrink-0 ${
                      isPaused
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-500'
                        : 'bg-emerald-950/40 border-emerald-900/30 text-emerald-400'
                    }`}
                  >
                    {isPaused ? 'PAUSED' : 'ACTIVE'}
                  </span>
                </div>

                {/* Frequency & Total sent info */}
                <div className="grid grid-cols-2 gap-2 text-[10px] text-zinc-400 pt-1 border-t border-zinc-900/50">
                  <div className="flex items-center gap-1.5 font-semibold text-zinc-300">
                    <Clock size={11} className="text-zinc-500" />
                    <span>{stats.countdown}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-zinc-500">Sent: </span>
                    <span className="font-semibold font-mono text-zinc-300">{stats.totalSent.toFixed(2)} POT</span>
                    <span className="text-zinc-500 text-[9px] ml-1">({stats.runs} runs)</span>
                  </div>
                </div>

                {/* Runs progress bar (if limited runs) */}
                {stats.totalRuns && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-zinc-500 font-semibold uppercase">
                      <span>Limited Run Lifecycle</span>
                      <span>{stats.runs} / {stats.totalRuns} executions</span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden border border-zinc-900/50">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${(stats.runs / stats.totalRuns) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => onTogglePause(schedule.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-900 hover:border-zinc-800 bg-zinc-950/30 text-[10px] font-bold text-zinc-400 hover:text-zinc-200 py-1.5 transition-colors"
                    type="button"
                  >
                    {isPaused ? (
                      <>
                        <Play size={10} className="text-emerald-400" />
                        Resume
                      </>
                    ) : (
                      <>
                        <Pause size={10} className="text-amber-400" />
                        Pause
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setConfirmCancelId(schedule.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-900 hover:border-red-950/30 hover:text-red-400 hover:border-red-900/30 bg-zinc-950/30 p-1.5 text-zinc-500 transition-colors"
                    title="Deactivate recurring task"
                    type="button"
                    aria-label="Deactivate schedule"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}

function Loader(props: any) {
  return <RefreshCw {...props} />;
}
