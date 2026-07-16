// ─── Binance Raw Types ────────────────────────────────────────────────────────

export interface BinanceTicker {
  symbol: string;
  priceChangePercent: string;
  lastPrice: string;
  quoteVolume: string; // 24h USDT volume
  volume: string;      // 24h base asset volume
}

export interface BinanceKline {
  openTime: number;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  closeTime: number;
}

export interface BinanceOI {
  symbol: string;
  openInterest: string;
  time: number;
}

export interface BinanceOIHist {
  symbol: string;
  sumOpenInterest: string;
  sumOpenInterestValue: string;
  timestamp: number;
}

// ─── Candle (normalized) ──────────────────────────────────────────────────────

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// ─── MSS Result ───────────────────────────────────────────────────────────────

export type BOSMode = 'aggressive' | 'safe';

export interface MSSResult {
  detected: boolean;
  bosMode: BOSMode;
  breakLevel: number | null;      // price level of the broken swing high
  mssCandle: number | null;       // index of the candle that triggered BOS
  confluence1HPass: boolean | null; // null if not checked/required
}

// ─── Phase 2 Result ───────────────────────────────────────────────────────────

export interface Phase2Result {
  pass: boolean;
  volumeToMcRatio: number | null;    // 24h vol / market cap
  volumeToMcPass: boolean;
  oiChangePct: number | null;        // OI % change
  oiChangePass: boolean;
  priceChangePct: number;            // 24h price change %
  priceChangePass: boolean;
  fundingRatePass: boolean;
}

// ─── Scenario ─────────────────────────────────────────────────────────────────

export type Scenario = 'A' | 'B' | 'C' | 'D';

export interface ScenarioResult {
  scenario: Scenario;
  confidence: 'high' | 'medium' | 'low';
  description: string;
}

// ─── Coin Result (full pipeline) ──────────────────────────────────────────────

export type ScanStatus = 'pending' | 'scanning' | 'done' | 'error';

export interface CoinResult {
  symbol: string;           // e.g. "BTCUSDT"
  baseAsset: string;        // e.g. "BTC"
  price: number;
  priceChangePct: number;
  volume24hUsdt: number;
  marketCap: number | null;
  openInterest: number | null;
  oiChangePct: number | null;
  fundingRate: number | null;
  phase1: MSSResult;
  phase2: Phase2Result;
  scenario: ScenarioResult | null;
  passesAll: boolean;
  scannedAt: number;
}

// ─── Scanner State ────────────────────────────────────────────────────────────

export interface ScannerState {
  status: 'idle' | 'scanning' | 'done' | 'error';
  progress: number;          // 0–100
  totalPairs: number;
  scannedPairs: number;
  phase1Passes: number;
  phase2Passes: number;
  results: CoinResult[];
  lastScanAt: number | null;
  error: string | null;
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export type TradeDirection = 'long' | 'short';

export interface Settings {
  bosMode: BOSMode;
  tradeDirection: TradeDirection; // 'long' = bullish MSS, 'short' = bearish MSS
  volumeToMcMin: number;     // default 0.50 (50%)
  oiChangeMin: number;       // default 0.20 (20%); can be negative for short mode
  priceChangeMax: number;    // default 0.10 (10%); upper bound of price change window
  priceChangeMin: number;    // default 0.00 (0%); lower bound of price change window
  autoRefreshMin: number;    // default 3 minutes
  require1HConfluence: boolean; // default false
  coinglaassApiKey: string;  // optional
  telegramBotToken: string;  // optional
  telegramChatId: string;    // optional
  oiLookbackPeriod: string;
  oiLookbackLimit: number;
  maxFundingRateAbs: number;
  swingWindow: number;       // default 5; candles on each side to confirm a swing point
}

export type ScenarioFilter = 'all' | 'A' | 'B' | 'C' | 'D';
