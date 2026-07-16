import type { ScenarioResult } from '../../types';
import { ScenarioBadge } from '../ui/Badge';

const scenarioDetails: Record<string, { what: string; when: string; color: string }> = {
  A: {
    what: 'Fakeout / Deviation',
    when: 'Enter after price reclaims the BOS level. Look for a tight consolidation base before the continuation move.',
    color: 'amber',
  },
  B: {
    what: 'Fibonacci Pullback Entry',
    when: 'Wait for a lower-timeframe (15m/1H) candle rejection near the 0.5 Fib level of the MSS impulse. Enter on confirmation candle.',
    color: 'blue',
  },
  C: {
    what: 'Trend Fibo / EMA Support',
    when: 'Enter at the intersection of a diagonal trendline and horizontal structure (support/resistance). Bonus if a Fibonacci level is confluent.',
    color: 'purple',
  },
  D: {
    what: 'Basic MSS',
    when: 'MSS confirmed but no specific pattern detected. Review the chart manually to identify your preferred entry setup.',
    color: 'slate',
  },
};

const colorMap: Record<string, string> = {
  amber:  'bg-amber-500/10 border-amber-500/25 text-amber-300',
  blue:   'bg-blue-500/10 border-blue-500/25 text-blue-300',
  purple: 'bg-purple-500/10 border-purple-500/25 text-purple-300',
  slate:  'bg-slate-500/10 border-slate-500/25 text-slate-300',
};

export function ScenarioCard({ result }: { result: ScenarioResult }) {
  const detail = scenarioDetails[result.scenario];
  const coloring = colorMap[detail.color];

  return (
    <div className={`glass-card p-5 border ${coloring} flex flex-col gap-3`}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Entry Scenario</h3>
        <ScenarioBadge scenario={result.scenario} />
      </div>

      <div>
        <div className="text-base font-semibold text-slate-100 mb-0.5">{detail.what}</div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Confidence:</span>
          <span className={`capitalize font-medium ${
            result.confidence === 'high' ? 'text-brand-400' :
            result.confidence === 'medium' ? 'text-amber-400' : 'text-slate-400'
          }`}>
            {result.confidence}
          </span>
        </div>
      </div>

      <div className="text-sm text-slate-300 leading-relaxed border-t border-white/5 pt-3">
        <span className="text-xs text-slate-500 uppercase tracking-wide block mb-1.5">What to look for:</span>
        {detail.when}
      </div>

      <div className="text-xs text-slate-500 bg-white/3 rounded-lg p-3 leading-relaxed">
        <span className="font-medium text-slate-400">Classifier note: </span>
        {result.description}
      </div>
    </div>
  );
}
