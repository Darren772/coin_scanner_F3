import { useState } from 'react';
import { RefreshCw, Settings, Wifi, WifiOff } from 'lucide-react';
import { useScanner } from '../hooks/useScanner';
import { useScannerStore } from '../store/scannerStore';
import { MetricCards } from '../components/Dashboard/MetricCards';
import { ScanProgress } from '../components/Dashboard/ScanProgress';
import { FilterBar } from '../components/Dashboard/FilterBar';
import { ScannerTable } from '../components/Dashboard/ScannerTable';
import { SettingsPanel } from '../components/Settings/SettingsPanel';

export function Dashboard() {
  const { scan } = useScanner();
  const { status, error } = useScannerStore();
  const [showSettings, setShowSettings] = useState(false);

  const isScanning = status === 'scanning';

  return (
    <div className="min-h-screen bg-surface-900 bg-grid-pattern">
      {/* ── Navbar ─────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-40 border-b border-white/5 bg-surface-900/80 backdrop-blur-md">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
              <span className="text-white font-bold text-xs">MS</span>
            </div>
            <span className="font-bold text-slate-100 tracking-tight">MSScan</span>
            <span className="text-xs text-slate-500 hidden sm:inline">Crypto Scanner</span>
          </div>

          {/* Status + Actions */}
          <div className="flex items-center gap-2">
            {/* Connection indicator */}
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mr-2">
              {isScanning ? (
                <><Wifi size={12} className="text-brand-500 animate-pulse" /> Scanning</>
              ) : status === 'done' ? (
                <><Wifi size={12} className="text-brand-500" /> Live</>
              ) : status === 'error' ? (
                <><WifiOff size={12} className="text-red-400" /> Error</>
              ) : (
                <><WifiOff size={12} className="text-slate-500" /> Idle</>
              )}
            </div>

            <button
              id="refresh-btn"
              onClick={scan}
              disabled={isScanning}
              className="btn-ghost flex items-center gap-1.5 text-sm"
              title="Rescan now"
            >
              <RefreshCw size={14} className={isScanning ? 'animate-spin-slow' : ''} />
              <span className="hidden sm:inline">Rescan</span>
            </button>

            <button
              id="settings-btn"
              onClick={() => setShowSettings(true)}
              className="btn-icon"
              title="Settings"
            >
              <Settings size={16} />
            </button>
          </div>
        </div>
      </nav>

      {/* ── Main Content ───────────────────────────────────────────────────── */}
      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {/* Page header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Scanner Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time MSS detection across all Binance USDT perpetual futures
          </p>
        </div>

        {/* Error banner */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Metric cards */}
        <MetricCards />

        {/* Scan progress bar */}
        <ScanProgress />

        {/* Filter + table */}
        <div className="flex flex-col gap-3">
          <FilterBar />
          <ScannerTable />
        </div>
      </main>

      {/* Settings slide-over */}
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
    </div>
  );
}
