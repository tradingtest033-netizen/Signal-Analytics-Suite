import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { assetsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/markets", async (_req, res) => {
  const assets = await db.select().from(assetsTable).orderBy(assetsTable.symbol);
  res.json(assets);
});

router.get("/markets/:symbol/price", async (req, res) => {
  const { symbol } = req.params;
  const asset = await db.select().from(assetsTable).where(eq(assetsTable.symbol, symbol.toUpperCase())).limit(1);
  if (!asset.length) {
    return res.status(404).json({ error: "Asset not found" });
  }

  const basePrice = getSeedPrice(symbol.toUpperCase());
  const fluctuation = (Math.random() - 0.5) * 0.04;
  const price = basePrice * (1 + fluctuation);
  const change_24h = price * ((Math.random() - 0.45) * 0.06);
  const change_pct_24h = (change_24h / price) * 100;

  res.json({
    symbol: symbol.toUpperCase(),
    price: +price.toFixed(4),
    change_24h: +change_24h.toFixed(4),
    change_pct_24h: +change_pct_24h.toFixed(2),
    volume_24h: +(basePrice * (Math.random() * 1000000 + 500000)).toFixed(0),
    high_24h: +(price * 1.02).toFixed(4),
    low_24h: +(price * 0.98).toFixed(4),
    market_cap: symbol.toUpperCase() === "BTC" ? 1.2e12 : symbol.toUpperCase() === "ETH" ? 4.5e11 : null,
    updated_at: new Date().toISOString(),
  });
});

router.get("/markets/:symbol/history", async (req, res) => {
  const { symbol } = req.params;
  const interval = (req.query.interval as string) || "1d";
  const limit = Math.min(parseInt((req.query.limit as string) || "90"), 365);

  const basePrice = getSeedPrice(symbol.toUpperCase());
  const candles = generateCandles(basePrice, limit, interval);
  res.json(candles);
});

function getSeedPrice(symbol: string): number {
  const prices: Record<string, number> = {
    BTC: 68500, ETH: 3500, SOL: 185, BNB: 590, XRP: 0.62,
    AAPL: 213, MSFT: 415, GOOGL: 178, TSLA: 176, NVDA: 875,
    EURUSD: 1.085, GBPUSD: 1.265, USDJPY: 149.5, AUDUSD: 0.652,
    GOLD: 2340, OIL: 82, SILVER: 27.5, NATGAS: 2.1,
  };
  return prices[symbol] || 100;
}

function generateCandles(basePrice: number, count: number, interval: string) {
  const intervalMs: Record<string, number> = { "1h": 3600000, "4h": 14400000, "1d": 86400000, "1w": 604800000 };
  const ms = intervalMs[interval] || 86400000;
  const now = Date.now();
  const candles = [];
  let price = basePrice;

  for (let i = count; i >= 0; i--) {
    const timestamp = new Date(now - i * ms).toISOString();
    const volatility = basePrice * 0.015;
    const open = price;
    const move = (Math.random() - 0.48) * volatility;
    price = Math.max(open + move, open * 0.95);
    const high = Math.max(open, price) * (1 + Math.random() * 0.005);
    const low = Math.min(open, price) * (1 - Math.random() * 0.005);
    const close = price;
    const volume = basePrice * (Math.random() * 2000 + 500);
    candles.push({ timestamp, open: +open.toFixed(4), high: +high.toFixed(4), low: +low.toFixed(4), close: +close.toFixed(4), volume: +volume.toFixed(0) });
  }
  return candles;
}

export default router;
