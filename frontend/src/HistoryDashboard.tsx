import { useState } from 'react';
import { ArrowUpRight, Clock, Search, ExternalLink, Copy, Check, FileDown, Inbox } from 'lucide-react';
import type { HistoryEntry } from './types';

export default function HistoryDashboard({ entries }: { entries: HistoryEntry[] }) {
  const [activeTab, setActiveTab] = useState<'all' | 'transfers' | 'schedules' | 'queries'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Helper: Relative Time
  const getRelativeTime = (isoString: string) => {
    const elapsed = Date.now() - new Date(isoString).getTime();
    if (elapsed < 10000) return 'Just now';
    if (elapsed < 60000) return `${Math.floor(elapsed / 1000)}s ago`;
    const mins = Math.floor(elapsed / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return new Date(isoString).toLocaleDateString();
  };

  // Helper: Copy Hash
  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  // Helper: Determine Tx Icon & Category
  const getTxType = (summary: string) => {
    const lower = summary.toLowerCase();
    if (lower.includes('schedule') || lower.includes('recurring')) {
      return {
        icon: <Clock size={14} className="text-blue-400" />,
        category: 'schedules',
      };
    }
    if (lower.includes('query') || lower.includes('balance') || lower.includes('show')) {
      return {
        icon: <Search size={14} className="text-zinc-400" />,
        category: 'queries',
      };
    }
    return {
      icon: <ArrowUpRight size={14} className="text-emerald-400" />,
      category: 'transfers',
    };
  };

  // Filter history
  const filtered = entries.filter((entry) => {
    if (activeTab === 'all') return true;
    const { category } = getTxType(entry.summary);
    return category === activeTab;
  });

  // Export CSV Handler
  const exportCSV = () => {
    if (entries.length === 0) return;
    let csvContent = 'ID,Summary,Status,Transaction Hash,Created At\n';
    entries.forEach((e) => {
      csvContent += `"${e.id}","${e.summary.replace(/"/g, '""')}","${e.status}","${e.tx_hash || ''}","${e.created_at}"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `pot_copilot_submissions_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper: Color Status
  const getStatusStyle = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('finalized') || s.includes('success')) {
      return 'bg-emerald-950/40 border-emerald-900/30 text-emerald-400';
    }
    if (s.includes('block')) {
      return 'bg-blue-950/40 border-blue-900/30 text-blue-400';
    }
    if (s.includes('pending') || s.includes('submitted')) {
      return 'bg-amber-950/40 border-amber-900/30 text-amber-400 animate-pulse';
    }
    return 'bg-red-950/40 border-red-900/30 text-red-400';
  };

  // Helper: Mock Block height based on UUID code
  const getBlockNum = (id: string) => {
    const code = id.charCodeAt(0) + id.charCodeAt(1) + id.charCodeAt(2);
    return 2473900 + (code % 20);
  };

  return (
    <section className="glass-panel glass-panel-glow rounded-xl p-6 transition-all duration-300">
      {/* Header and Export */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-3">
        <h2 className="text-sm font-bold tracking-wide text-zinc-100 flex items-center gap-2">
          <span>Submission History</span>
        </h2>
        {entries.length > 0 && (
          <button
            onClick={exportCSV}
            className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
            type="button"
          >
            <FileDown size={11} />
            Export CSV
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-900 pb-2 mb-2 gap-1 text-[10px] uppercase font-bold tracking-wider text-zinc-500">
        {(['all', 'transfers', 'schedules', 'queries'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-2.5 py-1.5 rounded transition-all ${
              activeTab === tab
                ? 'bg-zinc-900 border border-zinc-850 text-emerald-400 font-extrabold'
                : 'hover:text-zinc-300'
            }`}
            type="button"
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Feed list */}
      <div className="divide-y divide-zinc-900 max-h-[300px] overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          /* Empty state */
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-3.5">
            <Inbox size={32} className="text-zinc-700 animate-pulse" />
            <div className="space-y-1">
              <span className="text-xs font-bold text-zinc-400 block">No submissions found</span>
              <p className="text-[10px] text-zinc-500 max-w-[200px] leading-normal">
                Approved transactions will appear here as live ledger rows.
              </p>
            </div>
          </div>
        ) : (
          filtered.map((entry) => {
            const { icon } = getTxType(entry.summary);
            const blockNumber = getBlockNum(entry.id);
            const shortHash = entry.tx_hash
              ? `${entry.tx_hash.slice(0, 6)}...${entry.tx_hash.slice(-4)}`
              : 'N/A';

            return (
              <article key={entry.id} className="py-3 first:pt-0 last:pb-0 space-y-2.5 animate-slide-up">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="h-6 w-6 rounded bg-zinc-900 border border-zinc-850 flex items-center justify-center shrink-0 mt-0.5">
                      {icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-zinc-200 leading-snug">{entry.summary}</h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className="text-[9px] text-zinc-500 cursor-help"
                          title={new Date(entry.created_at).toUTCString()}
                        >
                          {getRelativeTime(entry.created_at)}
                        </span>
                        <span className="text-[8px] text-zinc-600 font-bold">•</span>
                        <a
                          href={`https://explorer.portaldot.example/block/${blockNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[9px] text-emerald-500/80 hover:text-emerald-400 font-mono"
                        >
                          #{blockNumber}
                        </a>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2 py-0.5 text-[8px] font-extrabold border shrink-0 ${getStatusStyle(
                      entry.status
                    )}`}
                  >
                    {entry.status}
                  </span>
                </div>

                {entry.tx_hash && (
                  <div className="flex items-center justify-between bg-zinc-950/40 rounded-lg px-2.5 py-1.5 border border-zinc-900 text-[10px]">
                    <span className="flex items-center gap-1 font-mono text-zinc-500">
                      <ExternalLink size={10} className="text-zinc-600" />
                      <a
                        href={`https://explorer.portaldot.example/tx/${entry.tx_hash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-emerald-400 transition-colors truncate block max-w-[150px]"
                      >
                        {entry.tx_hash}
                      </a>
                    </span>
                    <button
                      onClick={() => copyToClipboard(entry.tx_hash!, entry.id)}
                      className="p-1 rounded text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900 transition-all"
                      type="button"
                    >
                      {copiedId === entry.id ? (
                        <Check size={10} className="text-emerald-400" />
                      ) : (
                        <Copy size={10} />
                      )}
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
