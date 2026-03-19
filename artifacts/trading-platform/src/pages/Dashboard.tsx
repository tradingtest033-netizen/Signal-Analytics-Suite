import { useEffect, useMemo } from "react";
import { Layout } from "@/components/Layout";
import {
  ArrowUpRight, ArrowDownRight, Activity, Zap, TrendingUp,
  Wifi, Radio, Shield, Brain, BarChart3, Lock, RefreshCw,
  ChevronRight, Cpu
} from "lucide-react";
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

const PILLARS = [
  {
    icon: Brain,
    color: "#a78bfa",
    title: "AI Signal Engine",
    body: "Every strategy runs live tick analysis — momentum, digit frequency, barrier positioning — giving you data-backed signals rather than gut decisions.",
  },
  {
    icon: BarChart3,
    color: "#10b981",
    title: "Smart Barrier Logic",
    body: "Our Barrier Fit indicator compares your offset against the market's typical movement before each trade, flagging setups where both sides would lose.",
  },
  {
    icon: Shield,
    color: "#f59e0b",
    title: "Risk Limit System",
    body: "Set a maximum session loss once and every auto-trader stops the moment you hit it — protecting you from runaway streaks across all seven strategies.",
  },
  {
    icon: Cpu,
    color: "#38bdf8",
    title: "Automated Execution",
    body: "Auto-trade modes in Fusion, Armor, Diverge, Blitz, and Vault watch for the right conditions and fire only when confidence clears your threshold.",
  },
];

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

  const isDemo    = deriv.balance?.is_virtual ?? true;
  const isLive    = !isDemo;
  const connected = deriv.status === "authorized";

  const signals = useMemo(() => [
    { id: 1, symbol: "R_10",  ...generateSignal(deriv.priceHistory["R_10"]  || []) },
    { id: 2, symbol: "R_25",  ...generateSignal(deriv.priceHistory["R_25"]  || []) },
    { id: 3, symbol: "R_50",  ...generateSignal(deriv.priceHistory["R_50"]  || []) },
    { id: 4, symbol: "R_100", ...generateSignal(deriv.priceHistory["R_100"] || []) },
  ], [deriv.priceHistory]);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8">

        {/* ── Header ───────────────────────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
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

        {/* ── About MoneyMatrixai ──────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="relative rounded-3xl overflow-hidden border border-white/[0.07] bg-[#0d0f1f]/80"
        >
          {/* Gradient accents */}
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600/8 via-transparent to-amber-500/5 pointer-events-none" />
          <div className="absolute top-0 left-0 w-64 h-64 bg-violet-500/5 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl pointer-events-none" />

          <div className="relative z-10 px-6 pt-7 pb-6 md:px-8 md:pt-8">
            {/* Brand mark */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 to-amber-500 flex items-center justify-center shadow-lg shadow-violet-500/25">
                <Lock className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-display text-xl font-black tracking-tight">
                  <span className="bg-gradient-to-r from-violet-400 to-amber-400 bg-clip-text text-transparent">Money</span>
                  <span className="bg-gradient-to-r from-violet-400 to-amber-400 bg-clip-text text-transparent">Matrix</span>
                  <span className="text-amber-400 text-base font-bold">ai</span>
                </span>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">AI-Powered Trading Analytics</p>
              </div>
            </div>

            {/* Core message */}
            <div className="max-w-2xl mb-6">
              <p className="text-base md:text-lg text-foreground font-semibold leading-relaxed mb-2">
                Loss is part of trading. <span className="text-amber-400">We've just made it less likely.</span>
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                MoneyMatrixai connects directly to Deriv's live markets and runs real-time AI analysis across seven specialised strategies — from barrier hedging to digit frequency targeting. We don't promise profits. What we do is put data, signals, and automated safety controls between you and the market, so every trade you place is backed by analysis, not guesswork.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed mt-2">
                <span className="text-white font-medium">How it lowers your risk:</span> Every strategy shows you a confidence score before firing, the Barrier Fit indicator warns you when your settings don't match current market conditions, and a session risk limit automatically pauses all trading the moment losses hit your threshold.
              </p>
            </div>

            {/* Four pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
              {PILLARS.map((p, i) => {
                const Icon = p.icon;
                return (
                  <motion.div
                    key={p.title}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.1 + i * 0.07 }}
                    className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 flex flex-col gap-2"
                  >
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: p.color + "20" }}>
                      <Icon className="w-4 h-4" style={{ color: p.color }} />
                    </div>
                    <p className="text-[11px] font-bold text-white">{p.title}</p>
                    <p className="text-[10px] text-muted-foreground leading-relaxed">{p.body}</p>
                  </motion.div>
                );
              })}
            </div>

            {/* CTA row */}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/deriv"
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-violet-500 hover:opacity-90 text-white text-sm font-bold rounded-xl transition-opacity shadow-lg shadow-violet-500/20"
              >
                <Radio className="w-3.5 h-3.5" /> Open Live Platform
              </Link>
              <p className="text-[10px] text-muted-foreground">
                Start with the Demo account · no real money required · switch any time
              </p>
            </div>
          </div>
        </motion.div>

        {/* ── Account Switcher + Balance ───────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="glass-panel p-6 md:p-8 rounded-3xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-l from-primary/5 via-transparent to-transparent pointer-events-none" />

          <div className="relative z-10 space-y-5">

            {/* Account type switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Activity className="w-4 h-4 text-primary" />
                <span className="font-medium text-sm tracking-wide uppercase">Account</span>
              </div>

              {/* Toggle cards */}
              <div className="flex gap-2">
                {/* Demo */}
                <button
                  onClick={() => { if (!isDemo && connected) deriv.switchToDemo(); }}
                  disabled={!connected || isDemo}
                  className={`relative flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all duration-200 ${
                    isDemo
                      ? "bg-amber-500/15 border-amber-500/40 text-amber-300 shadow-sm shadow-amber-500/10"
                      : "bg-white/[0.03] border-white/[0.06] text-muted-foreground hover:border-amber-500/30 hover:text-amber-300/70"
                  } disabled:cursor-default`}
                >
                  <div className={`w-2 h-2 rounded-full ${isDemo && connected ? "bg-amber-400 animate-pulse" : "bg-white/20"}`} />
                  Demo
                  {isDemo && connected && (
                    <span className="text-[9px] font-bold uppercase tracking-wider text-amber-400/70 ml-0.5">Active</span>
                  )}
                </button>

                {/* Live */}
                <button
                  onClick={() => { if (isDemo && connected) deriv.switchToReal(); }}
                  disabled={!connected || isLive}
                  className={`relative flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all duration-200 ${
                    isLive
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 shadow-sm shadow-emerald-500/10"
                      : "bg-white/[0.03] border-white/[0.06] text-muted-foreground hover:border-emerald-500/30 hover:text-emerald-300/70"
                  } disabled:cursor-default`}
                >
                  <div className={`w-2 h-2 rounded-full ${isLive && connected ? "bg-emerald-400 animate-pulse" : "bg-white/20"}`} />
                  Live
                  {isLive && connected && (
                    <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400/70 ml-0.5">Active</span>
                  )}
                </button>
              </div>

              {/* Account ID badge */}
              {deriv.balance && (
                <span className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground bg-background/50 border border-white/5 px-2.5 py-1 rounded-lg">
                  <Wifi className="w-3 h-3" />
                  {deriv.balance.loginid}
                </span>
              )}

              {/* Switch hint when not connected */}
              {!connected && (
                <Link href="/deriv" className="flex items-center gap-1 text-xs text-violet-400 hover:text-violet-300 transition-colors ml-auto">
                  Connect to switch accounts <ChevronRight className="w-3 h-3" />
                </Link>
              )}
            </div>

            {/* Account info strip */}
            {connected && (
              <div className="rounded-2xl border px-4 py-3 text-[11px] flex items-start gap-2.5 leading-relaxed"
                style={{
                  borderColor: isDemo ? "rgba(245,158,11,0.2)" : "rgba(16,185,129,0.2)",
                  background: isDemo ? "rgba(245,158,11,0.04)" : "rgba(16,185,129,0.04)",
                }}
              >
                <div className="mt-0.5">
                  {isDemo
                    ? <span className="text-amber-400">●</span>
                    : <span className="text-emerald-400">●</span>}
                </div>
                <p style={{ color: isDemo ? "rgba(245,158,11,0.9)" : "rgba(16,185,129,0.9)" }}>
                  {isDemo
                    ? "You're trading on a Demo account — all trades use virtual money. Switch to Live when you're ready to trade with real funds. Profits and losses here are not real."
                    : "You're on a Live account — trades use real money. Your losses and gains are real. Always ensure a risk limit is set before enabling any auto-trader."}
                </p>
              </div>
            )}

            {/* Balance + stats row */}
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-6">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Balance</p>
                {deriv.balance ? (
                  <div className="text-4xl md:text-5xl font-mono font-bold text-foreground tracking-tighter">
                    {deriv.balance.balance.toFixed(2)}
                    <span className="text-2xl text-muted-foreground ml-2">{deriv.balance.currency}</span>
                  </div>
                ) : (
                  <div className="text-2xl text-muted-foreground font-mono animate-pulse flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    {deriv.status === "connecting" ? "Connecting to Deriv…" : "Not connected — go to Live Trading"}
                  </div>
                )}
                <div className="flex items-center gap-2 mt-3">
                  <span className={`flex items-center bg-background/50 px-2 py-1 rounded-md text-sm font-bold ${netPnL >= 0 ? "text-success" : "text-destructive"}`}>
                    {netPnL >= 0 ? <ArrowUpRight className="w-4 h-4 mr-1" /> : <ArrowDownRight className="w-4 h-4 mr-1" />}
                    {netPnL >= 0 ? "+" : ""}{netPnL.toFixed(2)} session P&amp;L
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-background/50 border border-white/5 p-4 rounded-2xl backdrop-blur-sm min-w-[100px]">
                  <p className="text-xs text-muted-foreground mb-1">Win Rate</p>
                  <p className="text-xl font-bold font-mono text-foreground">{wr}{wr !== "—" ? "%" : ""}</p>
                </div>
                <div className="bg-background/50 border border-white/5 p-4 rounded-2xl backdrop-blur-sm min-w-[100px]">
                  <p className="text-xs text-muted-foreground mb-1">Open</p>
                  <p className="text-xl font-bold font-mono text-foreground">{deriv.openContracts.length}</p>
                </div>
                <div className="bg-background/50 border border-white/5 p-4 rounded-2xl backdrop-blur-sm min-w-[100px]">
                  <p className="text-xs text-muted-foreground mb-1">Trades</p>
                  <p className="text-xl font-bold font-mono text-foreground">{total}</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Watchlist + Signals ──────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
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

        {/* ── Recent Trades ────────────────────────────────────────────────── */}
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

      {/* ── Credit ───────────────────────────────────────────────────────────── */}
      <div className="mt-8 pb-6 text-center">
        <p className="text-[11px] text-gray-700 tracking-wide">
          Created &amp; funded by{" "}
          <span className="font-semibold bg-gradient-to-r from-violet-400 to-amber-400 bg-clip-text text-transparent">Dean &amp; Aaron</span>
        </p>
      </div>

      </div>
    </Layout>
  );
}
