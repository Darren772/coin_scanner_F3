import type { Candle, MSSResult, ScenarioResult } from '../types';
import { ema, atr, recentLow, recentHigh } from './mss';

/**
 * Classify a qualifying coin (passed Phase 1 + 2) into one of 4 scenarios.
 *
 * A — Deviation (fakeout below support + reclaim)
 * B — Fibo Entry (40–60% pullback from MSS breakout range)
 * C — Trend Fibo Support (bouncing off rising EMA20)
 * D — Basic (MSS confirmed, no additional pattern)
 */
export function classifyScenario(
  candles: Candle[],
  mss: MSSResult,
  direction: import('../types').TradeDirection = 'long'
): ScenarioResult {
  if (!mss.detected || mss.breakLevel === null) {
    return {
      scenario: 'D',
      confidence: 'low',
      description: 'MSS confirmed. No additional pattern detected — review chart manually.',
    };
  }

  const last = candles[candles.length - 1];
  const ema20 = ema(candles, 20);
  const ema50 = ema(candles, 50);
  const atr14 = atr(candles, 14);
  const recent20Low = recentLow(candles, 20);
  const recent20High = recentHigh(candles, 20);

  // ── Scenario A: Deviation / Fakeout ────────────────────────────────────────
  // Signs:
  // Long: long lower wick below the BOS level, price now above it
  // Short: long upper wick above the BOS level, price now below it
  const body = Math.abs(last.close - last.open);
  const lowerWick = Math.min(last.open, last.close) - last.low;
  const upperWick = last.high - Math.max(last.open, last.close);

  let isDeviation = false;
  let devWick = 0;

  if (direction === 'long') {
    isDeviation =
      body > atr14 * 0.05 &&             // reject doji candles
      lowerWick > 1.2 * body &&           // prominent lower wick relative to body
      lowerWick > atr14 * 0.2 &&          // minimum absolute wick size
      last.low < mss.breakLevel &&         // wick pierced below BOS level
      last.close > mss.breakLevel;         // closed back above it
    devWick = lowerWick;
  } else {
    isDeviation =
      body > atr14 * 0.05 &&             // reject doji candles
      upperWick > 1.2 * body &&           // prominent upper wick relative to body
      upperWick > atr14 * 0.2 &&          // minimum absolute wick size
      last.high > mss.breakLevel &&        // wick pierced above BOS level
      last.close < mss.breakLevel;         // closed back below it
    devWick = upperWick;
  }

  if (isDeviation) {
    return {
      scenario: 'A',
      confidence: devWick > 2 * body ? 'high' : 'medium',
      description:
        'Fakeout deviation ' + (direction === 'long' ? 'below' : 'above') + ' the BOS level with reclaim. ' +
        'Look for a consolidation base and ' + (direction === 'long' ? 'bullish' : 'bearish') + ' continuation.',
    };
  }

  // ── Scenario B: Fibo Entry (40–60% pullback) ───────────────────────────────
  if (mss.mssCandle !== null && mss.mssCandle > 0) {
    const lookbackStart = Math.max(0, mss.mssCandle - 30);
    const preMssSlice = candles.slice(lookbackStart, mss.mssCandle);
    const postMssSlice = candles.slice(mss.mssCandle);

    if (direction === 'long') {
      const preMssLow = preMssSlice.length > 0
        ? Math.min(...preMssSlice.map(c => c.low))
        : candles[lookbackStart].low;
      const postMssHigh = Math.max(...postMssSlice.map(c => c.high));
      const impulseRange = postMssHigh - preMssLow;

      if (impulseRange > atr14) {
        const fib50 = postMssHigh - impulseRange * 0.5;
        const fib60 = postMssHigh - impulseRange * 0.6;
        const fib40 = postMssHigh - impulseRange * 0.4;
        const isFiboEntry = last.close >= fib60 && last.close <= fib40;

        if (isFiboEntry) {
          return {
            scenario: 'B',
            confidence: Math.abs(last.close - fib50) < atr14 * 0.3 ? 'high' : 'medium',
            description:
              `Price has pulled back to the 40–60% Fibonacci zone (${fib60.toFixed(4)}–${fib40.toFixed(4)}) ` +
              'of the MSS impulse move. Wait for a lower-timeframe candle close near 0.5 Fib for entry.',
          };
        }
      }
    } else {
      // Short mode: impulse is down (high -> low), pullback is up
      const preMssHigh = preMssSlice.length > 0
        ? Math.max(...preMssSlice.map(c => c.high))
        : candles[lookbackStart].high;
      const postMssLow = Math.min(...postMssSlice.map(c => c.low));
      const impulseRange = preMssHigh - postMssLow;

      if (impulseRange > atr14) {
        // Fibs calculated from the bottom going up
        const fib50 = postMssLow + impulseRange * 0.5;
        const fib60 = postMssLow + impulseRange * 0.6; // deeper pullback up
        const fib40 = postMssLow + impulseRange * 0.4; // shallower pullback up
        const isFiboEntry = last.close <= fib60 && last.close >= fib40;

        if (isFiboEntry) {
          return {
            scenario: 'B',
            confidence: Math.abs(last.close - fib50) < atr14 * 0.3 ? 'high' : 'medium',
            description:
              `Price has pulled back to the 40–60% Fibonacci zone (${fib40.toFixed(4)}–${fib60.toFixed(4)}) ` +
              'of the MSS downward impulse move. Wait for a lower-timeframe bearish rejection near 0.5 Fib for entry.',
          };
        }
      }
    }
  }

  // ── Scenario C: Trend Fibo Support (near rising EMA) ──────────────────────
  const nearEma20 = Math.abs(last.close - ema20) < atr14 * 0.5;
  const nearEma50 = Math.abs(last.close - ema50) < atr14 * 0.6;
  
  if (direction === 'long') {
    const emaTrending = ema20 > ema50; // rising EMA structure
    const priceBouncing = last.close > last.open && upperWick < body; // bullish candle

    if ((nearEma20 || nearEma50) && emaTrending && priceBouncing) {
      return {
        scenario: 'C',
        confidence: nearEma20 && emaTrending && priceBouncing ? 'high' : 'medium',
        description:
          `Price is bouncing off the ${nearEma20 ? 'EMA20' : 'EMA50'} in an uptrending structure. ` +
          'Look for confluence with a diagonal trendline or horizontal support.',
      };
    }

    const nearRecentLow = Math.abs(last.close - recent20Low) < atr14 * 0.5;
    if (nearRecentLow && last.close > recent20Low) {
      return {
        scenario: 'C',
        confidence: 'medium',
        description:
          'Price is testing a key horizontal support-turned-resistance level. ' +
          'Look for a trendline confluence for a stronger entry.',
      };
    }
  } else {
    const emaTrending = ema20 < ema50; // falling EMA structure
    const priceBouncing = last.close < last.open && lowerWick < body; // bearish candle

    if ((nearEma20 || nearEma50) && emaTrending && priceBouncing) {
      return {
        scenario: 'C',
        confidence: nearEma20 && emaTrending && priceBouncing ? 'high' : 'medium',
        description:
          `Price is rejecting off the ${nearEma20 ? 'EMA20' : 'EMA50'} in a downtrending structure. ` +
          'Look for confluence with a diagonal trendline or horizontal resistance.',
      };
    }

    const recent20High = Math.max(...candles.slice(-20).map(c => c.high));
    const nearRecentHigh = Math.abs(last.close - recent20High) < atr14 * 0.5;
    if (nearRecentHigh && last.close < recent20High) {
      return {
        scenario: 'C',
        confidence: 'medium',
        description:
          'Price is testing a key horizontal resistance-turned-support level. ' +
          'Look for a trendline confluence for a stronger short entry.',
      };
    }
  }

  // ── Scenario D: Default ───────────────────────────────────────────────────
  return {
    scenario: 'D',
    confidence: 'low',
    description:
      'MSS confirmed with Phase 2 conditions met. ' +
      'No specific pattern detected — review the chart manually for your preferred entry.',
  };
}
