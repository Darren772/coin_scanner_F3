import type { BinanceTicker, BinanceOI, BinanceOIHist, Candle } from '../types';

const FAPI_BASE = 'https://fapi.binance.com';

// ─── Rate limiter ─────────────────────────────────────────────────────────────
// Binance allows ~1200 weight/min on futures. We'll stay well under.
class RateLimiter {
  private queue: (() => Promise<void>)[] = [];
  private running = 0;
  private readonly maxConcurrent: number;
  private readonly delayMs: number;

  constructor(maxConcurrent = 10, delayMs = 100) {
    this.maxConcurrent = maxConcurrent;
    this.delayMs = delayMs;
  }

  async add<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await fn();
          resolve(result);
        } catch (e) {
          reject(e);
        }
      });
      this.drain();
    });
  }

  private async drain() {
    if (this.running >= this.maxConcurrent || this.queue.length === 0) return;
    this.running++;
    const task = this.queue.shift()!;
    await task();
    await sleep(this.delayMs);
    this.running--;
    this.drain();
  }
}

const limiter = new RateLimiter(8, 120);

function sleep(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

async function fetchJson<T>(url: string, retries = 2): Promise<T> {
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url);
      if (res.status === 429) {
        // Rate limited — back off
        await sleep(2000 * (i + 1));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
      return res.json() as Promise<T>;
    } catch (e) {
      if (i === retries) throw e;
      await sleep(500 * (i + 1));
    }
  }
  throw new Error(`Failed after ${retries} retries: ${url}`);
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** Return all active USDT perpetual futures symbols */
export async function getUsdtFutureSymbols(): Promise<string[]> {
  const data = await fetchJson<{ symbols: { symbol: string; contractType: string; quoteAsset: string; status: string }[] }>(
    `${FAPI_BASE}/fapi/v1/exchangeInfo`
  );
  return data.symbols
    .filter(s => s.quoteAsset === 'USDT' && s.contractType === 'PERPETUAL' && s.status === 'TRADING')
    .map(s => s.symbol);
}

/** Return 24h ticker for all symbols (single request) */
export async function getAllTickers(): Promise<Map<string, BinanceTicker>> {
  const data = await fetchJson<BinanceTicker[]>(`${FAPI_BASE}/fapi/v1/ticker/24hr`);
  const map = new Map<string, BinanceTicker>();
  for (const t of data) map.set(t.symbol, t);
  return map;
}

export interface BinancePremiumIndex {
  symbol: string;
  lastFundingRate: string;
}

/** Return current funding rates for all symbols (single request) */
export async function getAllFundingRates(): Promise<Map<string, number>> {
  const data = await fetchJson<BinancePremiumIndex[]>(`${FAPI_BASE}/fapi/v1/premiumIndex`);
  const map = new Map<string, number>();
  for (const item of data) {
    map.set(item.symbol, parseFloat(item.lastFundingRate));
  }
  return map;
}

/** Return klines for a single symbol */
export async function getKlines(symbol: string, limit = 100, interval = '4h'): Promise<Candle[]> {
  return limiter.add(async () => {
    const raw = await fetchJson<[number, string, string, string, string, string, number, ...unknown[]][]>(
      `${FAPI_BASE}/fapi/v1/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`
    );
    return raw.map(k => ({
      time: k[0],
      open: parseFloat(k[1]),
      high: parseFloat(k[2]),
      low: parseFloat(k[3]),
      close: parseFloat(k[4]),
      volume: parseFloat(k[5]),
    }));
  });
}

/** Return current open interest for a symbol */
export async function getOpenInterest(symbol: string): Promise<BinanceOI | null> {
  return limiter.add(async () => {
    try {
      return await fetchJson<BinanceOI>(`${FAPI_BASE}/fapi/v1/openInterest?symbol=${symbol}`);
    } catch {
      return null;
    }
  });
}

/** Return OI history to calculate % change */
export async function getOIHistory(symbol: string, period = '1h', limit = 25): Promise<BinanceOIHist[]> {
  return limiter.add(async () => {
    try {
      return await fetchJson<BinanceOIHist[]>(
        `${FAPI_BASE}/futures/data/openInterestHist?symbol=${symbol}&period=${period}&limit=${limit}`
      );
    } catch {
      return [];
    }
  });
}

/** Batch-fetch klines for multiple symbols with concurrency control */
export async function batchGetKlines(
  symbols: string[],
  limit = 100,
  interval = '4h',
  onProgress?: (done: number, total: number) => void
): Promise<Map<string, Candle[]>> {
  const result = new Map<string, Candle[]>();
  let done = 0;

  await Promise.all(
    symbols.map(async symbol => {
      try {
        const candles = await getKlines(symbol, limit, interval);
        result.set(symbol, candles);
      } catch {
        // skip broken symbols
      }
      done++;
      onProgress?.(done, symbols.length);
    })
  );

  return result;
}

/** Batch-fetch OI data for multiple symbols */
export async function batchGetOI(
  symbols: string[],
  onProgress?: (done: number, total: number) => void
): Promise<Map<string, { current: number; hist: BinanceOIHist[] }>> {
  const result = new Map<string, { current: number; hist: BinanceOIHist[] }>();
  let done = 0;

  await Promise.all(
    symbols.map(async symbol => {
      try {
        const [oi, hist] = await Promise.all([
          getOpenInterest(symbol),
          getOIHistory(symbol),
        ]);
        if (oi) {
          result.set(symbol, {
            current: parseFloat(oi.openInterest),
            hist,
          });
        }
      } catch {
        // skip
      }
      done++;
      onProgress?.(done, symbols.length);
    })
  );

  return result;
}
