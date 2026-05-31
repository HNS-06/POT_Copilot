import { useEffect, useState, useRef } from 'react';
import { TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';

interface BalanceWidgetProps {
  balance: number;
}

export default function BalanceWidget({ balance }: BalanceWidgetProps) {
  const [animatedBalance, setAnimatedBalance] = useState(balance);
  const [balanceHistory, setBalanceHistory] = useState<number[]>([1200, 1230, 1220, 1250]);
  const prevBalanceRef = useRef(balance);

  // Smooth balance counter animation on update
  useEffect(() => {
    if (balance === prevBalanceRef.current) return;

    // Append to sparkline history
    setBalanceHistory((prev) => {
      const next = [...prev, balance];
      if (next.length > 8) next.shift(); // keep last 8 points
      return next;
    });

    const start = animatedBalance;
    const end = balance;
    const duration = 800; // ms
    const startTime = performance.now();

    function animate(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function: easeOutQuad
      const easedProgress = progress * (2 - progress);
      const current = start + (end - start) * easedProgress;

      setAnimatedBalance(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setAnimatedBalance(end);
        prevBalanceRef.current = end;
      }
    }

    requestAnimationFrame(animate);
  }, [balance]);

  // SVG Sparkline Math
  const drawSparkline = () => {
    const width = 140;
    const height = 30;
    const padding = 2;
    
    if (balanceHistory.length < 2) return '';

    const min = Math.min(...balanceHistory);
    const max = Math.max(...balanceHistory);
    const range = max - min === 0 ? 1 : max - min;

    const points = balanceHistory.map((val, idx) => {
      const x = (idx / (balanceHistory.length - 1)) * (width - padding * 2) + padding;
      // Invert Y because SVG coordinates start at top
      const y = height - ((val - min) / range) * (height - padding * 2) - padding;
      return `${x},${y}`;
    });

    return points.join(' ');
  };

  const usdValue = balance * 1.48; // Mock conversion rate: 1 POT = $1.48
  const isUp = balance >= 1250; // Reference initial balance

  return (
    <div className="glass-panel glass-panel-glow rounded-xl p-4 bg-gradient-to-br from-zinc-900/60 to-zinc-950/80 border border-zinc-800/80 flex items-center justify-between gap-6 transition-all duration-300">
      <div className="space-y-1">
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Liquid Account Value</span>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight text-zinc-100">
            {animatedBalance.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
          <span className="text-xs font-bold text-emerald-400">POT</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <span className="font-semibold text-zinc-300">
            ${usdValue.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
          <span className="text-[9px] text-zinc-500 uppercase font-mono">USD</span>
          <div className="flex items-center gap-0.5 text-[10px] font-bold text-emerald-500 ml-1">
            {isUp ? (
              <>
                <TrendingUp size={12} />
                <span>+3.2%</span>
              </>
            ) : (
              <>
                <TrendingDown size={12} className="text-red-400" />
                <span className="text-red-400">-1.8%</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sparkline & Refresh */}
      <div className="flex flex-col items-end gap-1 shrink-0">
        <svg width="140" height="30" className="overflow-visible">
          {/* Gradient underneath sparkline path */}
          <path
            d={`M 2,30 L ${drawSparkline()} L 138,30 Z`}
            fill="url(#sparkline-grad)"
            opacity="0.15"
          />
          {/* Sparkline stroke */}
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="1.5"
            points={drawSparkline()}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Definitions */}
          <defs>
            <linearGradient id="sparkline-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
          </defs>
        </svg>
        <span className="text-[8px] text-zinc-500 font-mono mt-1">Live chain pulse</span>
      </div>
    </div>
  );
}
