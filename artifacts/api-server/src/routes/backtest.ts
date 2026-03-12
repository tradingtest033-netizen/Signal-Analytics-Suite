import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { backtestsTable } from "@workspace/db/schema";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/backtest", async (_req, res) => {
  const results = await db.select().from(backtestsTable).orderBy(desc(backtestsTable.created_at)).limit(20);
  res.json(results.map(formatBacktest));
});

router.post("/backtest", async (req, res) => {
  const { symbol, strategy, start_date, end_date, initial_capital } = req.body;

  const result = runBacktestSimulation({ symbol, strategy, start_date, end_date, initial_capital });

  const inserted = await db.insert(backtestsTable).values({
    symbol: symbol.toUpperCase(),
    strategy,
    start_date,
    end_date,
    initial_capital: String(initial_capital),
    final_value: String(result.final_value),
    total_return_pct: String(result.total_return_pct),
    total_trades: result.total_trades,
    winning_trades: result.winning_trades,
    losing_trades: result.losing_trades,
    win_rate: String(result.win_rate),
    sharpe_ratio: String(result.sharpe_ratio),
    max_drawdown: String(result.max_drawdown),
    equity_curve: result.equity_curve,
  }).returning();

  res.json(formatBacktest(inserted[0]));
});

function runBacktestSimulation({ symbol, strategy, start_date, end_date, initial_capital }: {
  symbol: string; strategy: string; start_date: string; end_date: string; initial_capital: number;
}) {
  const start = new Date(start_date);
  const end = new Date(end_date);
  const days = Math.max(Math.ceil((end.getTime() - start.getTime()) / 86400000), 1);

  const strategyParams: Record<string, { winRate: number; avgWin: number; avgLoss: number; tradesPerMonth: number }> = {
    sma_crossover:     { winRate: 0.55, avgWin: 3.2, avgLoss: 2.1, tradesPerMonth: 4 },
    rsi_reversal:      { winRate: 0.62, avgWin: 2.8, avgLoss: 2.5, tradesPerMonth: 8 },
    macd_momentum:     { winRate: 0.52, avgWin: 4.1, avgLoss: 2.8, tradesPerMonth: 5 },
    bollinger_breakout:{ winRate: 0.48, avgWin: 5.2, avgLoss: 2.2, tradesPerMonth: 6 },
  };

  const params = strategyParams[strategy] || strategyParams.sma_crossover;
  const months = days / 30;
  const totalTrades = Math.round(params.tradesPerMonth * months);
  const winningTrades = Math.round(totalTrades * params.winRate);
  const losingTrades = totalTrades - winningTrades;

  let capital = initial_capital;
  const equity_curve: { date: string; value: number }[] = [];
  const stepDays = Math.max(Math.ceil(days / 60), 1);

  for (let d = 0; d <= days; d += stepDays) {
    const date = new Date(start.getTime() + d * 86400000).toISOString().split("T")[0];
    const progress = d / days;
    const tradesAtPoint = Math.round(totalTrades * progress);
    const winsAtPoint = Math.round(tradesAtPoint * params.winRate);
    const lossesAtPoint = tradesAtPoint - winsAtPoint;
    const pnl = winsAtPoint * params.avgWin * (initial_capital / 100) - lossesAtPoint * params.avgLoss * (initial_capital / 100);
    const noise = (Math.random() - 0.5) * initial_capital * 0.01;
    equity_curve.push({ date, value: +(initial_capital + pnl + noise).toFixed(2) });
  }

  const final_value = equity_curve[equity_curve.length - 1]?.value || initial_capital;
  const total_return_pct = ((final_value - initial_capital) / initial_capital) * 100;
  const win_rate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

  const values = equity_curve.map((p) => p.value);
  let maxDrawdown = 0;
  let peak = values[0];
  for (const v of values) {
    if (v > peak) peak = v;
    const dd = ((peak - v) / peak) * 100;
    if (dd > maxDrawdown) maxDrawdown = dd;
  }

  const returns = values.slice(1).map((v, i) => (v - values[i]) / values[i]);
  const avgReturn = returns.reduce((a, b) => a + b, 0) / (returns.length || 1);
  const stdReturn = Math.sqrt(returns.reduce((a, b) => a + (b - avgReturn) ** 2, 0) / (returns.length || 1));
  const sharpe_ratio = stdReturn > 0 ? (avgReturn / stdReturn) * Math.sqrt(252) : 0;

  return {
    final_value: +final_value.toFixed(2),
    total_return_pct: +total_return_pct.toFixed(2),
    total_trades: totalTrades,
    winning_trades: winningTrades,
    losing_trades: losingTrades,
    win_rate: +win_rate.toFixed(2),
    sharpe_ratio: +sharpe_ratio.toFixed(4),
    max_drawdown: +maxDrawdown.toFixed(2),
    equity_curve,
  };
}

function formatBacktest(b: typeof backtestsTable.$inferSelect) {
  return {
    id: b.id,
    symbol: b.symbol,
    strategy: b.strategy,
    start_date: b.start_date,
    end_date: b.end_date,
    initial_capital: parseFloat(b.initial_capital),
    final_value: parseFloat(b.final_value),
    total_return_pct: parseFloat(b.total_return_pct),
    total_trades: b.total_trades,
    winning_trades: b.winning_trades,
    losing_trades: b.losing_trades,
    win_rate: parseFloat(b.win_rate),
    sharpe_ratio: parseFloat(b.sharpe_ratio),
    max_drawdown: parseFloat(b.max_drawdown),
    equity_curve: b.equity_curve,
    created_at: b.created_at.toISOString(),
  };
}

export default router;
