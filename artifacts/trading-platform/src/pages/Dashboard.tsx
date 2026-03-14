import { useEffect, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { ArrowUpRight, ArrowDownRight, Activity, Zap, TrendingUp, Wifi, Radio } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { useDerivWS } from "@/hooks/useDerivWS";

const DERIV_WATCHLIST = [
  { symbol: "R_10",   name: "Volatility 10 Index" },
  { symbol: "R_25",   name: "Volatility 25 Index" },
  { symbol: "R_50",   name: "Volatility 50 Index" },
  { symbol: "R_75",   name: "Volatility 75 Index" },
  { symbol: "R_100",  name: "Volatility 100 Index" },
  { symbol: "1HZ10V", name: "Volatility 10 (1s)" },
];

function generateSignal(prices: number[]): { type: "buy" | "sell" | "hold"; conf: number; pattern: string } {
  if (prices.length < 10) return { type: "hold", conf: 50, pattern: "Collecting live data…" };
  const last10 = prices.slice(-10);
  const ups = last10.filter((v, i) => i > 0 && v > last10[i - 1]).length;
  const pct  = (ups / 9) * 100;
  if (pct >= 65) return { type: "buy",  conf: Math.min(95, Math.round(50 + (pct - 50) * 1.8)), pattern: "Bullish momentum detected" };
  if (pct <= 35) return { type: "sell", conf: Math.min(95, Math.round(50 + (50 - pct) * 1.8)), pattern: "Bearish pressure building" };
  return { type: "hold", conf: Math.round(50 + Math.abs(pct - 50) * 0.8), pattern: "Sideways consolidation" };
}

function WatchlistCard({ symbol, name, tick, prev }: { symbol: string; name: string; tick: number | null; prev: number | null }) {
  const isPositive = tick !== null && prev !== null ? tick >= prev : true;
  const change     = tick !== null && prev !== null && prev !== 0 ? ((tick - prev) / prev) * 100 : 0;

  return (
    <div className="glass-card p-5 rounded-2xl relative overflow-hidden group cursor-pointer">
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isPositive ? "from-success/10" : "from-destructive/10"} to-transparent rounded-bl-full opacity-50 pointer-events-none group-hover:scale-110 transition-transform duration-500`} />
      <div className="flex justify-between items-start mb-2 relative z-10">
        <div>
          <h3 className="font-display font-bold text-lg text-foreground">{symbol}</h3>
          <p className="text-xs text-muted-foreground font-mono">{name}</p>
        </div>
        <div className={`p-2 rounded-lg ${isPositive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
          {isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
        </div>
      </div>
      <div className="flex items-end gap-3 mt-4 relative z-10">
        {tick !== null ? (
          <>
            <span className="text-2xl font-mono font-bold tracking-tight">{tick.toFixed(3)}</span>
            <span className={`text-sm font-medium mb-1 ${isPositive ? "text-success" : "text-destructive"}`}>
              {isPositive ? "+" : ""}{change.toFixed(4)}%
            </span>
          </>
        ) : (
          <span className="text-base text-muted-foreground font-mono animate-pulse">Connecting…</span>
        )}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const deriv = useDerivWS();

  useEffect(() => {
    if (deriv.status !== "authorized") return;
    DERIV_WATCHLIST.forEach(m => deriv.subscribeTicks(m.symbol));
  }, [deriv.status]);

  const wins   = deriv.recentTrades.filter(t => (t.profit ?? 0) > 0).length;
  const total  = deriv.recentTrades.length;
  const wr     = total > 0 ? ((wins / total) * 100).toFixed(1) : "—";
  const netPnL = deriv.recentTrades.reduce((s, t) => s + (t.profit ?? 0), 0);

  const signals = useMemo(() => [
    { id: 1, symbol: "R_10",  ...generateSignal(deriv.priceHistory["R_10"]  || []) },
    { id: 2, symbol: "R_25",  ...generateSignal(deriv.priceHistory["R_25"]  || []) },
    { id: 3, symbol: "R_50",  ...generateSignal(deriv.priceHistory["R_50"]  || []) },
    { id: 4, symbol: "R_100", ...generateSignal(deriv.priceHistory["R_100"] || []) },
  ], [deriv.priceHistory]);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground">
              Welcome back, <span className="text-gradient">Trader</span>
            </h1>
            <p className="text-muted-foreground mt-2 font-medium">Here's your live market overview.</p>
          </motion.div>
          <div className="flex gap-3">
            <Link href="/markets" className="px-4 py-2 bg-secondary/50 hover:bg-secondary border border-white/5 rounded-xl text-sm font-medium transition-colors backdrop-blur-md">
              Explore Markets
            </Link>
            <Link href="/deriv" className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_15px_rgba(139,92,246,0.3)] rounded-xl text-sm font-semibold transition-all flex items-center gap-2">
              <Radio className="w-3.5 h-3.5" />Live Trading
            </Link>
          </div>
        </div>

        {/* Portfolio Widget — real Deriv data */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="glass-panel p-6 md:p-8 rounded-3xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-l from-primary/5 via-transparent to-transparent pointer-events-none" />
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-6 relative z-10">
            <div>
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <Activity className="w-4 h-4 text-primary" />
                <span className="font-medium text-sm tracking-wide uppercase">Account Balance</span>
                {deriv.balance && (
                  <span className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${deriv.balance.is_virtual ? "bg-amber-500/15 text-amber-400" : "bg-emerald-500/15 text-emerald-400"}`}>
                    <Wifi className="w-3 h-3" />
                    {deriv.balance.is_virtual ? "Demo" : "Live"} · {deriv.balance.loginid}
                  </span>
                )}
              </div>
              {deriv.balance ? (
                <div className="text-4xl md:text-5xl font-mono font-bold text-foreground tracking-tighter">
                  {deriv.balance.balance.toFixed(2)}
                  <span className="text-2xl text-muted-foreground ml-2">{deriv.balance.currency}</span>
                </div>
              ) : (
                <div className="text-2xl text-muted-foreground font-mono animate-pulse">
                  {deriv.status === "connecting" ? "Connecting to Deriv…" : "Go to Live Trading to connect"}
                </div>
              )}
              <div className="flex items-center gap-2 mt-3">
                <span className={`flex items-center bg-background/50 px-2 py-1 rounded-md text-sm font-bold ${netPnL >= 0 ? "text-success" : "text-destructive"}`}>
                  {netPnL >= 0 ? <ArrowUpRight className="w-4 h-4 mr-1" /> : <ArrowDownRight className="w-4 h-4 mr-1" />}
                  {netPnL >= 0 ? "+" : ""}{netPnL.toFixed(2)} session P&L
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-background/50 border border-white/5 p-4 rounded-2xl backdrop-blur-sm min-w-[110px]">
                <p className="text-xs text-muted-foreground mb-1">Win Rate</p>
                <p className="text-xl font-bold font-mono text-foreground">{wr}{wr !== "—" ? "%" : ""}</p>
              </div>
              <div className="bg-background/50 border border-white/5 p-4 rounded-2xl backdrop-blur-sm min-w-[110px]">
                <p className="text-xs text-muted-foreground mb-1">Open Contracts</p>
                <p className="text-xl font-bold font-mono text-foreground">{deriv.openContracts.length}</p>
              </div>
              <div className="bg-background/50 border border-white/5 p-4 rounded-2xl backdrop-blur-sm min-w-[110px]">
                <p className="text-xs text-muted-foreground mb-1">Trades</p>
                <p className="text-xl font-bold font-mono text-foreground">{total}</p>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Watchlist */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" /> Volatility Markets
              </h2>
              <Link href="/markets" className="text-xs text-muted-foreground hover:text-foreground transition-colors">View All</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DERIV_WATCHLIST.map((m, idx) => {
                const prices = deriv.priceHistory[m.symbol] || [];
                const tick   = prices[prices.length - 1] ?? null;
                const prev   = prices[prices.length - 2] ?? null;
                return (
                  <motion.div
                    key={m.symbol}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.05 }}
                  >
                    <WatchlistCard symbol={m.symbol} name={m.name} tick={tick} prev={prev} />
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Live AI Signals */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold flex items-center gap-2">
                <Zap className="w-5 h-5 text-accent" /> Live AI Signals
              </h2>
            </div>
            <div className="glass-panel rounded-2xl p-2 divide-y divide-border/30">
              {signals.map(sig => (
                <div key={sig.id} className="p-4 hover:bg-white/[0.02] transition-colors rounded-xl flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-10 rounded-full ${sig.type === "buy" ? "bg-success" : sig.type === "sell" ? "bg-destructive" : "bg-warning"}`} />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground">{sig.symbol}</span>
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${sig.type === "buy" ? "bg-success/20 text-success" : sig.type === "sell" ? "bg-destructive/20 text-destructive" : "bg-warning/20 text-warning"}`}>
                          {sig.type}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground mt-1 truncate max-w-[120px] block">{sig.pattern}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-mono font-semibold block text-foreground">{sig.conf}%</span>
                    <span className="text-[10px] text-muted-foreground uppercase">Confidence</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Trades */}
        {deriv.recentTrades.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="space-y-4"
          >
            <h2 className="text-xl font-display font-bold">Recent Trades</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {deriv.recentTrades.slice(0, 12).map(t => (
                <div key={t.transaction_id} className={`glass-card p-4 rounded-2xl border ${(t.profit ?? 0) > 0 ? "border-success/20" : "border-destructive/20"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] text-muted-foreground font-mono truncate">{t.contract_type}</span>
                    <span className={`text-[9px] font-bold ${(t.profit ?? 0) > 0 ? "text-success" : "text-destructive"}`}>{(t.profit ?? 0) > 0 ? "WON" : "LOST"}</span>
                  </div>
                  <div className={`text-lg font-mono font-bold ${(t.profit ?? 0) > 0 ? "text-success" : "text-destructive"}`}>
                    {(t.profit ?? 0) >= 0 ? "+" : ""}{(t.profit ?? 0).toFixed(2)}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-1">{t.symbol}</div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

      </div>
    </Layout>
  );
}
