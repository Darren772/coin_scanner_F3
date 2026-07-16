import type { CoinResult, Settings, Candle } from '../types';
import { getUsdtFutureSymbols, getAllTickers, getKlines, getOpenInterest, getOIHistory, getAllFundingRates } from './binance';
import { getMarketCaps, baseAsset } from './coingecko';
import { detectMSS, check1HConfluence } from './mss';
import { runPhase2, calcOIChangePct } from './phase2';
import { classifyScenario } from './scenarios';

export interface ScanProgress {
  stage: 'init' | 'tickers' | 'marketcaps' | 'phase1' | 'phase2' | 'done';
  scanned: number;
  total: number;
  phase1Passes: number;
  phase2Passes: number;
  results: CoinResult[];
}

export type ProgressCallback = (progress: ScanProgress) => void;

/**
 * Full scan pipeline. Calls onProgress as results come in so the UI
 * can render progressively.
 */
export async function runFullScan(
  settings: Settings,
  onProgress: ProgressCallback,
  signal?: AbortSignal
): Promise<CoinResult[]> {
  const emit = (p: Partial<ScanProgress>, state: ScanProgress) => {
    Object.assign(state, p);
    onProgress({ ...state });
  };

  const state: ScanProgress = {
    stage: 'init',
    scanned: 0,
    total: 0,
    phase1Passes: 0,
    phase2Passes: 0,
    results: [],
  };

  onProgress({ ...state });

  if (signal?.aborted) return [];

  // ── Step 1: Get all symbols ───────────────────────────────────────────────
  emit({ stage: 'init' }, state);
  const symbols = await getUsdtFutureSymbols();
  emit({ total: symbols.length }, state);

  if (signal?.aborted) return [];

  // ── Step 2: Get all 24h tickers (single batch request) ───────────────────
  emit({ stage: 'tickers' }, state);
  const tickers = await getAllTickers();

  if (signal?.aborted) return [];

  // ── Step 3: Get market caps from CoinGecko ────────────────────────────────
  emit({ stage: 'marketcaps' }, state);
  const marketCaps = await getMarketCaps();

  if (signal?.aborted) return [];

  // Fetch all funding rates from Binance
  const fundingRates = await getAllFundingRates();

  // ── Step 4: Phase 1 — MSS detection (batch klines) ───────────────────────
  emit({ stage: 'phase1' }, state);

  const phase1Results: CoinResult[] = [];
  // BUG-03 FIX: Cache candles from Phase 1 to avoid redundant re-fetch in Phase 2
  const candlesCache = new Map<string, Candle[]>();
  const BATCH_SIZE = 15;

  for (let i = 0; i < symbols.length; i += BATCH_SIZE) {
    if (signal?.aborted) return state.results;

    const batch = symbols.slice(i, i + BATCH_SIZE);

    await Promise.all(
      batch.map(async symbol => {
        try {
          const ticker = tickers.get(symbol);
          if (!ticker) return;

          const priceChangePct = parseFloat(ticker.priceChangePercent);

          // Quick Phase 2 price check before fetching klines (saves API calls)
          const pc = priceChangePct / 100;
          if (settings.tradeDirection === 'short') {
            // Short: price must be falling within window [-max, -min]
            if (pc > -settings.priceChangeMin || pc < -settings.priceChangeMax) {
              state.scanned++;
              return;
            }
          } else {
            // Long: price must be rising within window [min, max]
            if (pc < settings.priceChangeMin || pc > settings.priceChangeMax) {
              state.scanned++;
              return;
            }
          }

          const candles = await getKlines(symbol, 100);
          candlesCache.set(symbol, candles); // cache for Phase 2 reuse
          if (candles.length < 20) {
            state.scanned++;
            return;
          }

          const mss = detectMSS(candles, settings.bosMode, settings.tradeDirection, settings.swingWindow);
          const passed4H = mss.detected;

          if (passed4H && settings.require1HConfluence) {
            const candles1H = await getKlines(symbol, 100, '1h');
            const pass1H = check1HConfluence(candles1H, settings.tradeDirection);
            mss.confluence1HPass = pass1H;
            if (!pass1H) {
              mss.detected = false; // fail Phase 1 overall
            }
          }

          state.scanned++;
          state.phase1Passes += mss.detected ? 1 : 0;

          const base = baseAsset(symbol);
          const price = parseFloat(ticker.lastPrice);
          const volume24hUsdt = parseFloat(ticker.quoteVolume);
          const marketCap = marketCaps.get(base) ?? null;
          const fundingRate = fundingRates.get(symbol) ?? null;

          const result: CoinResult = {
            symbol,
            baseAsset: base,
            price,
            priceChangePct,
            volume24hUsdt,
            marketCap,
            openInterest: null,
            oiChangePct: null,
            fundingRate,
            phase1: mss,
            phase2: {
              pass: false,
              volumeToMcRatio: null,
              volumeToMcPass: false,
              oiChangePct: null,
              oiChangePass: false,
              priceChangePct,
              priceChangePass: false,
              fundingRatePass: false,
            },
            scenario: null,
            passesAll: false,
            scannedAt: Date.now(),
          };

          if (passed4H) {
            phase1Results.push(result);
            // Immediately surface phase-1 passes in the table (phase2 will update later)
            state.results = [
              ...phase1Results,
              ...state.results.filter(r => !phase1Results.some(p => p.symbol === r.symbol)),
            ];
          }

          // Emit progress update
          onProgress({ ...state });
        } catch {
          state.scanned++;
        }
      })
    );
    onProgress({ ...state });
  }

  if (signal?.aborted) return state.results;

  // ── Step 5: Phase 2 — OI + volume filter for Phase 1 passes ──────────────
  emit({ stage: 'phase2' }, state);

  const finalResults: CoinResult[] = [];

  for (let i = 0; i < phase1Results.length; i += BATCH_SIZE) {
    if (signal?.aborted) return state.results;

    const batch = phase1Results.slice(i, i + BATCH_SIZE);

    await Promise.all(
      batch.map(async coinResult => {
        try {
          const [oi, oiHist] = await Promise.all([
            getOpenInterest(coinResult.symbol),
            getOIHistory(coinResult.symbol, settings.oiLookbackPeriod, settings.oiLookbackLimit),
          ]);

          const currentOI = oi ? parseFloat(oi.openInterest) * coinResult.price : null;
          const oiChangePct = currentOI !== null ? calcOIChangePct(oiHist, parseFloat(oi!.openInterest)) : null;

          coinResult.openInterest = currentOI;
          coinResult.oiChangePct = oiChangePct;

          const phase2 = runPhase2(
            coinResult.volume24hUsdt,
            coinResult.marketCap,
            oiChangePct,
            coinResult.priceChangePct,
            coinResult.fundingRate,
            settings
          );

          coinResult.phase2 = phase2;

          if (coinResult.phase1.detected && phase2.pass) {
            // BUG-03 FIX: Use cached candles instead of re-fetching
            const candles = candlesCache.get(coinResult.symbol) ?? await getKlines(coinResult.symbol, 100);
            coinResult.scenario = classifyScenario(candles, coinResult.phase1, settings.tradeDirection);
            coinResult.passesAll = true;
            state.phase2Passes++;
          }

          finalResults.push(coinResult);
          state.results = [
            ...finalResults.filter(r => r.passesAll),
            ...finalResults.filter(r => !r.passesAll),
          ];
          onProgress({ ...state });
        } catch {
          finalResults.push(coinResult);
        }
      })
    );
  }

  emit({ stage: 'done', results: state.results }, state);
  return state.results;
}
