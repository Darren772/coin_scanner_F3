import type { Candle, MSSResult, BOSMode, TradeDirection } from '../types';

const DEFAULT_SWING_WINDOW = 5; // fallback when no setting is provided

// ─── Swing point detection ────────────────────────────────────────────────────

function isSwingHigh(candles: Candle[], i: number, window = DEFAULT_SWING_WINDOW): boolean {
  const high = candles[i].high;
  for (let j = Math.max(0, i - window); j <= Math.min(candles.length - 1, i + window); j++) {
    if (j === i) continue;
    if (candles[j].high > high) return false; // strict: equal highs are still valid
  }
  return true;
}

function isSwingLow(candles: Candle[], i: number, window = DEFAULT_SWING_WINDOW): boolean {
  const low = candles[i].low;
  for (let j = Math.max(0, i - window); j <= Math.min(candles.length - 1, i + window); j++) {
    if (j === i) continue;
    if (candles[j].low < low) return false; // strict: equal lows are still valid
  }
  return true;
}

interface SwingPoint {
  index: number;
  price: number;
  type: 'high' | 'low';
}

function getSwingPoints(candles: Candle[], window = DEFAULT_SWING_WINDOW): SwingPoint[] {
  const points: SwingPoint[] = [];
  // Only check up to the second-to-last swing window so both sides are confirmed
  for (let i = window; i < candles.length - window; i++) {
    if (isSwingHigh(candles, i, window)) {
      points.push({ index: i, price: candles[i].high, type: 'high' });
    } else if (isSwingLow(candles, i, window)) {
      points.push({ index: i, price: candles[i].low, type: 'low' });
    }
  }
  return points;
}

// ─── Downtrend detection ──────────────────────────────────────────────────────

/**
 * Checks if the swing points form a sequence of lower highs + lower lows (for long)
 * or higher highs + higher lows (for short).
 * Returns the price level of the BOS if found, else null.
 */
function getMostRecentTrendBOSLevel(swings: SwingPoint[], direction: TradeDirection): number | null {
  // Need at least 2 highs and 2 lows
  const highs = swings.filter(s => s.type === 'high');
  const lows = swings.filter(s => s.type === 'low');
  if (highs.length < 2 || lows.length < 2) return null;

  if (direction === 'long') {
    // Look for downtrend (lower highs, lower lows) leading into a bullish BOS
    const lastHigh = highs[highs.length - 1];
    const prevHigh = highs[highs.length - 2];
    if (lastHigh.price >= prevHigh.price) return null; // no lower high

    const lastLow = lows[lows.length - 1];
    const prevLow = lows[lows.length - 2];
    if (lastLow.price >= prevLow.price) return null; // no lower low

    return lastHigh.price; // BOS level is the last swing high
  } else {
    // Look for uptrend (higher highs, higher lows) leading into a bearish BOS
    const lastHigh = highs[highs.length - 1];
    const prevHigh = highs[highs.length - 2];
    if (lastHigh.price <= prevHigh.price) return null; // no higher high

    const lastLow = lows[lows.length - 1];
    const prevLow = lows[lows.length - 2];
    if (lastLow.price <= prevLow.price) return null; // no higher low

    return lastLow.price; // BOS level is the last swing low
  }
}

// ─── BOS Detection ────────────────────────────────────────────────────────────

/**
 * BOS 1 (Aggressive): The most recent candle closes past the BOS level.
 */
function detectBOS1(candles: Candle[], swings: SwingPoint[], bosLevel: number, direction: TradeDirection): number | null {
  if (direction === 'long') {
    const lastHighIdx = swings.filter(s => s.type === 'high').slice(-1)[0]?.index ?? 0;
    for (let i = lastHighIdx + 1; i < candles.length; i++) {
      if (candles[i].close > bosLevel) return i;
    }
  } else {
    const lastLowIdx = swings.filter(s => s.type === 'low').slice(-1)[0]?.index ?? 0;
    for (let i = lastLowIdx + 1; i < candles.length; i++) {
      if (candles[i].close < bosLevel) return i;
    }
  }
  return null;
}

/**
 * BOS 2 (Safe): BOS 1 + price also takes out a prior structural swing point.
 */
function detectBOS2(candles: Candle[], swings: SwingPoint[], bos1CandleIdx: number, direction: TradeDirection): boolean {
  if (direction === 'long') {
    const highs = swings.filter(s => s.type === 'high');
    if (highs.length < 2) return false;
    const priorHigh = highs[highs.length - 2].price;
    for (let i = bos1CandleIdx; i < candles.length; i++) {
      if (candles[i].high > priorHigh) return true;
    }
  } else {
    const lows = swings.filter(s => s.type === 'low');
    if (lows.length < 2) return false;
    const priorLow = lows[lows.length - 2].price;
    for (let i = bos1CandleIdx; i < candles.length; i++) {
      if (candles[i].low < priorLow) return true;
    }
  }
  return false;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Run MSS (Market Structure Shift) detection on a set of 4H candles.
 *
 * @param candles   Last 100 4H candles for the symbol (oldest → newest)
 * @param bosMode   'aggressive' = BOS 1 only; 'safe' = requires BOS 2 confirmation
 * @param direction 'long' or 'short'
 */
export function detectMSS(
  candles: Candle[],
  bosMode: BOSMode,
  direction: TradeDirection = 'long',
  swingWindow: number = DEFAULT_SWING_WINDOW
): MSSResult {
  const noDetect: MSSResult = { detected: false, bosMode, breakLevel: null, mssCandle: null, confluence1HPass: null };

  if (candles.length < swingWindow * 2 + 2) return noDetect;

  const swings = getSwingPoints(candles, swingWindow);
  const bosLevel = getMostRecentTrendBOSLevel(swings, direction);
  if (bosLevel === null) return noDetect;

  const bos1Idx = detectBOS1(candles, swings, bosLevel, direction);
  if (bos1Idx === null) return noDetect;

  if (bosMode === 'safe') {
    const bos2 = detectBOS2(candles, swings, bos1Idx, direction);
    if (!bos2) return noDetect;
  }

  return {
    detected: true,
    bosMode,
    breakLevel: bosLevel,
    mssCandle: bos1Idx,
    confluence1HPass: null,
  };
}

/**
 * Check 1H timeframe confluence.
 * Long: returns true if the most recent close is above the 1H EMA50.
 * Short: returns true if the most recent close is below the 1H EMA50.
 */
export function check1HConfluence(candles1H: Candle[], direction: TradeDirection = 'long'): boolean {
  if (candles1H.length < 50) return false;
  const ema50 = ema(candles1H, 50);
  const lastClose = candles1H[candles1H.length - 1].close;
  return direction === 'long' ? lastClose > ema50 : lastClose < ema50;
}

// ─── Helpers for scenario detection ──────────────────────────────────────────

/** Get the most recent N-candle low */
export function recentLow(candles: Candle[], n = 20): number {
  return Math.min(...candles.slice(-n).map(c => c.low));
}

/** Get the most recent N-candle high */
export function recentHigh(candles: Candle[], n = 20): number {
  return Math.max(...candles.slice(-n).map(c => c.high));
}

/** EMA calculation */
export function ema(candles: Candle[], period: number): number {
  if (candles.length < period) return candles[candles.length - 1].close;
  const k = 2 / (period + 1);
  let val = candles[0].close;
  for (let i = 1; i < candles.length; i++) {
    val = candles[i].close * k + val * (1 - k);
  }
  return val;
}

/** ATR (Average True Range) for N periods */
export function atr(candles: Candle[], period = 14): number {
  if (candles.length < period + 1) return 0;
  const trs: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const tr = Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - candles[i - 1].close),
      Math.abs(candles[i].low - candles[i - 1].close)
    );
    trs.push(tr);
  }
  const slice = trs.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / slice.length;
}
