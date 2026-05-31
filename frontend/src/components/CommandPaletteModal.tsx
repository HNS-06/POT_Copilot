import { useState, useEffect } from 'react';
import { Search, Terminal, CornerDownLeft, X, Coins, Clock, Activity, FileText } from 'lucide-react';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCommand: (command: string) => void;
}

interface CommandItem {
  name: string;
  desc: string;
  category: string;
  template: string;
  icon: React.ReactNode;
}

export default function CommandPaletteModal({
  isOpen,
  onClose,
  onSelectCommand,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');

  // Handle hotkey Cmd+K or Ctrl+K to open
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const commands: CommandItem[] = [
    {
      name: 'Transfer POT',
      desc: 'Send liquid tokens to another wallet address or name',
      category: 'Transactions',
      template: 'send 10 POT to Alice',
      icon: <Coins size={14} className="text-emerald-400" />,
    },
    {
      name: 'Stake Stash',
      desc: 'Lock tokens to secure the Portaldot consensus mechanism',
      category: 'Transactions',
      template: 'stake 50 POT',
      icon: <Activity size={14} className="text-amber-400" />,
    },
    {
      name: 'Schedule Transaction',
      desc: 'Create an automated recurring transaction rule',
      category: 'Schedules',
      template: 'schedule 5 POT transfer every Friday',
      icon: <Clock size={14} className="text-blue-400" />,
    },
    {
      name: 'Query Balance',
      desc: 'Retrieve current token balances on target chain',
      category: 'Queries',
      template: 'show my balance',
      icon: <Search size={14} className="text-zinc-400" />,
    },
    {
      name: 'Show Transaction Logs',
      desc: 'Display completed extrinsic history search',
      category: 'Queries',
      template: 'show recent transactions',
      icon: <FileText size={14} className="text-purple-400" />,
    },
    {
      name: 'Cancel Recurring task',
      desc: 'Deactivate an active automated schedule',
      category: 'Schedules',
      template: 'cancel schedule',
      icon: <Terminal size={14} className="text-red-400" />,
    },
  ];

  const filtered = commands.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.desc.toLowerCase().includes(query.toLowerCase()) ||
      c.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-950/80 p-4 pt-[15vh] backdrop-blur-sm animate-fade-in">
      <div className="glass-panel w-full max-w-lg rounded-xl shadow-2xl overflow-hidden animate-slide-up flex flex-col max-h-[400px]">
        {/* Search Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-zinc-800 bg-zinc-950/30">
          <Search size={16} className="text-zinc-500 shrink-0" />
          <input
            type="text"
            placeholder="Search commands (e.g. transfer, stake, balance)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 outline-none"
            autoFocus
          />
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-300 transition-colors shrink-0"
            type="button"
          >
            <X size={15} />
          </button>
        </div>

        {/* Command list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="text-center text-xs text-zinc-500 py-8">No commands found matching "{query}"</p>
          ) : (
            filtered.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  onSelectCommand(item.template);
                  onClose();
                }}
                className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-zinc-900/60 text-left transition-colors border border-transparent hover:border-zinc-800/80 group text-xs cursor-pointer"
                type="button"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded bg-zinc-950 border border-zinc-850 group-hover:border-zinc-700">
                    {item.icon}
                  </div>
                  <div>
                    <span className="font-bold text-zinc-200 block">{item.name}</span>
                    <span className="text-[10px] text-zinc-500 block mt-0.5 group-hover:text-zinc-400">{item.desc}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-[9px] text-zinc-500 font-mono">Select</span>
                  <CornerDownLeft size={10} className="text-zinc-500" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
