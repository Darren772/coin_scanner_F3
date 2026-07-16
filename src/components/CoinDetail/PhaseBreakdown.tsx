import { CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import type { CoinResult } from '../../types';
import { useSettingsStore } from '../../store/settingsStore';

function fmtPct(n: number | null, asDecimal = true): string {
  if (n === null) return '—';
  const val = asDecimal ? n * 100 : n;
  return `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`;
}

function fmtVolume(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  return `$${(n / 1e3).toFixed(2)}K`;
}

interface ConditionRowProps {
  label: string;
  value: string;
  pass: boolean | null;
  threshold: string;
}

function ConditionRow({ label, value, pass, threshold }: ConditionRowProps) {
  const icon =
    pass === null ? <HelpCircle size={16} className="text-slate-500" /> :
    pass ? <CheckCircle2 size={16} className="text-brand-500" /> :
    <XCircle size={16} className="text-red-500" />;

  return (
    <div className={`flex items-center justify-between p-3.5 rounded-lg border transition-colors ${
      pass === true  ? 'bg-brand-500/5 border-brand-500/20' :
      pass === false ? 'bg-red-500/5 border-red-500/20' :
      'bg-white/3 border-white/5'
    }`}>
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <div className="text-sm font-medium text-slate-200">{label}</div>
          <div className="text-xs text-slate-500">Required: {threshold}</div>
        </div>
      </div>
      <span className={`font-mono text-sm font-medium ${
        pass === true ? 'text-brand-400' : pass === false ? 'text-red-400' : 'text-slate-500'
      }`}>
        {value}
      </span>
    </div>
  );
}

export function PhaseBreakdown({ coin }: { coin: CoinResult }) {
  const { settings } = useSettingsStore();

  return (
    <div className="glass-card p-5 flex flex-col gap-4">
      <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Phase 2 Breakdown</h3>

      <div className="flex flex-col gap-2">
        <ConditionRow
          label="Volume / Market Cap"
          value={coin.phase2.volumeToMcRatio !== null
            ? `${(coin.phase2.volumeToMcRatio * 100).toFixed(1)}%`
            : '—'}
          pass={coin.phase2.volumeToMcRatio !== null ? coin.phase2.volumeToMcPass : null}
          threshold={`> ${(settings.volumeToMcMin * 100).toFixed(0)}%`}
        />
        <ConditionRow
          label="Open Interest Change"
          value={coin.oiChangePct !== null ? fmtPct(coin.oiChangePct) : '—'}
          pass={coin.phase2.oiChangePct !== null ? coin.phase2.oiChangePass : null}
          threshold={`> ${settings.tradeDirection === 'short' && settings.oiChangeMin < 0 ? '' : '+'}${(settings.oiChangeMin * 100).toFixed(0)}%`}
        />
        <ConditionRow
          label="Price Change (24h)"
          value={`${coin.priceChangePct >= 0 ? '+' : ''}${coin.priceChangePct.toFixed(2)}%`}
          pass={coin.phase2.priceChangePass}
          threshold={
            settings.tradeDirection === 'short'
              ? `−${(settings.priceChangeMax * 100).toFixed(0)}% to −${(settings.priceChangeMin * 100).toFixed(0)}%`
              : `+${(settings.priceChangeMin * 100).toFixed(0)}% to +${(settings.priceChangeMax * 100).toFixed(0)}%`
          }
        />
        <ConditionRow
          label="Funding Rate"
          value={coin.fundingRate !== null
            ? `${coin.fundingRate >= 0 ? '+' : ''}${(coin.fundingRate * 100).toFixed(3)}%`
            : '—'}
          pass={coin.phase2.fundingRatePass}
          threshold={`≤ ±${(settings.maxFundingRateAbs * 100).toFixed(2)}%`}
        />
        {coin.phase1.confluence1HPass !== null && (
          <ConditionRow
            label="1H Trend Confluence"
            value={coin.phase1.confluence1HPass ? 'Passed' : 'Failed'}
            pass={coin.phase1.confluence1HPass}
            threshold={settings.tradeDirection === 'short' ? 'Price < 1H EMA 50' : 'Price > 1H EMA 50'}
          />
        )}
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <div className="bg-white/3 rounded-lg p-3">
          <div className="text-xs text-slate-500 mb-1">24h Volume</div>
          <div className="font-mono text-sm text-slate-200">{fmtVolume(coin.volume24hUsdt)}</div>
        </div>
        <div className="bg-white/3 rounded-lg p-3">
          <div className="text-xs text-slate-500 mb-1">Market Cap</div>
          <div className="font-mono text-sm text-slate-200">
            {coin.marketCap ? fmtVolume(coin.marketCap) : '—'}
          </div>
        </div>
        <div className="bg-white/3 rounded-lg p-3">
          <div className="text-xs text-slate-500 mb-1">Open Interest</div>
          <div className="font-mono text-sm text-slate-200">
            {coin.openInterest ? fmtVolume(coin.openInterest) : '—'}
          </div>
        </div>
        <div className="bg-white/3 rounded-lg p-3">
          <div className="text-xs text-slate-500 mb-1">BOS Mode</div>
          <div className="font-mono text-sm text-slate-200 capitalize">{coin.phase1.bosMode}</div>
        </div>
      </div>
    </div>
  );
}
