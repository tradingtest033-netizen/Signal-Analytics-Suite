import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/performance", (_req, res) => {
  res.json({
    total_pnl: 18432.50,
    total_pnl_pct: 18.43,
    realized_pnl: 12850.00,
    unrealized_pnl: 5582.50,
    sharpe_ratio: 1.87,
    sortino_ratio: 2.34,
    max_drawdown: 12.4,
    win_rate: 64.2,
    profit_factor: 2.1,
    avg_trade_duration: "3.2 days",
    best_trade: 4250.00,
    worst_trade: -1820.00,
    total_trades: 142,
  });
});

router.get("/performance/portfolio", (req, res) => {
  const period = (req.query.period as string) || "1m";
  const periodDays: Record<string, number> = { "1w": 7, "1m": 30, "3m": 90, "6m": 180, "1y": 365 };
  const days = periodDays[period] || 30;

  const now = Date.now();
  const startValue = 100000;
  const points = [];
  let value = startValue;
  let cumulativePnl = 0;

  for (let i = days; i >= 0; i--) {
    const date = new Date(now - i * 86400000).toISOString().split("T")[0];
    const daily = (Math.random() - 0.44) * value * 0.012;
    value = Math.max(value + daily, startValue * 0.8);
    cumulativePnl += daily;
    points.push({ date, value: +value.toFixed(2), pnl: +cumulativePnl.toFixed(2) });
  }

  res.json(points);
});

export default router;
