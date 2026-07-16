import { useScannerStore } from '../../store/scannerStore';
import type { ScenarioFilter } from '../../types';

const FILTERS: { label: string; value: ScenarioFilter; color: string }[] = [
  { label: 'All',        value: 'all', color: 'text-slate-300' },
  { label: 'A — Deviation', value: 'A', color: 'text-amber-400' },
  { label: 'B — Fibo',   value: 'B', color: 'text-blue-400' },
  { label: 'C — Trend',  value: 'C', color: 'text-purple-400' },
  { label: 'D — Basic',  value: 'D', color: 'text-slate-400' },
];

export function FilterBar() {
  const { scenarioFilter, setFilter, results } = useScannerStore();

  const counts: Record<ScenarioFilter, number> = {
    all: results.filter(r => r.passesAll).length,
    A: results.filter(r => r.passesAll && r.scenario?.scenario === 'A').length,
    B: results.filter(r => r.passesAll && r.scenario?.scenario === 'B').length,
    C: results.filter(r => r.passesAll && r.scenario?.scenario === 'C').length,
    D: results.filter(r => r.passesAll && r.scenario?.scenario === 'D').length,
  };

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {FILTERS.map(f => {
        const active = scenarioFilter === f.value;
        return (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium
              transition-all duration-200 active:scale-95
              ${active
                ? 'bg-brand-600/20 border border-brand-500/40 text-brand-300'
                : 'bg-white/5 border border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-300'
              }
            `}
          >
            <span className={active ? 'text-brand-300' : f.color}>{f.label}</span>
            {counts[f.value] > 0 && (
              <span className={`
                text-xs rounded-full px-1.5 py-0.5 font-mono
                ${active ? 'bg-brand-500/20 text-brand-400' : 'bg-white/10 text-slate-500'}
              `}>
                {counts[f.value]}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
