import React from 'react';
import { Activity, TrendingUp, CheckCircle2, Clock } from 'lucide-react';
import { useScannerStore } from '../../store/scannerStore';

function formatTime(ts: number | null): string {
  if (!ts) return '—';
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

function MetricCard({
  icon,
  label,
  value,
  sub,
  accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className={`metric-card ${accent ? 'glow-green border-brand-500/20' : ''}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400 uppercase tracking-wider">{label}</span>
        <span className={`${accent ? 'text-brand-500' : 'text-slate-500'}`}>{icon}</span>
      </div>
      <div className={`text-3xl font-bold font-mono ${accent ? 'text-brand-400' : 'text-slate-100'}`}>
        {value}
      </div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

export function MetricCards() {
  const { totalPairs, phase1Passes, phase2Passes, lastScanAt, status } = useScannerStore();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard
        icon={<Activity size={16} />}
        label="Pairs Scanned"
        value={totalPairs || '—'}
        sub="USDT Perpetuals"
      />
      <MetricCard
        icon={<TrendingUp size={16} />}
        label="Phase 1 Pass"
        value={phase1Passes || '—'}
        sub="MSS Detected"
      />
      <MetricCard
        icon={<CheckCircle2 size={16} />}
        label="Ready to Trade"
        value={phase2Passes || '—'}
        sub="All conditions met"
        accent={phase2Passes > 0}
      />
      <MetricCard
        icon={<Clock size={16} />}
        label="Last Scan"
        value={status === 'scanning' ? 'Scanning…' : formatTime(lastScanAt)}
        sub={status === 'done' ? 'Auto-refreshing' : undefined}
      />
    </div>
  );
}
