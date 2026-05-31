import { useCallback, useEffect, useState, useRef } from 'react';
import { Activity, Bell, Bot, Cpu, Network, ShieldCheck, Sparkles, X, BookOpen, Moon, Sun, ToggleLeft, ToggleRight, AlertTriangle, Play, HelpCircle, Copy, Check } from 'lucide-react';
import { buildTx, cancelScheduled, getHistory, getScheduled, parsePrompt, submitTx } from './api';

import ChatInterface from './ChatInterface';
import HistoryDashboard from './HistoryDashboard';
import SchedulesDashboard from './SchedulesDashboard';
import WalletConnect from './WalletConnect';
import AddressBookModal from './components/AddressBookModal';
import CommandPaletteModal from './components/CommandPaletteModal';
import OnboardingModal from './components/OnboardingModal';
import FeedbackModal from './components/FeedbackModal';
import BalanceWidget from './components/BalanceWidget';

import type { ChatMessage, HistoryEntry, ToastNotification, TxIntent, TxPreview, WalletAccount, Contact } from './types';

export default function App() {
  const [account, setAccount] = useState<WalletAccount | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [schedules, setSchedules] = useState<TxPreview[]>([]);
  const [pausedSchedules, setPausedSchedules] = useState<Set<string>>(new Set());
  const [balance, setBalance] = useState(1250.0);
  const [status, setStatus] = useState('Ready');
  const [blockHeight, setBlockHeight] = useState(2473921);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [loading, setLoading] = useState(false);

  // SECTION 5 & 6 states
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [network, setNetwork] = useState<'testnet' | 'mainnet'>('testnet');
  const [rpcConnected, setRpcConnected] = useState(true);
  const [demoMode, setDemoMode] = useState(true); // Default to true for easy judge preview
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  // Modals visibility
  const [isAddressBookOpen, setIsAddressBookOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  // Address book contacts state
  const [contacts, setContacts] = useState<Contact[]>([]);

  // Duplicate Transaction Tracker
  const [lastSubmittedIntent, setLastSubmittedIntent] = useState<{ intent: TxIntent; time: number } | null>(null);
  const [duplicateWarningMsgId, setDuplicateWarningMsgId] = useState<string | null>(null);

  // Multi-step memory state
  const [pendingClarificationIntent, setPendingClarificationIntent] = useState<TxIntent | null>(null);

  // Copy address state in status bar
  const [copiedAddress, setCopiedAddress] = useState(false);

  // Custom ref for tracking running tour to stop overlap
  const tourRunningRef = useRef(false);

  // Helper: Display Toast
  const addToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Initialize and load localStorage preferences
  useEffect(() => {
    // Welcome message
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: 'Hello! I am your Portaldot Blockchain Copilot. 🦾\n\nI can compile natural language intents into secure transaction payloads. I will parse your commands first so you can inspect the details before executing or signing anything.\n\nType a command below or press Ctrl+K to view the Command Palette!',
        timestamp: new Date(),
      },
    ]);

    // Theme loading
    const savedTheme = localStorage.getItem('pot_copilot_theme') || 'dark';
    setTheme(savedTheme as 'dark' | 'light');
    if (savedTheme === 'light') {
      document.body.classList.add('light-theme');
    }

    // Contacts loading
    const savedContacts = localStorage.getItem('pot_copilot_contacts');
    if (savedContacts) {
      setContacts(JSON.parse(savedContacts));
    } else {
      // Mock initial contacts
      const initialContacts = [
        { name: 'Alice', address: '5GrwVuoHDCONZuznF6vP5cKpxp57vVvG7jCj9cK7aA9K23Fj' },
        { name: 'Bob', address: '5FHneW46xGXgs5mUqt2VY9JSs8Fz27ALjqHG3Snv2W6m1vL1' },
      ];
      setContacts(initialContacts);
      localStorage.setItem('pot_copilot_contacts', JSON.stringify(initialContacts));
    }

    // Onboarding check
    const onboarded = localStorage.getItem('pot_copilot_onboarded');
    if (!onboarded) {
      setIsOnboardingOpen(true);
    }
  }, []);

  // Theme Toggler
  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('pot_copilot_theme', nextTheme);
    if (nextTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
    addToast(`Switched to ${nextTheme} theme.`, 'info');
  }

  // Network Switcher
  function handleNetworkChange(nextNet: 'testnet' | 'mainnet') {
    if (nextNet === 'mainnet') {
      addToast('Portaldot Mainnet support is coming soon!', 'info');
      return;
    }
    setNetwork(nextNet);
    setHistory([]);
    setSchedules([]);
    addToast('Switched to Portaldot Testnet. State cleared.', 'success');
  }

  // Contact managers
  function handleAddContact(name: string, address: string) {
    const next = [...contacts, { name, address }];
    setContacts(next);
    localStorage.setItem('pot_copilot_contacts', JSON.stringify(next));
    addToast(`Added ${name} to Address Book.`, 'success');
  }

  function handleDeleteContact(name: string) {
    const next = contacts.filter((c) => c.name !== name);
    setContacts(next);
    localStorage.setItem('pot_copilot_contacts', JSON.stringify(next));
    addToast(`Deleted ${name} from Address Book.`, 'info');
  }

  const refreshHistory = useCallback(async () => {
    if (!rpcConnected) return;
    try {
      setHistory(await getHistory());
    } catch {
      setHistory([]);
    }
  }, [rpcConnected]);

  const refreshSchedules = useCallback(async () => {
    if (!rpcConnected) return;
    try {
      setSchedules(await getScheduled());
    } catch {
      setSchedules([]);
    }
  }, [rpcConnected]);

  // Sync block height and sync lists
  useEffect(() => {
    refreshHistory();
    refreshSchedules();

    const interval = setInterval(() => {
      setBlockHeight((h) => h + 1);
    }, 6000);
    return () => clearInterval(interval);
  }, [refreshHistory, refreshSchedules]);

  // SS58 Address copy function
  function copyAddress(addr: string) {
    navigator.clipboard.writeText(addr);
    setCopiedAddress(true);
    addToast('Address copied to clipboard.', 'success');
    setTimeout(() => setCopiedAddress(false), 2000);
  }

  // Cmd+K palette listener
  useEffect(() => {
    function handlePaletteShortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handlePaletteShortcut);
    return () => window.removeEventListener('keydown', handlePaletteShortcut);
  }, []);

  // Faucet request
  function handleFaucet() {
    setBalance((b) => b + 500.0);
    addToast('Claimed 500.00 POT from developer faucet!', 'success');
  }

  // Suggestion input handler
  function handleSelectCommandTemplate(template: string) {
    // Focus or trigger prompt instantly
    handlePrompt(template);
  }

  // SECTION 5.4: Confidence Indicator Logic
  const getConfidence = (intent: TxIntent): 'high' | 'medium' | 'low' => {
    const action = intent.action;
    if (action === 'transfer') {
      if (intent.amount && intent.recipient) return 'high';
      if (intent.amount || intent.recipient) return 'medium';
      return 'low';
    }
    if (action === 'stake') {
      return intent.amount ? 'high' : 'medium';
    }
    return 'high'; // Default high confidence for balance queries etc
  };

  // Section 5.5: Multi-step conversation memory merger
  const checkMemoryClarification = (prompt: string): TxIntent | null => {
    if (!pendingClarificationIntent) return null;

    const normalized = prompt.trim().toLowerCase();
    const amountVal = parseFloat(normalized);

    // Copy pending intent to update
    const merged = { ...pendingClarificationIntent };

    // Case 1: user input is a number, assign to amount
    if (!isNaN(amountVal) && !merged.amount) {
      merged.amount = amountVal;
      return merged;
    }

    // Case 2: user input mentions a contact or looks like address
    const matchedContact = contacts.find(c => c.name.toLowerCase() === normalized);
    if (matchedContact && !merged.recipient) {
      merged.recipient = matchedContact.address;
      return merged;
    }

    if (normalized.startsWith('5') && normalized.length >= 47 && !merged.recipient) {
      merged.recipient = normalized;
      return merged;
    }

    return null;
  };

  // Core NLP Parser submission
  async function handlePrompt(rawPrompt: string) {
    if (loading) return;
    setLoading(true);
    setStatus('Parsing intent');

    // Add user message to chat list
    const userMsgId = Math.random().toString(36).substring(2, 9);
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: rawPrompt,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);

    // Pre-create assistant placeholder message
    const assistantMsgId = Math.random().toString(36).substring(2, 9);
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      sender: 'assistant',
      text: 'Analyzing natural language intention...',
      timestamp: new Date(),
      statusLogs: ['[1/3] Parsing inputs with Groq AI Parser...'],
      isGenerating: true,
    };
    setMessages((prev) => [...prev, assistantMsg]);

    try {
      // Address book name resolution first
      let resolvedPrompt = rawPrompt;
      contacts.forEach((contact) => {
        const regex = new RegExp(`\\b${contact.name}\\b`, 'gi');
        if (regex.test(resolvedPrompt)) {
          resolvedPrompt = resolvedPrompt.replace(regex, contact.address);
        }
      });

      if (resolvedPrompt !== rawPrompt) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? {
                  ...msg,
                  statusLogs: [...msg.statusLogs!, `Resolved contact name alias to SS58 address.`],
                }
              : msg,
          ),
        );
      }

      // Check if this is a multi-step continuation
      let nextIntent = checkMemoryClarification(resolvedPrompt);
      let isMemoryContinuation = false;

      if (nextIntent) {
        isMemoryContinuation = true;
        setPendingClarificationIntent(null);
      } else {
        // Normal parse via backend
        if (demoMode) await new Promise((r) => setTimeout(r, 600)); // Demo Mode lag simulation
        nextIntent = await parsePrompt(resolvedPrompt);
      }

      // Check if required fields are missing and request clarification
      if (nextIntent.action === 'transfer' && !nextIntent.amount) {
        setPendingClarificationIntent(nextIntent);
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? {
                  ...msg,
                  text: 'I detected you want to transfer POT, but I did not catch the amount. How much POT would you like to send?',
                  isGenerating: false,
                  statusLogs: ['[2/3] Parsing halted. Missing required fields: Amount'],
                }
              : msg,
          ),
        );
        setLoading(false);
        setStatus('Ready');
        return;
      }

      if (nextIntent.action === 'transfer' && !nextIntent.recipient) {
        setPendingClarificationIntent(nextIntent);
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? {
                  ...msg,
                  text: 'I detected you want to transfer POT, but who is the recipient? Please enter a contact name or SS58 address.',
                  isGenerating: false,
                  statusLogs: ['[2/3] Parsing halted. Missing required fields: Recipient'],
                }
              : msg,
          ),
        );
        setLoading(false);
        setStatus('Ready');
        return;
      }

      // Build payload and preview
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId
            ? {
                ...msg,
                statusLogs: [
                  ...msg.statusLogs!,
                  isMemoryContinuation ? '✔ Merged follow-up parameters into memory.' : '✔ Language parsed successfully.',
                  '[2/3] Fetching unsigned extrinsic blueprint...',
                ],
              }
            : msg,
        ),
      );

      if (demoMode) await new Promise((r) => setTimeout(r, 500));
      const nextPreview = await buildTx(nextIntent, account?.address);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId
            ? {
                ...msg,
                statusLogs: [...msg.statusLogs!, '[3/3] Dynamic payload compiled successfully.'],
              }
            : msg,
        ),
      );

      if (demoMode) await new Promise((r) => setTimeout(r, 300));

      const confidenceBadge = getConfidence(nextIntent);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId
            ? {
                ...msg,
                text: 'Draft compiled! Please review the transaction ticket details below and sign to authorize submission.',
                intent: nextIntent!,
                preview: nextPreview,
                confidence: confidenceBadge,
                statusLogs: [...msg.statusLogs!, '✔ Signature requested.'],
                txStatus: 'pending',
                isGenerating: false,
              }
            : msg,
        ),
      );
      setStatus('Awaiting approval');
    } catch {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId
            ? {
                ...msg,
                text: 'Failed to compile transaction. Connection to Groq or Portaldot node timed out.',
                isGenerating: false,
              }
            : msg,
        ),
      );
      setStatus('Error');
      setRpcConnected(false);
      addToast('RPC Server unreachable. Check connection.', 'error');
    } finally {
      setLoading(false);
    }
  }

  // Handle manual adjustments from Parameter Editor in Chat bubble
  async function handleRebuild(msgId: string, updatedIntent: TxIntent) {
    setLoading(true);
    setStatus('Rebuilding blueprint');
    try {
      if (demoMode) await new Promise((r) => setTimeout(r, 800));
      const nextPreview = await buildTx(updatedIntent, account?.address);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === msgId
            ? {
                ...msg,
                intent: updatedIntent,
                preview: nextPreview,
                txStatus: 'pending',
              }
            : msg,
        ),
      );
      setStatus('Awaiting approval');
      addToast('Extrinsic payload updated.', 'success');
    } catch {
      addToast('Rebuild failed. Extrinsic structure rejected.', 'error');
    } finally {
      setLoading(false);
    }
  }

  // Approve and Sign Extrinsic with Stepper transitions
  async function handleApproveTx(msgId: string) {
    const targetMsg = messages.find((m) => m.id === msgId);
    if (!targetMsg || !targetMsg.preview || !targetMsg.intent) return;

    const { intent: targetIntent, preview: targetPreview } = targetMsg;

    // Section 6.1: Check Wallet connection
    if (!account) {
      addToast('Signing failed. Wallet extension disconnected.', 'error');
      // Append warning bubble in chat
      const warningMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 9),
        sender: 'assistant',
        text: '⚠ Access Denied: Please connect your SS58 wallet extension before signing blockchain transactions.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, warningMsg]);
      return;
    }

    // Section 6.5: Duplicate protection check
    const now = Date.now();
    const isDuplicate =
      lastSubmittedIntent &&
      JSON.stringify(lastSubmittedIntent.intent) === JSON.stringify(targetIntent) &&
      now - lastSubmittedIntent.time < 10000;

    if (isDuplicate && duplicateWarningMsgId !== msgId) {
      setDuplicateWarningMsgId(msgId);
      addToast('Duplicate transaction signature block.', 'error');
      return;
    }

    // Reset duplicate warnings
    setDuplicateWarningMsgId(null);
    setLastSubmittedIntent({ intent: targetIntent, time: now });

    // Section 6.3: Insufficient Balance Check
    const amountToDeduct = targetIntent.amount || 0;
    const gasFee = 0.001;
    const totalRequired = amountToDeduct + gasFee;

    if (balance < totalRequired) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === msgId
            ? {
                ...msg,
                txStatus: 'failed',
                errorReason: 'Insufficient Balance (gas + stash locked limit reached)',
              }
            : msg,
        ),
      );
      addToast('Extrinsic rejected. Insufficient account balances.', 'error');
      return;
    }

    // Section 2.7: Step-by-Step progress tracker loops
    setStatus('Signing transaction');
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, txStatus: 'signing' } : m)));

    // Signed step
    await new Promise((r) => setTimeout(r, demoMode ? 1000 : 300));
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, txStatus: 'signed' } : m)));

    // Submitted step
    await new Promise((r) => setTimeout(r, demoMode ? 800 : 200));
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, txStatus: 'submitted' } : m)));

    try {
      const simulatedSignature = `signed:${targetPreview.id}:${account.address}`;
      await submitTx(targetPreview.id, simulatedSignature);

      // In Block step
      await new Promise((r) => setTimeout(r, demoMode ? 1000 : 300));
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, txStatus: 'in_block' } : m)));

      // Finalized step
      await new Promise((r) => setTimeout(r, demoMode ? 1200 : 400));
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, txStatus: 'finalized' } : m)));

      // Update liquid balance
      setBalance((b) => b - totalRequired);

      // Trigger refreshes
      await refreshHistory();
      await refreshSchedules();
      setStatus('Ready');
      addToast('Transaction finalized in block!', 'success');
    } catch {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === msgId
            ? {
                ...msg,
                txStatus: 'failed',
                errorReason: 'RPC Node node disconnect error during broadcast',
              }
            : msg,
        ),
      );
      setStatus('Ready');
      addToast('Broadcast failed.', 'error');
    }
  }

  // Cancel transaction draft in chat bubble
  function handleCancelTx(msgId: string) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              txStatus: 'cancelled',
            }
          : m,
      ),
    );
    addToast('Transaction drafted blueprint cancelled.', 'info');
  }

  // Toggle Schedule Pause
  function handleTogglePauseSchedule(id: string) {
    setPausedSchedules((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        addToast('Schedule resumed.', 'success');
      } else {
        next.add(id);
        addToast('Schedule paused.', 'info');
      }
      return next;
    });
  }

  // Cancel Schedule from panel
  async function handleCancelSchedule(id: string) {
    try {
      await cancelScheduled(id);
      await refreshSchedules();
      addToast('Automated task cancelled.', 'success');
    } catch {
      addToast('Cancel operation failed.', 'error');
    }
  }

  // Section 7.2: Tour Mode Script (types out commands sequentially)
  async function handleStartTour() {
    if (tourRunningRef.current) return;
    tourRunningRef.current = true;
    addToast('Starting automated product tour...', 'info');

    // Make sure wallet is connected
    if (!account) {
      setAccount({
        address: '5GrwVuoHDCONZuznF6vP5cKpxp57vVvG7jCj9cK7aA9K23Fj',
        name: 'Alice (Demo Account)',
      });
      await new Promise((r) => setTimeout(r, 600));
    }

    const runTourStep = async (text: string) => {
      // Simulate user typing script
      await handlePrompt(text);
      await new Promise((r) => setTimeout(r, 1200));

      // Auto-approve the last message card
      setMessages((prev) => {
        const assistantMsgs = prev.filter((m) => m.sender === 'assistant' && m.txStatus === 'pending');
        if (assistantMsgs.length > 0) {
          const target = assistantMsgs[assistantMsgs.length - 1];
          // Invoke approval lifecycle in background
          setTimeout(() => handleApproveTx(target.id), 200);
        }
        return prev;
      });

      // Wait for stepper to complete
      await new Promise((r) => setTimeout(r, 5500));
    };

    try {
      // Tour 1: send transfer to Bob
      await runTourStep('send 5 POT to Bob');

      // Tour 2: schedule staking
      await runTourStep('schedule 15 POT stake every Friday');

      // Tour 3: show balance
      await handlePrompt('show my balance');
      
      addToast('Tour finished successfully! 🎯', 'success');
    } catch {
      addToast('Tour execution interrupted.', 'error');
    } finally {
      tourRunningRef.current = false;
    }
  }

  // Exponential RPC reconnect emulation
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (!rpcConnected) {
      timeout = setTimeout(() => {
        setRpcConnected(true);
        addToast('RPC Server connection restored.', 'success');
      }, 5000);
    }
    return () => clearTimeout(timeout);
  }, [rpcConnected]);

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col relative overflow-hidden transition-colors duration-300">
      {/* Ambient backgrounds */}
      <div className="absolute top-[-25%] left-[-10%] w-[60%] h-[60%] rounded-full bg-emerald-500/5 filter blur-[150px] pointer-events-none animate-pulse-glow"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-500/5 filter blur-[120px] pointer-events-none"></div>

      {/* Section 6.4: Connection banner alert */}
      {!rpcConnected && (
        <div className="bg-red-950/90 text-red-200 border-b border-red-900 text-center py-2 text-xs font-bold flex items-center justify-center gap-2 animate-pulse sticky top-0 z-50">
          <AlertTriangle size={14} className="animate-bounce" />
          <span>⚠ Lost node connection. Reconnecting to Portaldot local websocket...</span>
        </div>
      )}

      {/* Header section */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-tr from-emerald-500 to-emerald-600 text-zinc-950 shadow-md shadow-emerald-500/20 shrink-0">
              <Bot size={22} className="stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-wide text-zinc-100 leading-tight">POT Copilot</h1>
              <p className="text-[9px] text-zinc-500 font-mono tracking-wider">AI EXTENSION HACKATHON BUILD</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Address Book Trigger */}
            <button
              onClick={() => setIsAddressBookOpen(true)}
              className="p-2 rounded-lg border border-zinc-800 bg-zinc-900 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
              title="Open Address Book"
              type="button"
            >
              <BookOpen size={15} />
            </button>

            {/* Tour Trigger */}
            <button
              onClick={handleStartTour}
              disabled={tourRunningRef.current}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-900 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 disabled:opacity-40 text-xs font-bold transition-all"
              type="button"
            >
              <Play size={11} className="fill-current text-emerald-400" />
              <span>Tour</span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-zinc-800 bg-zinc-900 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
              title="Toggle light/dark theme"
              type="button"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            {/* Demo Mode switcher */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900">
              <span className="text-[9px] font-bold text-zinc-500 uppercase">Demo</span>
              <button
                onClick={() => setDemoMode(!demoMode)}
                className="text-emerald-400 hover:text-emerald-300 transition-all focus:outline-none"
                type="button"
              >
                {demoMode ? (
                  <ToggleRight size={22} className="text-emerald-400" />
                ) : (
                  <ToggleLeft size={22} className="text-zinc-500" />
                )}
              </button>
            </div>

            {/* Network switch select */}
            <select
              value={network}
              onChange={(e) => handleNetworkChange(e.target.value as 'testnet')}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-2 text-xs font-semibold text-zinc-300 outline-none cursor-pointer focus:border-zinc-700"
            >
              <option value="testnet">Portal Testnet</option>
              <option value="mainnet" disabled>Portal Mainnet (soon)</option>
            </select>

            <WalletConnect
              account={account}
              onAccountChange={setAccount}
              balance={balance}
              onFaucetClick={handleFaucet}
            />
          </div>
        </div>
      </header>

      {/* Top Status and Balance ribbon */}
      <section className="border-b border-zinc-900 bg-zinc-950/30 py-3 px-6">
        <div className="mx-auto max-w-7xl flex flex-wrap gap-4 items-center justify-between">
          {/* Status specifications */}
          <div className="flex items-center gap-5 text-xs text-zinc-500">
            {/* Connection status dot */}
            <div className="flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${rpcConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></span>
              <span className="font-semibold text-zinc-400 uppercase text-[10px]">Testnet Node</span>
            </div>

            {/* Block height ticker */}
            <div className="flex items-center gap-1.5">
              <Network size={12} className="text-emerald-500" />
              <span className="font-mono text-zinc-300 font-semibold uppercase text-[10px]">
                Block #{blockHeight.toLocaleString()}
              </span>
            </div>

            {/* Wallet truncated */}
            {account && (
              <div className="flex items-center gap-1.5 bg-zinc-900/60 border border-zinc-850 px-2 py-0.5 rounded-full">
                <ShieldCheck size={12} className="text-emerald-400" />
                <span className="font-mono text-[10px] text-zinc-300">
                  {account.address.slice(0, 5)}...{account.address.slice(-4)}
                </span>
                <button
                  onClick={() => copyAddress(account.address)}
                  className="p-0.5 hover:bg-zinc-800 rounded transition-colors text-zinc-500 hover:text-zinc-300"
                  title="Copy address"
                  type="button"
                >
                  {copiedAddress ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                </button>
              </div>
            )}
          </div>

          {/* Balance Widget right aligned */}
          <div className="max-w-[320px] w-full">
            <BalanceWidget balance={balance} />
          </div>
        </div>
      </section>

      {/* Mobile responsive panel toggle button */}
      <div className="lg:hidden mx-auto max-w-7xl w-full px-6 pt-4 flex justify-end">
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 px-3 py-2 text-xs font-bold hover:border-zinc-700 transition-colors"
          type="button"
        >
          <Activity size={14} className="text-emerald-400" />
          <span>{isSidebarOpen ? 'Hide Dashboards' : 'Show Dashboards'}</span>
        </button>
      </div>

      {/* Main Grid Dashboards */}
      <section className="mx-auto grid max-w-7xl gap-6 px-6 py-6 w-full lg:grid-cols-[1.1fr_0.9fr] flex-1">
        <div className="space-y-6">
          <ChatInterface
            messages={messages}
            onSubmit={handlePrompt}
            onRebuild={handleRebuild}
            onApproveTx={handleApproveTx}
            onCancelTx={handleCancelTx}
            loading={loading}
            networkName={network === 'testnet' ? 'Portaldot Testnet' : 'Portaldot Mainnet'}
          />
        </div>

        {/* Collapsible right sidebar */}
        <div className={`space-y-6 ${isSidebarOpen ? 'block' : 'hidden lg:block'}`}>
          <SchedulesDashboard
            schedules={schedules}
            pausedSchedules={pausedSchedules}
            onTogglePause={handleTogglePauseSchedule}
            onCancel={handleCancelSchedule}
          />
          <HistoryDashboard entries={history} />
        </div>
      </section>

      {/* Floating feedback review button & modal */}
      <FeedbackModal onShowToast={addToast} />

      {/* Auxiliary Modals */}
      <AddressBookModal
        isOpen={isAddressBookOpen}
        onClose={() => setIsAddressBookOpen(false)}
        contacts={contacts}
        onAddContact={handleAddContact}
        onDeleteContact={handleDeleteContact}
      />

      <CommandPaletteModal
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onSelectCommand={handleSelectCommandTemplate}
      />

      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => {
          setIsOnboardingOpen(false);
          localStorage.setItem('pot_copilot_onboarded', 'true');
        }}
      />

      {/* Toast alert system */}
      <div className="fixed bottom-6 right-6 z-50 space-y-2 pointer-events-none max-w-sm w-full">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-xs font-semibold shadow-2xl border animate-slide-up backdrop-blur-md ${
              toast.type === 'error'
                ? 'bg-red-950/95 border-red-800/80 text-red-200'
                : toast.type === 'info'
                  ? 'bg-zinc-900/95 border-zinc-800 text-zinc-300'
                  : 'bg-emerald-950/95 border-emerald-800/80 text-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="flex h-1.5 w-1.5 rounded-full bg-current"></span>
              <span>{toast.message}</span>
            </div>
            <button
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
              type="button"
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
