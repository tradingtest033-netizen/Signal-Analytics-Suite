import { db } from "@workspace/db";
import { assetsTable, signalsTable, dashboardTable } from "@workspace/db/schema";

async function seed() {
  console.log("Seeding database...");

  await db.delete(assetsTable);
  await db.delete(signalsTable);
  await db.delete(dashboardTable);

  const assets = await db.insert(assetsTable).values([
    { symbol: "BTC", name: "Bitcoin", asset_class: "crypto", is_watched: true },
    { symbol: "ETH", name: "Ethereum", asset_class: "crypto", is_watched: true },
    { symbol: "SOL", name: "Solana", asset_class: "crypto", is_watched: false },
    { symbol: "BNB", name: "BNB", asset_class: "crypto", is_watched: false },
    { symbol: "XRP", name: "XRP", asset_class: "crypto", is_watched: false },
    { symbol: "AAPL", name: "Apple Inc.", asset_class: "stocks", is_watched: true },
    { symbol: "MSFT", name: "Microsoft Corp.", asset_class: "stocks", is_watched: true },
    { symbol: "GOOGL", name: "Alphabet Inc.", asset_class: "stocks", is_watched: false },
    { symbol: "TSLA", name: "Tesla Inc.", asset_class: "stocks", is_watched: false },
    { symbol: "NVDA", name: "NVIDIA Corp.", asset_class: "stocks", is_watched: true },
    { symbol: "EURUSD", name: "EUR/USD", asset_class: "forex", is_watched: false },
    { symbol: "GBPUSD", name: "GBP/USD", asset_class: "forex", is_watched: false },
    { symbol: "USDJPY", name: "USD/JPY", asset_class: "forex", is_watched: false },
    { symbol: "AUDUSD", name: "AUD/USD", asset_class: "forex", is_watched: false },
    { symbol: "GOLD", name: "Gold (XAU/USD)", asset_class: "commodities", is_watched: true },
    { symbol: "OIL", name: "Crude Oil (WTI)", asset_class: "commodities", is_watched: false },
    { symbol: "SILVER", name: "Silver (XAG/USD)", asset_class: "commodities", is_watched: false },
    { symbol: "NATGAS", name: "Natural Gas", asset_class: "commodities", is_watched: false },
  ]).returning();

  console.log(`Inserted ${assets.length} assets`);

  const now = new Date();
  const signals = await db.insert(signalsTable).values([
    {
      symbol: "BTC", asset_class: "crypto", signal_type: "buy", strength: "strong",
      pattern: "Golden Cross", description: "50-day MA crossed above 200-day MA with strong volume confirmation. Bullish momentum building.",
      price_at_signal: "68420.50", target_price: "75000.00", stop_loss: "64000.00", confidence: "87.50",
      created_at: new Date(now.getTime() - 1 * 3600000),
    },
    {
      symbol: "NVDA", asset_class: "stocks", signal_type: "buy", strength: "strong",
      pattern: "Bullish Flag Breakout", description: "Price broke above consolidation zone with volume surge. Continuation pattern confirmed.",
      price_at_signal: "875.20", target_price: "950.00", stop_loss: "840.00", confidence: "82.00",
      created_at: new Date(now.getTime() - 2 * 3600000),
    },
    {
      symbol: "EURUSD", asset_class: "forex", signal_type: "sell", strength: "moderate",
      pattern: "Rising Wedge", description: "Rising wedge breakdown with bearish divergence on RSI. Downside target at support.",
      price_at_signal: "1.0851", target_price: "1.0720", stop_loss: "1.0920", confidence: "71.00",
      created_at: new Date(now.getTime() - 3 * 3600000),
    },
    {
      symbol: "ETH", asset_class: "crypto", signal_type: "alert", strength: "moderate",
      pattern: "RSI Overbought", description: "RSI reached 78 on daily timeframe. Watch for potential pullback or consolidation before next move.",
      price_at_signal: "3498.00", target_price: null, stop_loss: null, confidence: "65.00",
      created_at: new Date(now.getTime() - 4 * 3600000),
    },
    {
      symbol: "GOLD", asset_class: "commodities", signal_type: "buy", strength: "strong",
      pattern: "Ascending Triangle", description: "Bullish ascending triangle breakout. Safe-haven demand increasing amid macro uncertainty.",
      price_at_signal: "2338.40", target_price: "2450.00", stop_loss: "2280.00", confidence: "79.50",
      created_at: new Date(now.getTime() - 5 * 3600000),
    },
    {
      symbol: "TSLA", asset_class: "stocks", signal_type: "sell", strength: "weak",
      pattern: "Double Top", description: "Potential double top forming at resistance. Volume declining on second peak suggests weakening momentum.",
      price_at_signal: "176.80", target_price: "162.00", stop_loss: "185.00", confidence: "58.00",
      created_at: new Date(now.getTime() - 6 * 3600000),
    },
    {
      symbol: "SOL", asset_class: "crypto", signal_type: "buy", strength: "moderate",
      pattern: "Hammer Candlestick", description: "Hammer candle at key support with strong buying wick. Reversal potential at $175 support zone.",
      price_at_signal: "183.60", target_price: "210.00", stop_loss: "172.00", confidence: "74.00",
      created_at: new Date(now.getTime() - 8 * 3600000),
    },
    {
      symbol: "MSFT", asset_class: "stocks", signal_type: "hold", strength: "moderate",
      pattern: "Consolidation Zone", description: "Price consolidating between $405-$425. Wait for directional breakout with volume for confirmation.",
      price_at_signal: "415.30", target_price: null, stop_loss: null, confidence: "60.00",
      created_at: new Date(now.getTime() - 12 * 3600000),
    },
    {
      symbol: "OIL", asset_class: "commodities", signal_type: "sell", strength: "moderate",
      pattern: "Head and Shoulders", description: "Classic H&S pattern completing at neckline. Supply concerns outweigh demand fundamentals.",
      price_at_signal: "82.15", target_price: "76.00", stop_loss: "85.50", confidence: "69.00",
      created_at: new Date(now.getTime() - 18 * 3600000),
    },
    {
      symbol: "BNB", asset_class: "crypto", signal_type: "buy", strength: "weak",
      pattern: "Oversold Bounce", description: "RSI showing oversold conditions on 4h chart. Minor bounce expected but trend remains neutral.",
      price_at_signal: "587.40", target_price: "620.00", stop_loss: "570.00", confidence: "55.00",
      created_at: new Date(now.getTime() - 24 * 3600000),
    },
  ]).returning();

  console.log(`Inserted ${signals.length} signals`);

  const dashboard = await db.insert(dashboardTable).values({
    name: "My Dashboard",
    watched_symbols: JSON.stringify(["BTC", "ETH", "AAPL", "MSFT", "GOLD", "NVDA"]),
    default_interval: "1d",
    layout: "grid",
  }).returning();

  console.log("Dashboard created:", dashboard[0].id);
  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch((e) => { console.error(e); process.exit(1); });
