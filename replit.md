# Workspace

## Overview

Trading Analytics Platform — a professional dark-mode fintech terminal with AI signals, multi-asset charts, backtesting, and performance analytics.

pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, Tailwind CSS, Recharts, Framer Motion

## Artifacts

### `artifacts/trading-platform` — React + Vite (served at `/`)

Main web application branded **Code6ixai Pro Suite · 3.0** (violet/amber, `#04060f` bg).

Pages:
- **Dashboard** (`/`) — Real Deriv account balance/win rate/P&L; live Volatility Market watchlist; AI signals generated from tick momentum; recent trade history
- **Markets** (`/markets`) — ⚡ Volatility tab with real Deriv ticks + area chart; Crypto/Stocks/Forex/Commodities tabs with REST price data
- **AI Signals** (`/signals`) — Signal feed with buy/sell/hold/alert cards
- **Backtesting** (`/backtest`) — Run strategy backtests, view equity curves
- **Performance** (`/performance`) — PnL, Sharpe, Sortino, drawdown metrics
- **Live Trading** (`/deriv`) — Deriv WebSocket trading terminal with 9 active strategies:
  - **Fusion** — CALL/PUT with configurable ±barrier offset (offset or absolute), AI-powered
  - **SnipeX** — Precision digit targeting with animated digit board + mini price chart
  - **EdgeX** — Over/Under digit threshold with tick-based signals
  - **DigitX** — Even/Odd + Matches/Differs digit contracts with signal overlay
  - **AccuX** — Accumulator contracts (0.01–0.05% growth rate)
  - **RiseX** — Rise/Fall batch trading with configurable interval and stop controls
  - **NexusBot** — ONETOUCH/NOTOUCH with live absolute barrier targeting
  - **ShieldX** — Simultaneous CALL+PUT hedge with recovery mode (doubles stake after loss)
  - **ScalpX** — High-frequency batch digit scalping (up to 10 trades, configurable gap)

All strategies include: live mini SVG price chart, session P&L risk limits ($10 default), real Deriv account support (live + demo), toast trade notifications.

`useDerivWS` hook: WebSocket connection to `wss://ws.derivws.com/websockets/v3?app_id=1089`; auto-authorizes with DERIV_API_TOKEN/DERIV_DEMO_TOKEN; ping every 25s; 3s auto-reconnect; stores `ticks`, `priceHistory` (200 entries), `tickHistory` (500), `openContracts`, `recentTrades`, `balance`.

Known pre-existing TS errors (do not fix unless asked): Backtest.tsx, Performance.tsx, Signals.tsx (missing generated hooks in api-client-react).

### `artifacts/api-server` — Express 5 API (served at `/api`)

Routes:
- `GET /api/markets` — List all assets
- `GET /api/markets/:symbol/price` — Live price data
- `GET /api/markets/:symbol/history` — OHLCV candle history
- `GET /api/signals` — AI trading signals
- `GET /api/signals/:id` — Single signal
- `GET /api/dashboard` + `PUT /api/dashboard` — Dashboard config
- `POST /api/backtest` + `GET /api/backtest` — Run/list backtests
- `GET /api/performance` — Portfolio metrics
- `GET /api/performance/portfolio` — Portfolio value history

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── trading-platform/   # React+Vite frontend
│   └── api-server/         # Express API server
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
│       └── src/schema/
│           ├── assets.ts
│           ├── signals.ts
│           ├── dashboard.ts
│           └── backtests.ts
├── scripts/
│   └── src/seed.ts         # Database seeding script
```

## Seeding

Run `pnpm --filter @workspace/scripts run seed` to seed assets, signals, and dashboard config.

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`.

Root commands:
- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes
