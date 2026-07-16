# MSScan — Crypto Trading Scanner

A web-based scanner that filters Binance USDT futures pairs through a 3-phase trading system: Market Structure Shift (MSS) detection, a three-condition filter (volume/market-cap, open interest, price change), and entry-scenario tagging (A/B/C/D).

Runs entirely in the browser. No backend, no login, no account.

See [MSScan_PRD.md](MSScan_PRD.md) for the full product spec and trading logic.

## Requirements

| | |
|---|---|
| **Node.js** | 18 or newer (developed on v24) |
| **npm** | Comes with Node (developed on v11) |
| **Browser** | Any modern browser |
| **API keys** | None — see [Data sources](#data-sources) |

Check what you have:

```bash
node --version
npm --version
```

If you need Node, get it from [nodejs.org](https://nodejs.org/).

> **Note:** There is no `requirements.txt` — this is a Node project, not Python. Dependencies live in `package.json`, and `package-lock.json` pins exact versions. `npm install` reads both.

## Running it

**1. Install dependencies** (first time only)

```bash
npm install
```

**2. Start the dev server**

```bash
npm run dev
```

The app opens automatically at **http://localhost:3000**. Edits to files in `src/` hot-reload in the browser.

To stop the server, press `Ctrl+C` in the terminal.

## Other commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server on port 3000 with hot reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally to check a production build |

> `npm run lint` is listed in `package.json` but does not currently work — ESLint isn't installed and there's no config file. Either remove the script or run `npm i -D eslint` and add a config.

## Data sources

All market data comes from **Binance's public futures API** (`fapi.binance.com`) — prices, volume, klines, funding rates, and open interest. These are public endpoints that need **no API key**, which is why the app runs with zero configuration.

The Settings panel has a CoinGlass API key field, but nothing reads it — open interest is fetched from Binance directly. You can leave it blank.

Charts are embedded TradingView widgets.

## Configuration

Everything is adjustable in the **Settings** panel in the app, and persists to browser localStorage under the key `msscan-settings`. Nothing is written to disk or sent anywhere.

Defaults that matter:

| Setting | Default |
|---|---|
| Volume / Market Cap minimum | 50% |
| OI change minimum | 20% |
| Price change maximum | 10% |
| MSS mode | Aggressive (BOS 1) |
| Auto-refresh | Every 3 minutes |

To reset to defaults, use the reset button in Settings, or clear the `msscan-settings` key from localStorage.

## Project structure

```
src/
  components/    UI — Dashboard, CoinDetail, Settings, shared ui/
  lib/           Core logic — binance, mss, phase2, scenarios, scanner
  hooks/         useScanner — drives the scan loop
  store/         Zustand stores — scanner state, settings (persisted)
  pages/         Dashboard (/) and CoinDetail (/coin/:symbol)
  types/         Shared TypeScript types
```

**Stack:** React 18, TypeScript, Vite 6, TailwindCSS, Zustand, React Router, TanStack Query.

## Troubleshooting

**Port 3000 already in use** — stop whatever is using it, or change `server.port` in `vite.config.ts`.

**Empty scanner table** — the scan may still be running; it fetches klines for every USDT futures pair and takes a moment on first load. If it stays empty, check the browser console for Binance API errors (rate limiting or region blocks are the usual cause).

**Build fails on type errors** — `npm run build` runs `tsc -b` first, so it fails on any type error. `npm run dev` doesn't type-check, so it can run fine while the build breaks.

## Disclaimer

This is a personal tool for discovery and filtering. It does not execute trades and is not financial advice. Verify every setup on the chart before acting on it.
