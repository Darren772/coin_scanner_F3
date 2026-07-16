import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ExternalLink, TrendingUp, TrendingDown } from 'lucide-react';
import { useScannerStore } from '../store/scannerStore';
import { TradingViewChart } from '../components/CoinDetail/TradingViewChart';
import { PhaseBreakdown } from '../components/CoinDetail/PhaseBreakdown';
import { ScenarioCard } from '../components/CoinDetail/ScenarioCard';
import { PassBadge } from '../components/ui/Badge';

export function CoinDetail() {
  const { symbol } = useParams<{ symbol: string }>();
  const navigate = useNavigate();
  const { results } = useScannerStore();

  const coin = results.find(r => r.symbol === symbol);

  if (!coin) {
    return (
      <div className="min-h-screen bg-surface-900 flex flex-col items-center justify-center gap-4">
        <div className="text-slate-400 text-sm">Coin not found in scan results.</div>
        <button onClick={() => navigate('/')} className="btn-ghost flex items-center gap-2">
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>
    );
  }

  const positive = coin.priceChangePct >= 0;

  return (
    <div className="min-h-screen bg-surface-900 bg-grid-pattern">
      {/* ── Navbar ───────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-40 border-b border-white/5 bg-surface-900/80 backdrop-blur-md">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="btn-icon">
              <ArrowLeft size={16} />
            </button>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-100">{coin.baseAsset}</span>
              <span className="text-slate-500">/USDT</span>
            </div>
            <div className={`flex items-center gap-1 text-sm font-mono ${positive ? 'text-positive' : 'text-negative'}`}>
              {positive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {positive ? '+' : ''}{coin.priceChangePct.toFixed(2)}%
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex gap-2">
              <PassBadge pass={coin.phase1.detected} />
              <span className="text-xs text-slate-500">P1</span>
              <PassBadge pass={coin.phase2.pass} />
              <span className="text-xs text-slate-500">P2</span>
            </div>
            <a
              href={`https://www.binance.com/en/futures/${coin.symbol}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-icon"
              title="Open on Binance"
            >
              <ExternalLink size={15} />
            </a>
          </div>
        </div>
      </nav>

      {/* ── Content ──────────────────────────────────────────────────────── */}
      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6">
        {/* Page header */}
        <div className="mb-5">
          <h1 className="text-xl font-bold text-slate-100">
            {coin.baseAsset}/USDT — Detail View
          </h1>
          <p className="text-sm text-slate-500 mt-1 font-mono">
            ${coin.price < 1 ? coin.price.toFixed(5) : coin.price.toFixed(2)} · 4H Chart · Binance Perpetuals
          </p>
        </div>

        {/* Layout: chart takes dominant space, sidebar on the right */}
        <div className="flex flex-col xl:flex-row gap-5">
          {/* Chart — takes the majority of horizontal space */}
          <div className="flex-1 min-w-0">
            <div className="glass-card overflow-hidden" style={{ minHeight: '660px' }}>
              <TradingViewChart symbol={coin.symbol} />
            </div>
          </div>

          {/* Sidebar — fixed wider width so text is readable */}
          <div className="xl:w-96 flex flex-col gap-4">
            {coin.scenario && <ScenarioCard result={coin.scenario} />}
            <PhaseBreakdown coin={coin} />
          </div>
        </div>
      </main>
    </div>
  );
}
