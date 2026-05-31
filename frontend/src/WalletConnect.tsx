import { useState } from 'react';
import { Coins, LogOut, Wallet } from 'lucide-react';
import type { WalletAccount } from './types';

export default function WalletConnect({
  account,
  onAccountChange,
  balance,
  onFaucetClick,
}: {
  account: WalletAccount | null;
  onAccountChange: (account: WalletAccount | null) => void;
  balance: number;
  onFaucetClick: () => void;
}) {
  const [connecting, setConnecting] = useState(false);

  async function connect() {
    setConnecting(true);
    try {
      const extension = await import('@polkadot/extension-dapp');
      const extensions = await extension.web3Enable('POT Copilot');
      if (extensions.length > 0) {
        const accounts = await extension.web3Accounts();
        const first = accounts[0];
        if (first) {
          onAccountChange({ address: first.address, name: first.meta.name });
          return;
        }
      }
    } catch {
      // Fall back to local developer placeholder.
    } finally {
      setConnecting(false);
    }

    onAccountChange({
      address: '5DevelopmentPortaldotAccount111111111111111111',
      name: 'Dev account',
    });
  }

  const shortenedAddress = account
    ? `${account.address.slice(0, 5)}...${account.address.slice(-5)}`
    : '';

  return (
    <div className="flex items-center gap-3">
      {account ? (
        <div className="flex items-center gap-1 rounded-full bg-zinc-900 border border-zinc-800 p-1 pl-4 transition-all duration-200">
          <div className="flex items-center gap-1.5 text-sm text-zinc-300 font-medium mr-2">
            <Coins size={15} className="text-emerald-400" />
            <span>
              {balance.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
            <span className="text-xs text-zinc-500 font-bold">POT</span>
          </div>

          <button
            onClick={onFaucetClick}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-full bg-emerald-950/40 hover:bg-emerald-900/40 text-emerald-400 border border-emerald-800/40 transition-all duration-200"
            title="Request 500 POT Faucet"
            type="button"
          >
            Faucet
          </button>

          <div className="h-4 w-px bg-zinc-800 mx-1"></div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-950 text-xs font-semibold text-zinc-300 border border-zinc-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
            <span className="truncate max-w-[100px]" title={account.name}>
              {account.name || shortenedAddress}
            </span>
          </div>

          <button
            onClick={() => onAccountChange(null)}
            className="p-1.5 text-zinc-500 hover:text-red-400 rounded-full hover:bg-zinc-800/50 transition-colors"
            title="Disconnect Wallet"
            type="button"
            aria-label="Disconnect wallet"
          >
            <LogOut size={14} />
          </button>
        </div>
      ) : (
        <button
          className="relative inline-flex items-center justify-center gap-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-all duration-300 hover:scale-[1.02] shadow-lg shadow-emerald-500/20 active:scale-[0.98]"
          onClick={connect}
          disabled={connecting}
          type="button"
        >
          <Wallet size={16} className="text-zinc-950" />
          <span>{connecting ? 'Connecting...' : 'Connect Wallet'}</span>
        </button>
      )}
    </div>
  );
}
