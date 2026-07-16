import { X, RotateCcw, Zap, Shield, TrendingUp, TrendingDown } from 'lucide-react';
import { useSettingsStore } from '../../store/settingsStore';

interface SettingsPanelProps {
  onClose: () => void;
}

// ─── Generic slider component ─────────────────────────────────────────────────
function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm text-slate-300">{label}</label>
        <span className="text-sm font-mono text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded">
          {format(value)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        className="w-full accent-brand-500 h-1.5 rounded-lg cursor-pointer"
      />
      <div className="flex justify-between text-xs text-slate-600">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}

// ─── Number input that accepts any integer ────────────────────────────────────
function NumberInput({
  id,
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm text-slate-300">{label}</label>
        <span className="text-xs text-slate-500">{min}–{max}</span>
      </div>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={e => {
            const v = parseInt(e.target.value, 10);
            if (!isNaN(v) && v >= min && v <= max) onChange(v);
          }}
          className="input-field flex-1 text-sm font-mono text-center"
        />
        <span className="text-sm text-slate-400">{suffix}</span>
      </div>
      <p className="text-xs text-slate-600">Enter any value between {min} and {max}</p>
    </div>
  );
}

// ─── Toggle switch ────────────────────────────────────────────────────────────
function Toggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
        enabled ? 'bg-brand-500' : 'bg-surface-600'
      }`}
    >
      <span className="sr-only">Toggle</span>
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-3 w-3 rounded-full bg-white shadow transform ring-0 transition duration-200 ease-in-out ${
          enabled ? 'translate-x-2' : '-translate-x-2'
        }`}
      />
    </button>
  );
}

// ─── Main panel ───────────────────────────────────────────────────────────────
export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const { settings, update, reset } = useSettingsStore();
  const isShort = settings.tradeDirection === 'short';

  return (
    <div className="fixed inset-0 z-50 flex" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Panel */}
      <div
        className="absolute right-0 top-0 h-full w-full max-w-md glass-card rounded-r-none rounded-l-2xl border-r-0
                   border-l border-white/10 overflow-y-auto animate-slide-in-right shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-lg font-semibold text-slate-100">Settings</h2>
          <button onClick={onClose} className="btn-icon">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-7">

          {/* ── Trade Direction ─────────────────────────────────────────────── */}
          <section>
            <h3 className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">
              Trade Direction
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="direction-long"
                onClick={() => update({ tradeDirection: 'long' })}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${
                  !isShort
                    ? 'border-brand-500/50 bg-brand-500/10 text-brand-300'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                <TrendingUp size={20} />
                <span className="text-sm font-medium">Long</span>
                <span className="text-xs text-center opacity-60">Price going up · OI rising</span>
              </button>
              <button
                id="direction-short"
                onClick={() => update({ tradeDirection: 'short' })}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${
                  isShort
                    ? 'border-red-500/50 bg-red-500/10 text-red-300'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                <TrendingDown size={20} />
                <span className="text-sm font-medium">Short</span>
                <span className="text-xs text-center opacity-60">Price going down · OI change</span>
              </button>
            </div>
            {isShort && (
              <p className="mt-2 text-xs text-red-400/80 bg-red-500/5 border border-red-500/20 rounded-lg p-3">
                Short mode: Price Change window is applied as <strong>negative</strong> (e.g. 2%–10% → scans for −2% to −10% moves). Set OI Change to negative if you want falling OI.
              </p>
            )}
          </section>

          {/* ── Phase 1 — MSS Mode ──────────────────────────────────────────── */}
          <section>
            <h3 className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">
              Phase 1 — MSS Mode
            </h3>
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  id="bos-aggressive"
                  onClick={() => update({ bosMode: 'aggressive' })}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${
                    settings.bosMode === 'aggressive'
                      ? 'border-brand-500/50 bg-brand-500/10 text-brand-300'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                  }`}
                >
                  <Zap size={20} />
                  <span className="text-sm font-medium">BOS 1 — Aggressive</span>
                  <span className="text-xs text-center opacity-60">Earlier signal, less confirmation</span>
                </button>
                <button
                  id="bos-safe"
                  onClick={() => update({ bosMode: 'safe' })}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${
                    settings.bosMode === 'safe'
                      ? 'border-brand-500/50 bg-brand-500/10 text-brand-300'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                  }`}
                >
                  <Shield size={20} />
                  <span className="text-sm font-medium">BOS 2 — Safe</span>
                  <span className="text-xs text-center opacity-60">Requires prior high confirmation</span>
                </button>
              </div>

              {/* 1H Confluence Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-white/5">
                <div>
                  <div className="text-sm font-medium text-slate-200">Require 1H Trend Confluence</div>
                  <div className="text-xs text-slate-500 mt-1">
                    Price must be above the 1H EMA 50 to confirm short-term uptrend.
                  </div>
                </div>
                <Toggle
                  enabled={settings.require1HConfluence}
                  onToggle={() => update({ require1HConfluence: !settings.require1HConfluence })}
                />
              </div>

              {/* Swing Sensitivity */}
              <Slider
                id="swing-window"
                label="Swing Sensitivity (candles each side)"
                value={settings.swingWindow}
                min={2}
                max={8}
                step={1}
                format={v => `±${v} candles`}
                onChange={v => update({ swingWindow: v })}
              />
              <p className="text-xs text-slate-500 -mt-3">
                Lower = detects shallower swings (more signals, e.g. AAVE).
                Higher = only deep, well-defined swing points (fewer, stricter signals).
              </p>
            </div>
          </section>

          {/* ── Phase 2 — Filter Thresholds ─────────────────────────────────── */}
          <section>
            <h3 className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-4">
              Phase 2 — Filter Thresholds
            </h3>
            <div className="flex flex-col gap-5">

              {/* Volume / Market Cap */}
              <Slider
                id="vol-mc"
                label="Volume / Market Cap minimum"
                value={settings.volumeToMcMin}
                min={0.01}
                max={1.0}
                step={0.01}
                format={v => `${(v * 100).toFixed(0)}%`}
                onChange={v => update({ volumeToMcMin: v })}
              />

              {/* OI Change — allows negative in short mode */}
              <Slider
                id="oi-change"
                label={`OI Change minimum${isShort ? ' (negative = OI falling)' : ''}`}
                value={settings.oiChangeMin}
                min={isShort ? -0.5 : -0.5}
                max={0.5}
                step={0.01}
                format={v => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(0)}%`}
                onChange={v => update({ oiChangeMin: v })}
              />

              {/* Price Change window — labelled differently for short mode */}
              <Slider
                id="price-max"
                label={isShort ? 'Price Drop maximum (abs %)' : 'Price Change maximum'}
                value={settings.priceChangeMax}
                min={0.01}
                max={0.3}
                step={0.01}
                format={v => isShort ? `−${(v * 100).toFixed(0)}%` : `${(v * 100).toFixed(0)}%`}
                onChange={v => update({ priceChangeMax: v })}
              />
              <Slider
                id="price-min"
                label={isShort ? 'Price Drop minimum (abs %)' : 'Price Change minimum'}
                value={settings.priceChangeMin}
                min={0.0}
                max={0.1}
                step={0.01}
                format={v => isShort ? `−${(v * 100).toFixed(0)}%` : `${(v * 100).toFixed(0)}%`}
                onChange={v => update({ priceChangeMin: v })}
              />

              {/* OI Lookback Period */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="oi-lookback-period" className="text-sm text-slate-300">
                    OI Lookback Period
                  </label>
                  <span className="text-xs text-slate-500">
                    per bar
                  </span>
                </div>
                <select
                  id="oi-lookback-period"
                  value={settings.oiLookbackPeriod}
                  onChange={e => update({ oiLookbackPeriod: e.target.value })}
                  className="input-field w-full text-sm bg-surface-700 text-slate-100"
                >
                  <option value="5m"  className="bg-surface-800 text-slate-100">5 minutes (5m)</option>
                  <option value="15m" className="bg-surface-800 text-slate-100">15 minutes (15m)</option>
                  <option value="30m" className="bg-surface-800 text-slate-100">30 minutes (30m)</option>
                  <option value="1h"  className="bg-surface-800 text-slate-100">1 hour (1h)</option>
                  <option value="2h"  className="bg-surface-800 text-slate-100">2 hours (2h)</option>
                  <option value="4h"  className="bg-surface-800 text-slate-100">4 hours (4h)</option>
                  <option value="6h"  className="bg-surface-800 text-slate-100">6 hours (6h)</option>
                  <option value="12h" className="bg-surface-800 text-slate-100">12 hours (12h)</option>
                  <option value="1d"  className="bg-surface-800 text-slate-100">1 day (1d)</option>
                </select>
                <p className="text-xs text-slate-600">
                  Phase 2 OI change = (current OI − OI {settings.oiLookbackLimit} bars ago) / oldest OI.
                  Each bar = {settings.oiLookbackPeriod}.
                </p>
              </div>

              {/* OI Lookback Bars — number input so any value works */}
              <NumberInput
                id="oi-lookback-limit"
                label="OI Lookback Bars"
                value={settings.oiLookbackLimit}
                min={2}
                max={500}
                suffix="bars"
                onChange={v => update({ oiLookbackLimit: v })}
              />

              {/* Max Funding Rate */}
              <Slider
                id="funding-rate-max"
                label="Max Funding Rate (Absolute)"
                value={settings.maxFundingRateAbs}
                min={0.0005}
                max={0.005}
                step={0.0001}
                format={v => `${(v * 100).toFixed(2)}%`}
                onChange={v => update({ maxFundingRateAbs: v })}
              />

              {/* Auto-refresh */}
              <Slider
                id="auto-refresh"
                label="Auto-refresh interval"
                value={settings.autoRefreshMin}
                min={1}
                max={15}
                step={1}
                format={v => `${v}m`}
                onChange={v => update({ autoRefreshMin: v })}
              />
            </div>
          </section>

          {/* ── Telegram Alerts ──────────────────────────────────────────────── */}
          <section>
            <h3 className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">
              Telegram Alerts (Optional)
            </h3>
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Bot Token</label>
                <input
                  id="telegram-token"
                  type="password"
                  value={settings.telegramBotToken}
                  onChange={e => update({ telegramBotToken: e.target.value })}
                  placeholder="1234567890:ABC…"
                  className="input-field w-full text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Chat ID</label>
                <input
                  id="telegram-chat-id"
                  type="text"
                  value={settings.telegramChatId}
                  onChange={e => update({ telegramChatId: e.target.value })}
                  placeholder="-1001234567890"
                  className="input-field w-full text-sm"
                />
              </div>
            </div>
          </section>

          {/* ── Reset ────────────────────────────────────────────────────────── */}
          <button
            id="reset-settings"
            onClick={reset}
            className="flex items-center justify-center gap-2 btn-ghost w-full"
          >
            <RotateCcw size={14} />
            Reset to defaults
          </button>
        </div>
      </div>
    </div>
  );
}
