import { useNavigate } from 'react-router-dom';
import { ExternalLink, TrendingUp, TrendingDown } from 'lucide-react';
import { useScannerStore } from '../../store/scannerStore';
import { ScenarioBadge, PassBadge } from '../ui/Badge';
import type { CoinResult } from '../../types';


function fmtVolume(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
}

function PriceCell({ price, change }: { price: number; change: number }) {
  const positive = change >= 0;
  return (
    <div className="flex flex-col">
      <span className="font-mono text-sm text-slate-100">${price < 1 ? price.toFixed(5) : price.toFixed(2)}</span>
      <span className={`flex items-center gap-0.5 text-xs font-mono ${positive ? 'text-positive' : 'text-negative'}`}>
        {positive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
        {Math.abs(change).toFixed(2)}%
      </span>
    </div>
  );
}

function TableRow({ coin, dim, delay }: { coin: CoinResult; dim: boolean; delay: number }) {
  const navigate = useNavigate();

  return (
    <tr
      className={`
        border-b border-white/5 transition-all duration-200 hover:bg-white/3 cursor-pointer
        animate-in ${dim ? 'table-row-dim' : 'table-row-pass'}
      `}
      style={{ animationDelay: `${delay}ms` }}
      onClick={() => navigate(`/coin/${coin.symbol}`)}
    >
      {/* Symbol */}
      <td className="px-4 py-3">
        <div className="flex flex-col">
          <span className="font-semibold text-slate-100 text-sm">{coin.baseAsset}</span>
          <span className="text-xs text-slate-500">/USDT</span>
        </div>
      </td>

      {/* Price + Change */}
      <td className="px-4 py-3">
        <PriceCell price={coin.price} change={coin.priceChangePct} />
      </td>

      {/* Volume / MC */}
      <td className="px-4 py-3">
        <div className="flex flex-col">
          <span className={`text-sm font-mono ${coin.phase2.volumeToMcPass ? 'text-positive' : 'text-slate-400'}`}>
            {coin.phase2.volumeToMcRatio !== null
              ? `${(coin.phase2.volumeToMcRatio * 100).toFixed(0)}%`
              : '—'}
          </span>
          <span className="text-xs text-slate-500">{fmtVolume(coin.volume24hUsdt)}</span>
        </div>
      </td>

      {/* OI Change */}
      <td className="px-4 py-3">
        <span className={`text-sm font-mono ${
          coin.phase2.oiChangePass
            ? 'text-positive'
            : coin.oiChangePct !== null && coin.oiChangePct < 0
            ? 'text-negative'
            : 'text-slate-400'
        }`}>
          {coin.oiChangePct !== null
            ? `${coin.oiChangePct >= 0 ? '+' : ''}${(coin.oiChangePct * 100).toFixed(1)}%`
            : '—'}
        </span>
      </td>

      {/* Funding Rate */}
      <td className="px-4 py-3">
        <span className={`text-sm font-mono ${
          coin.phase2.fundingRatePass
            ? 'text-slate-300'
            : 'text-negative'
        }`}>
          {coin.fundingRate !== null
            ? `${coin.fundingRate >= 0 ? '+' : ''}${(coin.fundingRate * 100).toFixed(3)}%`
            : '—'}
        </span>
      </td>

      {/* Phase 1 */}
      <td className="px-4 py-3">
        <div className="flex flex-col gap-1 items-start">
          <PassBadge pass={coin.phase1.detected} />
          {coin.phase1.confluence1HPass !== null && (
            <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded uppercase tracking-wider ${
              coin.phase1.confluence1HPass
                ? 'bg-brand-500/10 text-brand-400'
                : 'bg-red-500/10 text-red-400'
            }`}>
              1H Conf
            </span>
          )}
        </div>
      </td>

      {/* Phase 2 */}
      <td className="px-4 py-3">
        <PassBadge pass={coin.phase2.pass} />
      </td>

      {/* Scenario */}
      <td className="px-4 py-3">
        {coin.scenario ? (
          <ScenarioBadge scenario={coin.scenario.scenario} />
        ) : (
          <span className="text-xs text-slate-600">—</span>
        )}
      </td>

      {/* View */}
      <td className="px-4 py-3">
        <button
          onClick={e => { e.stopPropagation(); navigate(`/coin/${coin.symbol}`); }}
          className="btn-icon"
          title="Open chart"
        >
          <ExternalLink size={14} />
        </button>
      </td>
    </tr>
  );
}

export function ScannerTable() {
  const { results, scenarioFilter, status } = useScannerStore();

  // Sort: passing coins first, then by phase2 OI change desc
  const passing = results
    .filter(r => r.passesAll)
    .filter(r => scenarioFilter === 'all' || r.scenario?.scenario === scenarioFilter)
    .sort((a, b) => (b.oiChangePct ?? 0) - (a.oiChangePct ?? 0));

  const dimmed = results
    .filter(r => r.phase1.detected && !r.passesAll)
    .slice(0, 30); // cap to avoid huge table

  const failed1H = results
    .filter(r => !r.phase1.detected && r.phase1.confluence1HPass === false)
    .slice(0, 30);

  const hasData = results.length > 0;
  const isScanning = status === 'scanning';

  if (!hasData && !isScanning) {
    return (
      <div className="glass-card flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-12 h-12 rounded-full bg-surface-600 flex items-center justify-center">
          <TrendingUp size={20} className="text-slate-500" />
        </div>
        <p className="text-slate-400 text-sm">No scan results yet. Starting scan…</p>
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden">
      {/* Passing coins section */}
      {passing.length > 0 && (
        <div>
          <div className="px-4 py-2.5 border-b border-white/5 flex items-center gap-2">
            <div className="status-dot-green" />
            <span className="text-xs font-medium text-brand-400 uppercase tracking-wider">
              Qualifying — {passing.length} coin{passing.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px]">
              <thead>
                <tr className="border-b border-white/5">
                  {['Coin', 'Price / 24h', 'Vol / MC', 'OI Change', 'Funding', 'Phase 1', 'Phase 2', 'Scenario', ''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {passing.map((coin, i) => (
                  <TableRow key={coin.symbol} coin={coin} dim={false} delay={i * 30} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dimmed section — Phase 1 passes that didn't make Phase 2 */}
      {dimmed.length > 0 && (
        <div className="border-t border-white/5">
          <div className="px-4 py-2.5 border-b border-white/5 flex items-center gap-2">
            <div className="status-dot-amber" />
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Phase 1 only — {dimmed.length} coin{dimmed.length !== 1 ? 's' : ''} (failed Phase 2)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px]">
              <thead>
                <tr className="border-b border-white/5">
                  {['Coin', 'Price / 24h', 'Vol / MC', 'OI Change', 'Funding', 'Phase 1', 'Phase 2', 'Scenario', ''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-slate-500/50 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dimmed.map((coin, i) => (
                  <TableRow key={coin.symbol} coin={coin} dim={true} delay={i * 20} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 1H Failed section — passed 4H MSS but failed 1H confluence */}
      {failed1H.length > 0 && (
        <div className="border-t border-white/5 bg-red-950/5">
          <div className="px-4 py-2.5 border-b border-white/5 flex items-center gap-2">
            <div className="status-dot-red" />
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              1H Confluence Failed — {failed1H.length} coin{failed1H.length !== 1 ? 's' : ''} (passed 4H MSS)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px]">
              <thead>
                <tr className="border-b border-white/5">
                  {['Coin', 'Price / 24h', 'Vol / MC', 'OI Change', 'Funding', 'Phase 1', 'Phase 2', 'Scenario', ''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-slate-500/50 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {failed1H.map((coin, i) => (
                  <TableRow key={coin.symbol} coin={coin} dim={true} delay={i * 20} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty state when scanning */}
      {passing.length === 0 && dimmed.length === 0 && failed1H.length === 0 && isScanning && (
        <div className="flex flex-col items-center justify-center py-16 gap-2">
          <p className="text-slate-500 text-sm">Results will appear as the scan progresses…</p>
        </div>
      )}
    </div>
  );
}
