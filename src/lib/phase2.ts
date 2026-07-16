import type { Phase2Result, Settings } from '../types';

/**
 * Apply Phase 2 three-condition filter to a coin.
 *
 * @param volume24hUsdt   24-hour trading volume in USDT
 * @param marketCap       Market cap in USD (null = unknown)
 * @param oiChangePct     Open interest % change as decimal (e.g. 0.25 = 25%)
 * @param priceChangePct  24h price change % as decimal (e.g. 0.05 = 5%)
 * @param settings        User-defined thresholds
 */
export function runPhase2(
  volume24hUsdt: number,
  marketCap: number | null,
  oiChangePct: number | null,
  priceChangePct: number,
  fundingRate: number | null,
  settings: Pick<Settings, 'volumeToMcMin' | 'oiChangeMin' | 'priceChangeMax' | 'priceChangeMin' | 'maxFundingRateAbs' | 'tradeDirection'>
): Phase2Result {
  // ── Condition 1: Volume / Market Cap ───────────────────────────────────────
  const volumeToMcRatio = marketCap && marketCap > 0 ? volume24hUsdt / marketCap : null;
  const volumeToMcPass = volumeToMcRatio !== null
    ? volumeToMcRatio >= settings.volumeToMcMin
    : false; // unknown market cap = fail (conservative)

  // ── Condition 2: OI Change ────────────────────────────────────────────────
  // oiChangeMin can be negative in short mode (e.g. -0.20 = OI dropped 20%)
  const oiChangePass = oiChangePct !== null
    ? oiChangePct >= settings.oiChangeMin
    : false;

  // ── Condition 3: Price Change in acceptable range ─────────────────────────
  // Long mode:  price must be in [priceChangeMin, priceChangeMax]  (positive move)
  // Short mode: price must be in [-priceChangeMax, -priceChangeMin] (negative move)
  const pc = priceChangePct / 100; // convert from percentage points to decimal
  let priceChangePass: boolean;
  if (settings.tradeDirection === 'short') {
    // For shorts we want price going down: pc between -max and -min
    priceChangePass = pc <= -settings.priceChangeMin && pc >= -settings.priceChangeMax;
  } else {
    priceChangePass = pc >= settings.priceChangeMin && pc <= settings.priceChangeMax;
  }

  // ── Condition 4: Funding Rate Filter ───────────────────────────────────────
  // Long:  fail if funding is too positive (longs pay too much)
  // Short: fail if funding is too negative (shorts pay too much — longs getting paid means bad for shorts)
  //        positive funding is GOOD for shorts (longs pay you), so don't penalize it
  const fundingRatePass = fundingRate !== null
    ? settings.tradeDirection === 'short'
      ? fundingRate >= -settings.maxFundingRateAbs  // only fail if deeply negative
      : fundingRate <= settings.maxFundingRateAbs   // only fail if too positive
    : true;

  const pass = volumeToMcPass && oiChangePass && priceChangePass && fundingRatePass;

  return {
    pass,
    volumeToMcRatio,
    volumeToMcPass,
    oiChangePct,
    oiChangePass,
    priceChangePct,
    priceChangePass,
    fundingRatePass,
  };
}

/**
 * Calculate OI % change from historical data.
 * Returns a decimal (e.g. 0.25 = 25% increase) or null if insufficient data.
 */
export function calcOIChangePct(
  histValues: { sumOpenInterest: string; timestamp: number }[],
  currentOI: number
): number | null {
  if (histValues.length < 2) return null;
  // Sort ascending by time
  const sorted = [...histValues].sort((a, b) => a.timestamp - b.timestamp);
  const oldest = parseFloat(sorted[0].sumOpenInterest);
  if (oldest === 0) return null;
  return (currentOI - oldest) / oldest;
}
