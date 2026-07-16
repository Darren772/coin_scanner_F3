import { useScannerStore } from '../../store/scannerStore';
import { Spinner } from '../ui/Spinner';

export function ScanProgress() {
  const { status, progress, scannedPairs, totalPairs, phase1Passes, phase2Passes } = useScannerStore();

  if (status === 'idle' || status === 'done') return null;
  if (status === 'error') return null;

  const stageLabel =
    progress < 20 ? 'Fetching tickers & market caps…' :
    progress < 90 ? `Scanning pairs for MSS… (${scannedPairs}/${totalPairs})` :
    'Running Phase 2 filters…';

  return (
    <div className="glass-card p-4 animate-fade-in">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <Spinner size="sm" />
          <span className="text-sm text-slate-300 scan-pulse">{stageLabel}</span>
        </div>
        <span className="text-xs font-mono text-brand-400">{progress}%</span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1 bg-surface-600 rounded-full overflow-hidden">
        <div
          className="progress-bar"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Mini stats */}
      <div className="flex gap-4 mt-3 text-xs text-slate-500">
        <span>
          <span className="text-brand-400 font-medium">{phase1Passes}</span> Phase 1
        </span>
        <span>
          <span className="text-brand-400 font-medium">{phase2Passes}</span> qualifying
        </span>
      </div>
    </div>
  );
}
