# Product Requirements Document
## MSScan — Crypto Trading Scanner

**Version:** 1.0  
**Date:** June 2026  
**Author:** Darren Melvern
**Status:** Draft

---

## 1. Overview

### 1.1 Product Summary

MSScan is a personal web-based cryptocurrency trading scanner that automates the coin filtering process based on a structured 3-phase trading system. The app scans all USDT trading pairs, identifies coins that have undergone a Market Structure Shift (MSS), validates them against volume and momentum conditions, and labels each qualifying coin with the appropriate entry scenario.

### 1.2 Problem Statement

Manually scanning hundreds of crypto pairs to find coins that meet specific trend reversal, volume, and open interest conditions is time-consuming and error-prone. A solo trader following a rules-based system needs a tool that automates the filtering and surfaces only the most relevant setups — so they can focus on execution rather than discovery.

### 1.3 Goals

- Automate Phase 1 (MSS detection) and Phase 2 (3-condition filter) scanning
- Display qualifying coins with their entry scenario label (A, B, C, or D) in real time
- Provide a clean, fast interface that requires no login or account management
- Reduce time spent on manual chart scanning from hours to minutes

### 1.4 Non-Goals

- This app does not execute trades automatically
- This app does not manage a portfolio or track P&L
- This app does not support multiple users, accounts, or subscriptions
- This app does not provide financial advice

---

## 2. Users

### 2.1 Primary User

**Solo Crypto Trader (yourself)**

- Follows a personal, rules-based trading system with defined entry conditions
- Comfortable reading charts and executing trades manually on an exchange
- Wants automation for the discovery/filtering stage, not the execution stage
- Uses the app on desktop browser during active trading sessions

### 2.2 User Needs

| Need | Priority |
|---|---|
| See coins passing all filters at a glance | Must have |
| Know which entry scenario applies to each coin | Must have |
| Data refreshes automatically without manual action | Must have |
| Ability to tweak filter thresholds | Should have |
| Get alerted when a new coin qualifies | Nice to have |

---

## 3. The Trading System (Source Logic)

The app implements the following 3-phase logic from the trading document:

### Phase 1 — Market Structure Shift (MSS) Detection

Scan all USDT pairs for coins whose trend direction has recently reversed. Two trigger modes:

- **BOS 1 (Aggressive):** Earlier signal, less confirmation
- **BOS 2 (Safe):** More conservative, requires more confirmation

### Phase 2 — Three Mandatory Conditions

All three conditions must pass simultaneously. If any one fails, the coin is excluded.

| Condition | Threshold |
|---|---|
| 24h Volume / Market Cap | > 50% |
| Open Interest (OI) Change | > 20% increase |
| Price Change | 0% – 10% (early move, not extended) |

### Phase 3 — Entry Scenarios

Each qualifying coin is tagged with one of four scenarios based on its chart structure:

| Scenario | Description |
|---|---|
| **A — Deviation** | Fakeout below support followed by reclaim + sideways consolidation |
| **B — Fibo Entry** | Old support flipped to resistance; wait for candle close below 0.5 Fib level on lower TF |
| **C — Trend Fibo Support** | Intersection of diagonal trendline and horizontal support; bonus if Fib level confluent |
| **D — Basic** | MSS confirmed only; no additional filter required; read chart manually |

---

## 4. Features & Requirements

### 4.1 Scanner Dashboard (Core Page)

**FR-01:** Display a live table of all coins that have passed Phase 1 and Phase 2 filters.

**FR-02:** Table columns:
- Coin name and trading pair (e.g. SOL/USDT)
- Current price with 24h % change indicator
- 24h Volume / Market Cap ratio
- Open Interest % change
- Phase 1 status (Pass / Fail)
- Phase 2 status (Pass / Fail)
- Scenario label (A, B, C, D)
- View button linking to chart detail

**FR-03:** Coins that pass Phase 1 but fail Phase 2 should be shown in a dimmed/muted state below the main results — for transparency and debugging.

**FR-04:** Summary metric cards at the top of the page:
- Total coins scanned
- Coins passing Phase 1
- Coins passing Phase 2 (ready to trade)
- Time since last scan refresh

**FR-05:** Filter buttons to narrow results by scenario (All / Scenario A / Scenario B / Scenario C / Scenario D).

**FR-06:** Data auto-refreshes every 2–5 minutes without requiring a page reload.

### 4.2 Coin Detail View

**FR-07:** Clicking "View" on any coin opens a detail panel or page showing:
- Embedded TradingView chart for that pair
- Summary of which Phase 2 conditions it passed and by how much
- Scenario label with a short description of what to look for on the chart
- Key metrics: price, volume, OI, market cap

**FR-08:** The TradingView chart should default to the 4H timeframe (adjustable by the user).

### 4.3 Settings Panel

**FR-09:** Allow the trader to adjust the Phase 2 filter thresholds:
- Volume / Market Cap minimum (default: 50%)
- OI change minimum (default: 20%)
- Price change maximum (default: 10%)

**FR-10:** Allow toggle between BOS 1 (Aggressive) and BOS 2 (Safe) for Phase 1 detection.

**FR-11:** Settings persist in browser local storage — no backend or account required.

### 4.4 Alerts (Nice to Have)

**FR-12:** Browser push notification when a new coin qualifies that wasn't in the previous scan.

**FR-13:** Optional Telegram bot integration — send a message when a new coin qualifies (requires user to provide their own bot token and chat ID).

---

## 5. Data Sources

| Data Type | Source | Notes |
|---|---|---|
| Price, Volume, Market Cap | Binance Public REST API | No API key required for public endpoints |
| Open Interest (OI) | CoinGlass API | Requires API key |
| Candlestick / Chart data | Binance Klines API + TradingView widget | TradingView widget is free for basic embed |
| MSS Detection | Computed in-app | Based on candlestick pattern logic |

---

## 6. Technical Architecture

### 6.1 Stack

| Layer | Technology |
|---|---|
| Frontend | React + TailwindCSS |
| Charts | TradingView Lightweight Charts (embedded widget) |
| Data fetching | Binance REST API + CoinGlass REST API |
| State management | React state / context (no backend needed) |
| Storage | Browser localStorage for settings |
| Hosting | Vercel or Netlify (static deploy) |

### 6.2 Data Flow

```
App loads
   ↓
Fetch all USDT pairs from Binance
   ↓
For each pair: fetch klines (candles) → run Phase 1 MSS logic
   ↓
For passing coins: fetch OI from CoinGlass + Volume/Price from Binance
   ↓
Run Phase 2 filter (Volume, OI, Price conditions)
   ↓
For passing coins: run scenario classifier (A / B / C / D)
   ↓
Render results table → auto-repeat every 2–5 min
```

### 6.3 MSS Detection Logic (Phase 1)

The MSS is detected by analyzing the candlestick structure on the 4H timeframe:

- **BOS 1 (Aggressive):** Price breaks above the most recent lower high
- **BOS 2 (Safe):** Price breaks above the most recent lower high AND a prior swing high is taken

This is computed from the Binance Klines endpoint using the last 50–100 candles per pair.

---

## 7. UX & Design

### 7.1 Design Principles

- **Fast first:** The scanner result should load and render within 5 seconds of app open
- **Signal over noise:** Only show coins that matter; dim or hide failures
- **No clutter:** Single-page layout; no unnecessary navigation
- **Dark/light mode aware:** Use system theme by default

### 7.2 Pages / Sections

| Section | Route |
|---|---|
| Scanner dashboard | `/` |
| Coin detail view | `/coin/:symbol` |
| Settings panel | Slide-over or modal on `/` |

### 7.3 Responsive Behaviour

The app is desktop-first. A mobile-readable layout is a secondary concern but the table should scroll horizontally on small screens rather than break.

---

## 8. Out of Scope (V1)

The following will not be built in version 1:

- User authentication or accounts
- Portfolio tracking or trade journaling
- Backtesting of the system's historical performance
- Support for non-USDT pairs (BTC pairs, ETH pairs)
- Support for spot-only coins (futures/OI data required)
- Multi-exchange support (Binance only for V1)

---

## 9. Milestones

| Milestone | Deliverable | Est. Effort |
|---|---|---|
| M1 — UI Shell | Layout, navbar, scanner table skeleton with mock data | 1–2 days |
| M2 — Live Data | Binance + CoinGlass integration; real-time price/volume/OI table | 2–3 days |
| M3 — Phase 2 Filter | Apply the 3 conditions and show pass/fail per coin | 1–2 days |
| M4 — Phase 1 MSS | Candlestick-based MSS detection logic | 3–5 days |
| M5 — Scenario Tagging | Label each passing coin with scenario A/B/C/D | 2–3 days |
| M6 — Coin Detail | TradingView chart embed + detail panel per coin | 1–2 days |
| M7 — Settings + Polish | Threshold controls, auto-refresh, UI polish | 1–2 days |

**Total estimated effort:** ~2–3 weeks solo

---

## 10. Risks & Considerations

| Risk | Impact | Mitigation |
|---|---|---|
| CoinGlass API rate limits | OI data may be throttled for 300+ coins | Batch requests; cache OI data for 5 min |
| MSS logic accuracy | False positives/negatives in Phase 1 | Allow toggle between BOS 1 and BOS 2; manually verify on chart |
| Binance API latency | Slow load time if scanning 300+ pairs sequentially | Use concurrent requests (Promise.all with batching) |
| TradingView embed restrictions | Free embed may have limitations | Test embed behaviour early in M6 |

---

*Document ends. Version 1.0 — subject to revision.*
