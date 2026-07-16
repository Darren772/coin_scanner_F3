const COINGECKO_BASE = 'https://api.coingecko.com/api/v3';

// Cache for 5 minutes
let mcCache: Map<string, number> | null = null;
let mcCacheTime = 0;
const MC_TTL = 5 * 60 * 1000;

interface CoinGeckoMarket {
  id: string;
  symbol: string;
  market_cap: number;
}

/**
 * Returns a map of uppercase ticker symbol → market cap (USD).
 * Fetches the top 500 coins by market cap (2 pages × 250).
 * Results are cached for 5 minutes.
 */
export async function getMarketCaps(): Promise<Map<string, number>> {
  const now = Date.now();
  if (mcCache && now - mcCacheTime < MC_TTL) return mcCache;

  // Fetch pages sequentially to avoid CoinGecko free-tier rate limits (429).
  // 4 pages × 250 = 1000 coins covers all Binance USDT futures pairs.
  const pages: CoinGeckoMarket[][] = [];
  for (let page = 1; page <= 4; page++) {
    const result = await fetchPage(page);
    pages.push(result);
    if (page < 4) await sleep(1100); // stay under 1 req/sec limit
  }

  const map = new Map<string, number>();
  for (const coins of pages) {
    for (const coin of coins) {
      if (coin.market_cap > 0) {
        map.set(coin.symbol.toUpperCase(), coin.market_cap);
      }
    }
  }

  mcCache = map;
  mcCacheTime = now;
  return map;
}

function sleep(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

async function fetchPage(page: number): Promise<CoinGeckoMarket[]> {
  const url =
    `${COINGECKO_BASE}/coins/markets` +
    `?vs_currency=usd&order=market_cap_desc&per_page=250&page=${page}` +
    `&sparkline=false&price_change_percentage=24h`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url);
      if (res.status === 429) {
        // Rate limited — back off and retry
        await sleep(2000 * (attempt + 1));
        continue;
      }
      if (!res.ok) return [];
      return res.json() as Promise<CoinGeckoMarket[]>;
    } catch {
      if (attempt === 2) return [];
      await sleep(500);
    }
  }
  return [];
}

/** Extract base asset ticker from a Binance futures symbol e.g. "BTCUSDT" → "BTC" */
export function baseAsset(symbol: string): string {
  return symbol.replace(/USDT$/, '');
}
