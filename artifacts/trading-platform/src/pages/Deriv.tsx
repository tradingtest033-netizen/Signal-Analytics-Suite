import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useDerivWS } from "@/hooks/useDerivWS";
import { useDigitSignal } from "@/hooks/useDigitSignal";
import type { DigitFrequency } from "@/hooks/useDigitSignal";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, TrendingDown, Zap, Activity, Target, Layers, Bot,
  AlertCircle, RefreshCw, ToggleLeft, ToggleRight, ArrowUp, ArrowDown,
  ChevronUp, ChevronDown, Play, DollarSign, History,
  LayoutDashboard, LineChart, FlaskConical, Settings2, Radio,
  Sparkles, StopCircle, X, Check, Wrench, ShieldCheck,
  Gauge, Repeat2, Shield, Timer, Ban, Minus, Hash,
  BarChart2, Brain, Shuffle, Flame, MousePointerClick, AlertTriangle,
} from "lucide-react";

// ─── Markets & Config ────────────────────────────────────────────────────────

const HYBRID_MARKETS = [
  { label: "Volatility 10 Index",  value: "R_10" },
  { label: "Volatility 25 Index",  value: "R_25" },
  { label: "Volatility 50 Index",  value: "R_50" },
  { label: "Volatility 75 Index",  value: "R_75" },
  { label: "Volatility 100 Index", value: "R_100" },
  { label: "Volatility 10 (1s)",   value: "1HZ10V" },
  { label: "Volatility 25 (1s)",   value: "1HZ25V" },
  { label: "Volatility 50 (1s)",   value: "1HZ50V" },
  { label: "Volatility 75 (1s)",   value: "1HZ75V" },
  { label: "Volatility 100 (1s)",  value: "1HZ100V" },
];

const DURATIONS = [
  { label: "15 Seconds", value: 15 },
  { label: "30 Seconds", value: 30 },
  { label: "1 Minute",   value: 60 },
  { label: "2 Minutes",  value: 120 },
  { label: "3 Minutes",  value: 180 },
  { label: "5 Minutes",  value: 300 },
];

const DIGIT_SYMBOLS = [
  { label: "Volatility 10",  value: "R_10" },
  { label: "Volatility 25",  value: "R_25" },
  { label: "Volatility 50",  value: "R_50" },
  { label: "Volatility 75",  value: "R_75" },
  { label: "Volatility 100", value: "R_100" },
];

const ACCUM_SYMBOLS = [
  { label: "Volatility 10 (1s)",  value: "1HZ10V" },
  { label: "Volatility 25 (1s)",  value: "1HZ25V" },
  { label: "Volatility 50 (1s)",  value: "1HZ50V" },
  { label: "Volatility 75 (1s)",  value: "1HZ75V" },
  { label: "Volatility 100 (1s)", value: "1HZ100V" },
];

const GROWTH_RATES = [
  { label: "1%", value: 0.01 },
  { label: "2%", value: 0.02 },
  { label: "3%", value: 0.03 },
  { label: "4%", value: 0.04 },
  { label: "5%", value: 0.05 },
];

// ─── Strategy Definitions ────────────────────────────────────────────────────

const STRATEGIES = [
  { id: "bouncex", name: "Fusion",    subtitle: "Higher/Lower barrier analysis",   tradetype: "Contract: CALL · PUT", badges: ["Premium", "AI-Powered"], color: "#a78bfa", icon: TrendingUp },
  { id: "shield",  name: "Armor",   subtitle: "Smart hedge · dual barrier",       badges: ["Main", "Auto"],          color: "#10b981", icon: Shield },
  { id: "differs", name: "Diverge",   subtitle: "Digit Differs · confidence auto",  badges: ["Main", "Auto"],          color: "#e879f9", icon: Minus },
  { id: "snipex",  name: "Marksman",    subtitle: "Precision digit targeting",        badges: ["Guide", "Video"],        color: "#38bdf8", icon: Zap },
  { id: "edgex",   name: "Apex",     subtitle: "Over/Under threshold engine",      badges: ["Guide", "Video"],        color: "#fbbf24", icon: Activity },
  { id: "accux",   name: "Vault",     subtitle: "Compound accumulator growth",      badges: ["Guide"],                 color: "#c084fc", icon: Target },
  { id: "scalp",   name: "Blitz",    subtitle: "High-frequency digit scalping",    badges: ["New", "Auto"],           color: "#f97316", icon: Gauge },
];

// ─── Volatility Guide ────────────────────────────────────────────────────────
const VOLATILITY_GUIDE: Record<string, { best: string[]; avoid: string[]; why: string }> = {
  bouncex: { best: ["R_75","R_100","1HZ75V","1HZ100V"], avoid: ["R_10","R_25"], why: "High volatility = wider price swings = easier barrier clearance for CALL/PUT contracts." },
  shield:  { best: ["R_10","R_25","1HZ10V","1HZ25V"],  avoid: ["R_100","1HZ100V"], why: "Low volatility = stable moves = hedge barriers stay intact longer, reducing knock-out risk." },
  differs: { best: ["R_10","R_25","R_50"],             avoid: ["R_100","1HZ100V"], why: "Lower volatility = more consistent last-digit distribution, improving DIFFERS predictability." },
  snipex:  { best: ["R_10","R_25","R_50"],             avoid: ["R_100"],           why: "Moderate volatility gives stable last-digit patterns for MATCH/DIFFERS precision targeting." },
  edgex:   { best: ["R_50","R_75","1HZ50V","1HZ75V"], avoid: ["R_10"],            why: "Mid-to-high volatility provides sufficient price movement for OVER/UNDER thresholds." },
  accux:   { best: ["R_10","R_25","1HZ10V"],           avoid: ["R_75","R_100"],    why: "Low volatility reduces knock-out risk on accumulator contracts. High vol can terminate early." },
  scalp:   { best: ["R_10","R_25"],                    avoid: ["R_100"],           why: "Fast 1-tick scalping benefits from stable, predictable last-digit output on low-volatility markets." },
};

// ─── Strategy Info (how it works + risk disclaimer) ──────────────────────────

const STRATEGY_INFO: Record<string, { color: string; description: string; steps: string[]; risk: string }> = {
  bouncex: {
    color: "#a78bfa",
    description: "Fusion monitors real-time tick momentum to predict whether the next price move will be HIGHER or LOWER than the barrier level, then executes the corresponding contract.",
    steps: [
      "Collects the last 50 price ticks from Deriv's live feed",
      "Calculates the ratio of up-moves (H) vs down-moves (L) into a confidence score",
      "Predicts direction — the stronger the trend, the higher the confidence",
      "Executes a CALL (Higher) or PUT (Lower) contract based on the AI signal",
    ],
    risk: "Past tick direction does not guarantee future results. Barrier contracts can expire worthless if price fails to cross your barrier. Auto Trade can fire rapidly — always set a session risk limit before enabling it.",
  },
  snipex: {
    color: "#38bdf8",
    description: "Marksman targets specific last-digit outcomes using frequency analysis across the last 65 ticks to find statistical edges for MATCH and DIFFER contracts.",
    steps: [
      "Monitors the last digit (0–9) of every incoming price tick",
      "Calculates frequency distribution across a rolling 65-tick window",
      "Highlights rare digits (< expected 10%) as candidates for MATCH contracts",
      "Highlights overrepresented digits as candidates for DIFFER contracts",
    ],
    risk: "Digit contracts are highly speculative. Each digit theoretically has a 10% base probability. Short-term frequency deviations do not imply persistent future patterns. Never risk more than you can afford to lose.",
  },
  edgex: {
    color: "#fbbf24",
    description: "Apex trades Over/Under thresholds — you predict whether the last digit of the closing price will be over or under a specific barrier value.",
    steps: [
      "Choose a barrier digit (0–9) and contract type: OVER or UNDER",
      "OVER wins when last digit > barrier; UNDER wins when last digit < barrier",
      "Use frequency analysis to identify biased digit distribution windows",
      "Higher barriers on OVER = lower win probability but higher payout",
    ],
    risk: "Over/Under contracts have a built-in house edge reflected in payouts. Barrier selection significantly affects win probability — OVER 4 has ~55% win chance while OVER 7 has only ~25%. Adjust stakes accordingly.",
  },
  accux: {
    color: "#c084fc",
    description: "Vault trades Accumulator contracts that grow your stake by a fixed growth rate each tick the price stays within a tight barrier band.",
    steps: [
      "Opens an Accumulator at your chosen growth rate (1%–5% per tick)",
      "The contract stays open as long as price stays inside the tick barrier",
      "Your profit compounds with each passing tick",
      "Higher growth rates mean tighter barriers and a higher per-tick knock-out risk",
    ],
    risk: "Accumulator contracts can terminate instantly if price touches the barrier even once. Higher growth rates significantly increase knock-out probability. Suitable only for short observation windows with money you can afford to lose entirely.",
  },
  shield: {
    color: "#10b981",
    description: "Armor hedges by placing a CALL and a PUT simultaneously with symmetric barriers, aiming to have at least one side profit regardless of direction.",
    steps: [
      "Places both a CALL (Higher) and PUT (Lower) contract at the same time",
      "Uses a small symmetric barrier offset on both sides",
      "If price moves enough in either direction, one side wins to offset the other",
      "Recovery Mode doubles stake after a loss to recover on the next round",
    ],
    risk: "Hedging does not guarantee profit. Both sides can lose simultaneously if price stays within a very narrow range at expiry. Recovery Mode (martingale) can rapidly multiply losses under adverse conditions — use with extreme caution.",
  },
  scalp: {
    color: "#f97316",
    description: "Blitz fires rapid digit trades in a configurable batch — designed for high-frequency multi-contract execution across a single session.",
    steps: [
      "Set contract type (Match/Differ/Over/Under/Even/Odd), barrier, stake, count, and interval",
      "Fires N contracts in sequence with a configurable pause between each",
      "Results (wins/losses/P&L) are tracked in real time",
      "Stop button halts the batch at any point mid-session",
    ],
    risk: "High-frequency batch trading amplifies both gains and losses very rapidly. Running many contracts in a short window can deplete your balance quickly. Always set a hard stop-loss limit before starting any batch session.",
  },
  differs: {
    color: "#e879f9",
    description: "Diverge specializes in DIGITDIFF contracts — you win when the last digit of the closing tick price DIFFERS from your chosen barrier digit.",
    steps: [
      "Tracks digit frequency for all 10 digits (0–9) across the last 50 ticks",
      "Confidence is highest when your chosen digit is appearing less than the 10% baseline",
      "Auto mode waits for confidence to clear your set threshold before each trade",
      "Each contract settles in exactly 1 tick — near-instant results",
    ],
    risk: "DIGITDIFF contracts have a ~90% theoretical win rate but proportionally lower payouts to reflect this edge. Statistical edges from short-term frequency data are small and do not persist in long sessions. Variance can still cause extended losing runs. Never bet more than you can afford to lose on any single session.",
  },
};

// ─── Recommended Settings per Strategy ───────────────────────────────────────

type StratRec = {
  settings: { label: string; value: string; highlight?: boolean }[];
  applyLabel: string;
  tip: string;
};
const STRATEGY_RECOMMENDED: Record<string, StratRec> = {
  bouncex: {
    settings: [
      { label: "Market",    value: "R_75 or R_100",     highlight: true },
      { label: "Duration",  value: "15 seconds" },
      { label: "Stake",     value: "$1.00 per side" },
      { label: "Offset",    value: "0.06 – 0.08",        highlight: true },
      { label: "Half Barrier", value: "Off to start" },
      { label: "Auto Count", value: "5 rounds" },
    ],
    applyLabel: "R_75 · 15s · $1 · Offset 0.07",
    tip: "Start on R_75. Use the Barrier Fit indicator — if it shows ⚠ Too Wide, lower the offset or switch to a faster market before firing.",
  },
  shield: {
    settings: [
      { label: "Market",    value: "R_25 or R_10",     highlight: true },
      { label: "Duration",  value: "15 seconds" },
      { label: "Stake",     value: "$1.00 per side" },
      { label: "Offset",    value: "0.04 – 0.06",      highlight: true },
      { label: "Recovery",  value: "Off until profitable" },
      { label: "Auto Count", value: "3 rounds" },
    ],
    applyLabel: "R_25 · 15s · $1 · Offset 0.05",
    tip: "Lower volatility markets give calmer price action — easier for both barriers to survive to expiry. Avoid Recovery Mode until you understand the hedge cycle.",
  },
  differs: {
    settings: [
      { label: "Market",    value: "R_25 or R_10",    highlight: true },
      { label: "Stake",     value: "$0.35 per trade",  highlight: true },
      { label: "Confidence Threshold", value: "≥ 65%" },
      { label: "Auto Count", value: "10 – 20 trades" },
      { label: "Mode",      value: "Intelligent Auto" },
    ],
    applyLabel: "R_25 · $0.35 · Confidence 65%",
    tip: "Tiny stakes matter here — at 90% theoretical win rate the payouts are proportionally small, so volume is the edge. Set a session risk limit before running auto mode.",
  },
  snipex: {
    settings: [
      { label: "Market",    value: "R_25 or R_50",    highlight: true },
      { label: "Type",      value: "DIFFER (overrepresented digits)" },
      { label: "Stake",     value: "$0.50 per trade",  highlight: true },
      { label: "Observation", value: "Watch digit table 2–3 min first" },
    ],
    applyLabel: "R_25 · DIFFER · $0.50",
    tip: "Do not trade blind — let the digit frequency table stabilise over 2–3 minutes before targeting any digit. Look for clear outliers below 7% or above 13%.",
  },
  edgex: {
    settings: [
      { label: "Market",    value: "R_50 or R_75",    highlight: true },
      { label: "Best plays", value: "OVER 0 · UNDER 9", highlight: true },
      { label: "Win rate",  value: "~90% on OVER 0 / UNDER 9" },
      { label: "Stake",     value: "$0.50 per trade" },
    ],
    applyLabel: "R_50 · OVER 0 / UNDER 9 · $0.50",
    tip: "OVER 0 and UNDER 9 give the highest win rates (~90%) but proportionally smaller payouts. Use the Apex Smart Analysis panel — only trade when confidence hits 88%+.",
  },
  accux: {
    settings: [
      { label: "Market",      value: "R_10 or 1HZ10V", highlight: true },
      { label: "Growth Rate", value: "1% – 2% per tick", highlight: true },
      { label: "Stake",       value: "$1.00" },
      { label: "Take Profit", value: "20 – 30% of stake", highlight: true },
      { label: "Auto Count",  value: "3 contracts" },
    ],
    applyLabel: "1HZ10V · 1% growth · $1 · TP on",
    tip: "Always enable Take Profit — accumulators can be knocked out instantly on any tick. 1% growth gives the lowest per-tick knock-out risk. Never chase losses by raising growth rate.",
  },
  scalp: {
    settings: [
      { label: "Market",    value: "R_10 or R_25",    highlight: true },
      { label: "Stake",     value: "$0.35 per trade",  highlight: true },
      { label: "Count",     value: "10 – 20 per batch" },
      { label: "Interval",  value: "2 seconds between trades" },
      { label: "Type",      value: "DIGITMATCH · digit 7" },
    ],
    applyLabel: "R_10 · $0.35 · 10 trades · 2s",
    tip: "Keep per-trade stakes tiny — 20 trades at $0.35 = $7 at risk per batch. Set a risk limit before starting any batch. Stop and review after each batch before continuing.",
  },
};

const NAV_LINKS = [
  { href: "/",            label: "Dashboard",  icon: LayoutDashboard },
  { href: "/markets",     label: "Markets",    icon: LineChart },
  { href: "/signals",     label: "Signals",    icon: Zap },
  { href: "/backtest",    label: "Backtest",   icon: FlaskConical },
  { href: "/performance", label: "Performance",icon: Activity },
  { href: "/deriv",       label: "Live",       icon: Radio },
  { href: "/settings",    label: "Settings",   icon: Settings2 },
];

// ─── Shared Styles ───────────────────────────────────────────────────────────

const S = {
  card:  "rounded-2xl border border-white/[0.07] bg-[#0d0f1f]/80 p-4",
  label: "text-[10px] font-semibold uppercase tracking-widest text-gray-500 mb-2 flex items-center gap-1.5",
  sel:   "bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-white w-full focus:outline-none focus:border-violet-500/50 appearance-none",
  btn:   "rounded-xl font-semibold text-sm py-2.5 px-4 transition-all duration-150 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed w-full flex items-center justify-center gap-2",
};

// ─── MiniPriceChart ───────────────────────────────────────────────────────────

function MiniPriceChart({ prices, color = "#a78bfa", label }: { prices: number[]; color?: string; label?: string }) {
  const last30 = prices.slice(-30);
  if (last30.length < 2) {
    return (
      <div className="h-16 flex items-center justify-center gap-2 text-[10px] text-gray-600">
        <RefreshCw size={11} className="animate-spin" style={{ color: `${color}60` }} />
        <span>Connecting to live feed…</span>
      </div>
    );
  }
  const cur  = last30[last30.length - 1];
  const prev = last30[last30.length - 2];
  const up   = cur >= prev;
  const lineColor = up ? "#34d399" : "#f87171";
  const W = 400; const H = 60;
  const mn  = Math.min(...last30);
  const mx  = Math.max(...last30);
  const rng = mx - mn || 1;
  // Add 25% padding on each side so tight price ranges don't make every tick look like a wild swing
  const pad = rng * 0.25;
  const lo  = mn - pad;
  const hi  = mx + pad;
  const pRng = hi - lo;
  const tx = (i: number) => (i / (last30.length - 1)) * W;
  const ty = (v: number) => H - ((v - lo) / pRng) * (H - 4) - 2;
  const pathD = last30.map((q, i) => `${i === 0 ? "M" : "L"} ${tx(i).toFixed(1)} ${ty(q).toFixed(1)}`).join(" ");
  const fillD = `${pathD} L ${W} ${H} L 0 ${H} Z`;
  const lastX = tx(last30.length - 1);
  const lastY = ty(cur);

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[9px] text-gray-600 uppercase tracking-widest">{label || "Live Price"}</span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-white">{cur.toFixed(3)}</span>
          <span className={`text-[10px] font-bold ${up ? "text-emerald-400" : "text-red-400"}`}>
            {up ? "▲" : "▼"}{Math.abs(cur - prev).toFixed(3)}
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" style={{ height: 60 }} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`mini-${color.replace(/[^a-z0-9]/gi, "")}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={lineColor} stopOpacity={0.25} />
            <stop offset="100%" stopColor={lineColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={fillD} fill={`url(#mini-${color.replace(/[^a-z0-9]/gi, "")})`} />
        <path d={pathD} fill="none" stroke={lineColor} strokeWidth={1.5} />
        <circle cx={lastX} cy={lastY} r={3.5} fill={lineColor} opacity={0.3} />
        <circle cx={lastX} cy={lastY} r={2} fill={lineColor} />
      </svg>
    </div>
  );
}

// ─── StrategyCard ─────────────────────────────────────────────────────────────

function StrategyCard({ strategy, isActive, toggled, onToggle, onClick }: {
  strategy: typeof STRATEGIES[0];
  isActive: boolean;
  toggled: boolean;
  onToggle: () => void;
  onClick: () => void;
}) {
  const Icon = strategy.icon;
  return (
    <div
      onClick={onClick}
      className={`relative flex items-center gap-2.5 px-3 py-2.5 cursor-pointer transition-all duration-150 rounded-xl overflow-hidden ${isActive ? "bg-white/[0.07] border border-white/[0.10]" : "border border-transparent hover:bg-white/[0.04]"}`}
    >
      {/* Left color bar for active */}
      {isActive && <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full" style={{ background: strategy.color }} />}

      {/* Icon */}
      <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: strategy.color + "20" }}>
        <Icon size={13} style={{ color: strategy.color }} />
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1 mb-0.5">
          <span className="text-[12px] font-bold text-white leading-none">{strategy.name}</span>
          {strategy.badges.slice(0, 2).map(b => (
            <span key={b} className={`text-[7px] px-1 py-px rounded font-bold uppercase tracking-wide ${
              b === "Main"       ? "bg-emerald-500/20 text-emerald-400"
              : b === "Premium"  ? "bg-violet-500/20 text-violet-300"
              : b === "Video"    ? "bg-red-500/20 text-red-300"
              : b === "Auto"     ? "bg-blue-500/20 text-blue-300"
              : b === "New"      ? "bg-amber-500/20 text-amber-300"
              : "bg-white/8 text-gray-500"
            }`}>{b}</span>
          ))}
        </div>
        <p className="text-[10px] text-gray-600 leading-none truncate">{strategy.subtitle}</p>
        {"warning" in strategy && strategy.warning && (
          <div className="flex items-center gap-1 mt-0.5"><AlertCircle size={7} className="text-amber-400" /><span className="text-[8px] text-amber-400">{strategy.warning}</span></div>
        )}
      </div>

      {/* Toggle */}
      <button
        onClick={e => { e.stopPropagation(); onToggle(); }}
        className="shrink-0"
      >
        {toggled
          ? <ToggleRight size={20} style={{ color: strategy.color }} />
          : <ToggleLeft size={20} className="text-gray-700" />
        }
      </button>
    </div>
  );
}

// ─── LivePriceChart ───────────────────────────────────────────────────────────

function LivePriceChart({ prices, higherBarrier, lowerBarrier }: { prices: number[]; higherBarrier: number; lowerBarrier: number }) {
  const last50 = prices.slice(-50);

  if (last50.length < 2) {
    return (
      <div className="h-36 flex flex-col items-center justify-center gap-2 text-[11px] text-gray-600">
        <RefreshCw size={14} className="animate-spin text-violet-500/60" />
        <span>Connecting to live feed…</span>
      </div>
    );
  }

  const cur  = last50[last50.length - 1];
  const prev = last50[last50.length - 2];
  const up   = cur >= prev;
  const hB   = higherBarrier;
  const lB   = lowerBarrier;

  const W = 500; const H = 110;
  const mn = Math.min(...last50, lB) - (cur * 0.0001);
  const mx = Math.max(...last50, hB) + (cur * 0.0001);
  const rng = mx - mn || 1;

  const tx = (i: number) => (i / (last50.length - 1)) * W;
  const ty = (v: number) => H - ((v - mn) / rng) * H;

  const pathD = last50.map((q, i) => `${i === 0 ? "M" : "L"} ${tx(i).toFixed(1)} ${ty(q).toFixed(1)}`).join(" ");
  const fillD = `${pathD} L ${tx(last50.length - 1).toFixed(1)} ${H} L 0 ${H} Z`;

  const lastX = tx(last50.length - 1);
  const lastY = ty(cur);

  return (
    <div>
      {/* Price header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-gray-500 uppercase tracking-widest">Live Price</span>
          <span className="text-[9px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-1.5 py-px rounded-full font-bold">LIVE</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-bold text-white">{cur.toFixed(3)}</span>
          <span className={`flex items-center gap-1 text-[11px] font-bold ${up ? "text-emerald-400" : "text-red-400"}`}>
            {up ? <ArrowUp size={10} /> : <ArrowDown size={10} />}
            {Math.abs(cur - prev).toFixed(3)}
          </span>
          <span className="text-[9px] text-gray-600 font-mono">{last50.length} ticks</span>
        </div>
      </div>

      {/* SVG chart */}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" style={{ height: 110 }} preserveAspectRatio="none">
        <defs>
          <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={up ? "#a78bfa" : "#f87171"} stopOpacity={0.3} />
            <stop offset="100%" stopColor={up ? "#a78bfa" : "#f87171"} stopOpacity={0} />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
            <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Barrier lines */}
        <line x1={0} y1={ty(hB)} x2={W} y2={ty(hB)} stroke="#34d399" strokeWidth={1} strokeDasharray="5 4" opacity={0.6} />
        <line x1={0} y1={ty(lB)} x2={W} y2={ty(lB)} stroke="#f87171" strokeWidth={1} strokeDasharray="5 4" opacity={0.6} />

        {/* Barrier labels */}
        <text x={4} y={ty(hB) - 4} fill="#34d399" fontSize={7.5} opacity={0.8}>▲ {hB.toFixed(3)}</text>
        <text x={4} y={ty(lB) + 10} fill="#f87171" fontSize={7.5} opacity={0.8}>▼ {lB.toFixed(3)}</text>

        {/* Fill area */}
        <path d={fillD} fill="url(#chartGrad)" />

        {/* Price line */}
        <path d={pathD} fill="none" stroke={up ? "#a78bfa" : "#f87171"} strokeWidth={1.8} />

        {/* Tick dots (every 5th) */}
        {last50.map((q, i) => i % 5 === 0 && i < last50.length - 1 ? (
          <circle key={i} cx={tx(i)} cy={ty(q)} r={1.5} fill={up ? "#a78bfa" : "#f87171"} opacity={0.4} />
        ) : null)}

        {/* Current price dot with pulse */}
        <circle cx={lastX} cy={lastY} r={5} fill={up ? "#a78bfa" : "#f87171"} opacity={0.2} />
        <circle cx={lastX} cy={lastY} r={3} fill={up ? "#a78bfa" : "#f87171"} filter="url(#glow)" />
        <circle cx={lastX} cy={lastY} r={1.5} fill="white" />

        {/* Current price label */}
        <rect x={lastX - 28} y={lastY - 18} width={56} height={13} rx={3} fill={up ? "#7c3aed" : "#dc2626"} opacity={0.9} />
        <text x={lastX} y={lastY - 8} textAnchor="middle" fill="white" fontSize={7.5} fontWeight="bold" fontFamily="monospace">{cur.toFixed(3)}</text>
      </svg>

      {/* Legend */}
      <div className="flex gap-4 mt-2 text-[9px] text-gray-600">
        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-violet-400 inline-block rounded" />Price</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-px bg-emerald-400 inline-block" style={{ borderTop: "1px dashed #34d399" }} />Higher</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-px bg-red-400 inline-block" style={{ borderTop: "1px dashed #f87171" }} />Lower</span>
      </div>
    </div>
  );
}

// ─── DigitPredictionGrid (reference-style 0–9 click-to-select tracker) ─────────

function DigitBoard({ freqs, hotDigit, coldDigit, lastDigit, sampleSize, targetDigit, onSelectDigit, symbol }: {
  freqs: DigitFrequency[];
  hotDigit: number | null;
  coldDigit: number | null;
  lastDigit: number | null;
  sampleSize: number;
  targetDigit: string;
  onSelectDigit?: (d: string) => void;
  symbol?: string;
}) {
  const [flashDigit, setFlashDigit] = useState<number | null>(null);
  const prevDigit = useRef<number | null>(null);

  useEffect(() => {
    if (lastDigit === null || lastDigit === prevDigit.current) return;
    prevDigit.current = lastDigit;
    setFlashDigit(lastDigit);
    const t = setTimeout(() => setFlashDigit(null), 600);
    return () => clearTimeout(t);
  }, [lastDigit]);

  const selected = parseInt(targetDigit);

  return (
    <div>
      {/* Header row */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-semibold text-gray-400">Last digit prediction · click any digit to select</span>
        <span className="text-[11px] font-bold font-mono text-white bg-white/[0.06] px-2 py-0.5 rounded-lg border border-white/[0.08]">{sampleSize.toLocaleString()}</span>
      </div>

      {/* 5 + 5 grid */}
      <div className="space-y-2">
        {[
          [0, 1, 2, 3, 4],
          [5, 6, 7, 8, 9],
        ].map((row, ri) => (
          <div key={ri} className="grid grid-cols-5 gap-1.5">
            {row.map(digit => {
              const f         = freqs[digit] ?? { digit, count: 0, pct: 0 };
              const isLast    = digit === lastDigit;
              const isFlash   = digit === flashDigit;
              const isHot     = digit === hotDigit;
              const isSel     = digit === selected && !isNaN(selected);

              let bg     = "bg-[#111427]";
              let border = "border-white/[0.07]";
              let numClr = "text-gray-300";
              let glow: React.CSSProperties = {};

              if (isSel)        { bg = "bg-blue-600/25";   border = "border-blue-500/60";  numClr = "text-blue-300";  glow = { boxShadow: "0 0 10px rgba(59,130,246,0.35)" }; }
              if (isFlash)      { bg = "bg-amber-500/20";  border = "border-amber-400/70"; numClr = "text-amber-200"; glow = { boxShadow: "0 0 14px rgba(245,158,11,0.55)" }; }
              if (isSel && isFlash) { bg = "bg-violet-600/25"; border = "border-violet-400/70"; numClr = "text-violet-200"; glow = { boxShadow: "0 0 14px rgba(167,139,250,0.55)" }; }

              return (
                <button
                  key={digit}
                  onClick={() => onSelectDigit?.(String(digit))}
                  className={`relative rounded-xl border ${border} ${bg} flex flex-col items-center py-2 gap-0.5 transition-all duration-150 hover:border-white/20 hover:bg-white/[0.06] active:scale-95`}
                  style={glow}
                >
                  <span className={`text-xl font-black font-mono leading-none ${numClr}`}>{digit}</span>
                  <span className={`text-[10px] font-bold ${isHot && !isFlash ? "text-amber-400" : isFlash ? "text-amber-300" : "text-gray-500"}`}>
                    {f.pct.toFixed(1)}%
                  </span>
                  {isHot && !isFlash && !isSel && (
                    <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-amber-400" />
                  )}
                  {isFlash && (
                    <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-amber-300 animate-ping" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-2.5 text-[9px] text-gray-600">
        <span>Based on {sampleSize} ticks{symbol ? ` from ${symbol}` : ""}{lastDigit !== null ? ` · Last Digit: ${lastDigit}` : ""}</span>
        {hotDigit !== null && <span className="text-amber-400 font-semibold">Hot: {hotDigit} ({freqs[hotDigit]?.pct.toFixed(1)}%)</span>}
      </div>

      {/* Recent digits strip */}
      <div className="mt-2.5">
        <div className="flex gap-1 flex-wrap">
          <RecentDigitsStrip lastDigit={lastDigit} />
        </div>
      </div>
    </div>
  );
}

// ─── RecentDigitsStrip ────────────────────────────────────────────────────────

function RecentDigitsStrip({ lastDigit }: { lastDigit: number | null }) {
  const [strip, setStrip] = useState<number[]>([]);

  useEffect(() => {
    if (lastDigit !== null) {
      setStrip(prev => [...prev, lastDigit].slice(-30));
    }
  }, [lastDigit]);

  if (strip.length === 0) return <span className="text-[10px] text-gray-700">Waiting for ticks…</span>;

  return (
    <div className="flex gap-1 flex-wrap">
      {strip.map((d, i) => {
        const isNewest = i === strip.length - 1;
        const isEven   = d % 2 === 0;
        return (
          <motion.span
            key={i}
            initial={isNewest ? { scale: 1.4, opacity: 0.6 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2 }}
            className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black font-mono border ${
              isNewest
                ? "bg-violet-500/30 text-violet-200 border-violet-400/50 shadow-[0_0_8px_rgba(167,139,250,0.4)]"
                : isEven
                  ? "bg-emerald-500/12 text-emerald-400 border-emerald-500/20"
                  : "bg-red-500/12 text-red-400 border-red-500/20"
            }`}
          >{d}</motion.span>
        );
      })}
    </div>
  );
}

// ─── TradePanel ───────────────────────────────────────────────────────────────

function fmtTime(epoch: number): string {
  if (!epoch) return "—";
  const d = new Date(epoch * 1000);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function TradePanel({ deriv, fmtCur, showToast }: {
  deriv: ReturnType<typeof useDerivWS>;
  fmtCur: (v: number) => string;
  showToast: (m: string, t?: "success" | "error") => void;
}) {
  const [tradeFilter, setTradeFilter] = useState<"all" | "wins" | "losses">("all");
  const [expandedTrade, setExpandedTrade] = useState<number | null>(null);

  const wins   = deriv.recentTrades.filter(t => (t.profit ?? 0) > 0).length;
  const losses = deriv.recentTrades.filter(t => (t.profit ?? 0) < 0).length;
  const net    = deriv.recentTrades.reduce((s, t) => s + (t.profit ?? 0), 0);
  const wr     = deriv.recentTrades.length > 0 ? (wins / deriv.recentTrades.length) * 100 : 0;

  const filteredTrades = tradeFilter === "wins"
    ? deriv.recentTrades.filter(t => (t.profit ?? 0) > 0)
    : tradeFilter === "losses"
      ? deriv.recentTrades.filter(t => (t.profit ?? 0) < 0)
      : deriv.recentTrades;

  return (
    <>
      {/* ── Active Contracts ─────────────────────────────────── */}
      {deriv.openContracts.length > 0 && (
        <div className={S.card}>
          <div className="flex items-center justify-between mb-3">
            <span className={S.label}><DollarSign size={10} />Active Contracts · {deriv.openContracts.length}</span>
            <button onClick={deriv.refreshPortfolio} className="text-gray-600 hover:text-gray-300 transition-colors"><RefreshCw size={11} /></button>
          </div>
          <div className="space-y-2">
            {deriv.openContracts.map(c => (
              <div key={c.contract_id} className={`rounded-xl border p-3 ${(c.profit ?? 0) >= 0 ? "border-emerald-500/20 bg-emerald-500/5" : "border-red-500/20 bg-red-500/5"}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${(c.profit ?? 0) >= 0 ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25" : "bg-red-500/15 text-red-400 border border-red-500/25"}`}>
                      {(c.profit ?? 0) >= 0 ? "▲ IN PROFIT" : "▼ AT LOSS"}
                    </span>
                    <span className="text-[9px] text-gray-500 font-mono">#{c.contract_id}</span>
                  </div>
                  <button
                    onClick={() => deriv.sellContract(c.contract_id).catch(e => showToast(String(e), "error"))}
                    className="text-[9px] px-2 py-1 rounded-lg bg-red-500/15 text-red-400 border border-red-500/25 hover:bg-red-500/25 font-semibold transition-colors"
                  >Sell Now</button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-white">{c.contract_type}</div>
                    <div className="text-[9px] text-gray-500">{c.symbol} · Stake {fmtCur(c.buy_price)}</div>
                  </div>
                  <div className="text-right">
                    <div className={`font-mono font-bold text-sm ${(c.profit ?? 0) >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {(c.profit ?? 0) >= 0 ? "+" : ""}{fmtCur(c.profit ?? 0)}
                    </div>
                    {c.current_spot && <div className="text-[9px] text-gray-600 font-mono">@ {c.current_spot}</div>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Trade History ─────────────────────────────────────── */}
      <div className={S.card + " !p-0 overflow-hidden"}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.05]">
          <div className="flex items-center gap-2">
            <History size={13} className="text-cyan-400" />
            <span className="text-[13px] font-bold text-white tracking-tight">Trade History</span>
          </div>
          <div className="flex items-center gap-2">
            {deriv.openContracts.length > 0 && (
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" title="Live contracts running" />
            )}
            {deriv.recentTrades.length > 0 && (
              <button
                onClick={() => { deriv.clearRecentTrades(); setTradeFilter("all"); }}
                className="text-[9px] px-2 py-0.5 rounded-lg text-red-400 border border-red-500/20 bg-red-500/[0.08] hover:bg-red-500/15 font-semibold transition-colors"
              >Clear</button>
            )}
          </div>
        </div>

        {/* Stats: large Net P&L left + Win Rate right */}
        <div className="grid grid-cols-2 gap-0 border-b border-white/[0.05]">
          <div className="px-4 py-4 border-r border-white/[0.05]">
            <div className="text-[9px] text-gray-500 mb-1 flex items-center gap-1">
              <TrendingUp size={9} className="text-cyan-500" />Net Profit/Loss
            </div>
            <div className={`font-mono text-2xl font-black leading-none tracking-tight ${net >= 0 ? "text-cyan-400" : "text-red-400"}`}>
              {net >= 0 ? "+" : ""}{fmtCur(net)}
            </div>
            <div className="text-[9px] text-gray-600 mt-1">{deriv.recentTrades.length} settled trade{deriv.recentTrades.length !== 1 ? "s" : ""}</div>
          </div>
          <div className="px-4 py-4 bg-white/[0.015]">
            <div className="text-[9px] text-gray-500 mb-1 flex items-center gap-1">
              <Target size={9} className="text-teal-500" />Win Rate
            </div>
            <div className="font-mono text-2xl font-black leading-none text-teal-400 tracking-tight">
              {wr.toFixed(1)}%
            </div>
            <div className="text-[9px] text-gray-600 mt-1">{wins} wins / {losses} losses</div>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 px-3 py-2.5 border-b border-white/[0.05]">
          {(["all", "wins", "losses"] as const).map(f => (
            <button key={f} onClick={() => setTradeFilter(f)}
              className={`flex items-center gap-1 text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all ${
                tradeFilter === f
                  ? f === "all"   ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                  : f === "wins"  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                  : "bg-red-500/20 text-red-300 border border-red-500/30"
                  : "text-gray-600 hover:text-gray-400 border border-transparent"
              }`}
            >
              {f === "all" ? <History size={9} /> : f === "wins" ? <TrendingUp size={9} /> : <TrendingDown size={9} />}
              {f === "all" ? `All Trades (${deriv.recentTrades.length})`
                : f === "wins" ? `Wins (${wins})`
                : `Losses (${losses})`}
            </button>
          ))}
        </div>

        {/* Trade list */}
        <div className="p-3">
          {filteredTrades.length === 0 ? (
            <div className="text-[11px] text-gray-600 text-center py-8 flex flex-col items-center gap-1.5">
              <History size={20} className="text-gray-800" />
              {deriv.recentTrades.length === 0 ? "No trades yet this session" : `No ${tradeFilter} to show`}
            </div>
          ) : (
            <div className="space-y-2 max-h-[560px] overflow-y-auto pr-0.5">
              {filteredTrades.map(t => {
                const profit = t.profit ?? 0;
                const won = profit > 0;
                const isExpanded = expandedTrade === t.contract_id;
                return (
                  <div key={`${t.transaction_id}-${t.contract_id}`}
                    className={`rounded-xl border overflow-hidden transition-all cursor-pointer ${won
                      ? "border-emerald-500/20 bg-emerald-500/[0.04] hover:bg-emerald-500/[0.07]"
                      : "border-red-500/20 bg-red-500/[0.04] hover:bg-red-500/[0.07]"}`}
                    onClick={() => setExpandedTrade(isExpanded ? null : t.contract_id)}
                  >
                    {/* Row summary */}
                    <div className="flex items-center justify-between px-3 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`text-[8px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider shrink-0 ${won
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : "bg-red-500/20 text-red-400 border border-red-500/30"}`}>
                          {won ? "WON" : "LOST"}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-white truncate">{t.contract_type}</div>
                          <div className="text-[8px] text-gray-500 font-mono truncate">{t.symbol} · {fmtTime(t.purchase_time)}</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-2">
                        <div className={`font-mono font-black text-base ${won ? "text-emerald-400" : "text-red-400"}`}>
                          {won ? "+" : ""}{fmtCur(profit)}
                        </div>
                        <div className="text-[8px] text-gray-600 font-mono">Stake {fmtCur(t.buy_price)}</div>
                      </div>
                    </div>
                    {/* Expanded detail */}
                    {isExpanded && (
                      <div className="px-3 pb-3 pt-1 border-t border-white/[0.06] grid grid-cols-2 gap-x-4 gap-y-1.5">
                        {[
                          ["Contract ID", `#${t.contract_id}`],
                          ["Status", won ? "✓ Completed – Won" : "✗ Completed – Lost"],
                          ["Stake", fmtCur(t.buy_price)],
                          ["Payout", t.sell_price != null ? fmtCur(t.sell_price) : "—"],
                          ["Net P&L", `${won ? "+" : ""}${fmtCur(profit)}`],
                          ["Time", fmtTime(t.purchase_time)],
                        ].map(([label, value]) => (
                          <div key={label}>
                            <div className="text-[8px] text-gray-600 uppercase tracking-wide mb-0.5">{label}</div>
                            <div className={`text-[10px] font-mono font-semibold ${
                              label === "Net P&L" ? (won ? "text-emerald-400" : "text-red-400")
                              : label === "Status" ? (won ? "text-emerald-400" : "text-red-400")
                              : "text-gray-300"}`}>{value}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ─── VolatilityGuide component ───────────────────────────────────────────────
function VolatilityGuide({ strategyId }: { strategyId: string }) {
  const [open, setOpen] = useState(false);
  const guide = VOLATILITY_GUIDE[strategyId];
  if (!guide) return null;
  const SYMBOL_LABELS: Record<string, string> = {
    R_10: "V10", R_25: "V25", R_50: "V50", R_75: "V75", R_100: "V100",
    "1HZ10V": "V10(1s)", "1HZ25V": "V25(1s)", "1HZ50V": "V50(1s)", "1HZ75V": "V75(1s)", "1HZ100V": "V100(1s)",
  };
  return (
    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] overflow-hidden">
      <button onClick={() => setOpen(v => !v)} className="w-full flex items-center justify-between px-4 py-3 text-left">
        <div className="flex items-center gap-2">
          <BarChart2 size={12} className="text-amber-400" />
          <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">Best Volatility for this Strategy</span>
        </div>
        <ChevronDown size={13} className={`text-amber-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-3">
          <div>
            <div className="text-[9px] text-gray-500 uppercase tracking-wider mb-1.5 font-semibold">✅ Best Indices</div>
            <div className="flex flex-wrap gap-1.5">
              {guide.best.map(s => (
                <span key={s} className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">{SYMBOL_LABELS[s] ?? s}</span>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[9px] text-gray-500 uppercase tracking-wider mb-1.5 font-semibold">⚠️ Avoid</div>
            <div className="flex flex-wrap gap-1.5">
              {guide.avoid.map(s => (
                <span key={s} className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-red-500/15 text-red-300 border border-red-500/25">{SYMBOL_LABELS[s] ?? s}</span>
              ))}
            </div>
          </div>
          <p className="text-[10px] text-gray-400 leading-relaxed">{guide.why}</p>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function DerivPage() {
  const deriv    = useDerivWS();
  const [location] = useLocation();

  // ── Strategy
  const [activeStrategy, setActiveStrategy] = useState("bouncex");
  const [strategyModal,  setStrategyModal]  = useState<string | null>(null);
  const [strategyToggles, setStrategyToggles] = useState<Record<string, boolean>>({
    bouncex: true, shield: true, differs: true,
    snipex: false, edgex: false, accux: false, scalp: false,
  });

  // ── BounceX
  const [hybridMarket,       setHybridMarket]       = useState("R_100");
  const [hybridDuration,     setHybridDuration]     = useState(15);
  const [hybridHigherStake,  setHybridHigherStake]  = useState("1");
  const [hybridLowerStake,   setHybridLowerStake]   = useState("1");
  const [hybridBarrierType,  setHybridBarrierType]  = useState<"offset" | "absolute">("offset");
  const [hybridHigherOffset, setHybridHigherOffset] = useState(0.12);
  const [hybridLowerOffset,  setHybridLowerOffset]  = useState(0.12);
  const [hybridHalfBarrier,  setHybridHalfBarrier]  = useState(false);
  const [hybridBarrierHigh,  setHybridBarrierHigh]  = useState<number | null>(null);
  const [hybridBarrierLow,   setHybridBarrierLow]   = useState<number | null>(null);
  const [hybridAutoEnabled,  setHybridAutoEnabled]  = useState(false);
  const [hybridAutoMinConf,  setHybridAutoMinConf]  = useState(70);
  const [hybridAutoCount,    setHybridAutoCount]    = useState(5);
  const [hybridAutoFired,    setHybridAutoFired]    = useState(0);
  const [hybridBuying,       setHybridBuying]       = useState<"higher" | "lower" | "both" | null>(null);
  const hybridFiringRef    = useRef(false);
  const hybridAutoRef      = useRef(false);
  const lastAutoTradeRef   = useRef(0);
  const hybridConfidenceRef = useRef(0); // always-current confidence for async loops
  const hybridDurationRef   = useRef(0); // always-current trade duration (seconds)

  // ── Snipe
  const [tradexSymbol,    setTradexSymbol]    = useState("R_10");
  const [tradexType,      setTradexType]      = useState("DIGITMATCH");
  const [tradexBarrier,   setTradexBarrier]   = useState("1");
  const [tradexStake,     setTradexStake]     = useState("1");
  const [tradexFireCount, setTradexFireCount] = useState(5);
  const [tradexFiring,    setTradexFiring]    = useState(false);

  // ── Edge
  const [millxSymbol,  setMillxSymbol]  = useState("R_10");
  const [millxType,    setMillxType]    = useState("DIGITOVER");
  const [millxBarrier, setMillxBarrier] = useState("4");
  const [millxStake,   setMillxStake]   = useState("1");

  // ── Digit
  const [digitSymbol,  setDigitSymbol]  = useState("R_10");
  const [digitType,    setDigitType]    = useState("DIGITEVEN");
  const [digitBarrier, setDigitBarrier] = useState("5");
  const [digitStake,   setDigitStake]   = useState("1");

  // ── Accu
  const [accumSymbol,      setAccumSymbol]      = useState("1HZ10V");
  const [accumGrowth,      setAccumGrowth]      = useState(0.03);
  const [accumStake,       setAccumStake]       = useState("10");
  const [accumTpEnabled,   setAccumTpEnabled]   = useState(false);
  const [accumTakeProfit,  setAccumTakeProfit]  = useState("2.00");
  const [accumAutoEnabled, setAccumAutoEnabled] = useState(false);
  const [accumAutoCount,   setAccumAutoCount]   = useState(3);
  const [accumAutoRunning, setAccumAutoRunning] = useState(false);
  const [accumAutoResults, setAccumAutoResults] = useState({ done: 0, won: 0, lost: 0, pnl: 0 });
  const accumAutoRunningRef = useRef(false);
  const accumAutoStopRef    = useRef(false);
  // Always-fresh refs so async auto-loop can read latest contract state
  const openContractsRef  = useRef(deriv.openContracts);
  const recentTradesRef   = useRef(deriv.recentTrades);

  // ── Rise
  const [botStake,      setBotStake]      = useState("1");
  const [tradeCount,    setTradeCount]    = useState(4);
  const [tradesRunning, setTradesRunning] = useState(false);
  const [tradeResults,  setTradeResults]  = useState({ won: 0, lost: 0, pnl: 0 });
  const stopTradesRef = useRef(false);

  // ── Shield
  const [shieldMarket,        setShieldMarket]        = useState("R_100");
  const [shieldDuration,      setShieldDuration]      = useState(15);
  const [shieldStake,         setShieldStake]         = useState("1");
  const [shieldBarrierOffset, setShieldBarrierOffset] = useState(0.12);
  const [shieldBuying,        setShieldBuying]        = useState(false);
  const [shieldRecovery,      setShieldRecovery]      = useState(false);
  const [shieldLastResult,    setShieldLastResult]    = useState<"win" | "loss" | null>(null);
  const [shieldAutoCount,     setShieldAutoCount]     = useState(3);
  const [shieldAutoMinConf,   setShieldAutoMinConf]   = useState(65);
  const [shieldAutoRunning,   setShieldAutoRunning]   = useState(false);
  const [shieldAutoResults,   setShieldAutoResults]   = useState({ placed: 0, pnl: 0 });
  const shieldAutoStopRef   = useRef(false);
  const shieldConfRef       = useRef(50);
  const shieldMinConfRef    = useRef(65);

  // ── DiffersX
  const [differsSymbol,      setDiffersSymbol]      = useState("R_10");
  const [differsBarrier,     setDiffersBarrier]     = useState("5");
  const [differsStake,       setDiffersStake]       = useState("1");
  const [differsLastDigit,   setDiffersLastDigit]   = useState<number | null>(null);
  const [differsAutoCount,   setDiffersAutoCount]   = useState(5);
  const [differsAutoMinConf, setDiffersAutoMinConf] = useState(65);
  const [differsAutoRunning, setDiffersAutoRunning] = useState(false);
  const [differsResults,     setDiffersResults]     = useState({ won: 0, lost: 0, pnl: 0 });
  const differsStopRef = useRef(false);
  const [differsAutoMode,         setDiffersAutoMode]         = useState<"intelligent" | "random" | "selected" | "burst" | null>(null);
  const [differsIntelligentToggle,setDiffersIntelligentToggle]= useState(false);
  const [differsAccelerate,       setDiffersAccelerate]       = useState(false);
  const differsInstantRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [differsInstantActive,    setDiffersInstantActive]    = useState(false);
  const [differsLastAutoDigit,    setDiffersLastAutoDigit]    = useState<number | null>(null);

  // ── Scalp
  const [scalpSymbol,     setScalpSymbol]     = useState("R_10");
  const [scalpType,       setScalpType]       = useState("DIGITMATCH");
  const [scalpBarrier,    setScalpBarrier]    = useState("7");
  const [scalpStake,      setScalpStake]      = useState("1");
  const [scalpCount,      setScalpCount]      = useState(5);
  const [scalpInterval,   setScalpInterval]   = useState(2);
  const [scalpRunning,    setScalpRunning]    = useState(false);
  const [scalpResults,    setScalpResults]    = useState({ won: 0, lost: 0, pnl: 0 });
  const scalpStopRef = useRef(false);
  // ── Blitz Auto-Bot
  const [blitzAutoMode,      setBlitzAutoMode]      = useState<string | null>(null);
  const [blitzAutoCount,     setBlitzAutoCount]     = useState(10);
  const [blitzAutoStake,     setBlitzAutoStake]     = useState("0.35");
  const [blitzAutoRunning,   setBlitzAutoRunning]   = useState(false);
  const [blitzScanPhase,     setBlitzScanPhase]     = useState<"idle" | "scanning" | "trading">("idle");
  const [blitzScanCountdown, setBlitzScanCountdown] = useState(30);
  const [blitzActiveDig,     setBlitzActiveDig]     = useState<number | null>(null);
  const [blitzAutoResults,   setBlitzAutoResults]   = useState({ won: 0, lost: 0, pnl: 0 });
  const blitzStopRef        = useRef(false);
  const blitzAutoRunningRef = useRef(false); // ref guard prevents double-trigger from rapid clicks
  const scalpTicksRef  = useRef<number[]>([]);

  // ── Risk Limits
  const [riskMaxLoss,  setRiskMaxLoss]  = useState(10);
  const [riskStopped,  setRiskStopped]  = useState(false);
  const riskStoppedRef = useRef(false); // always-current — readable inside async loops
  const [riskEditOpen, setRiskEditOpen] = useState(false);
  const [showRiskOnboard,   setShowRiskOnboard]   = useState(false);
  const [riskOnboardInput,  setRiskOnboardInput]  = useState("10");

  // ── Common
  const [buying,    setBuying]    = useState(false);
  const [toast,     setToast]     = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Derived tick data
  const tradexDigits  = deriv.tickHistory[tradexSymbol]  || [];
  const digitHistory  = deriv.tickHistory[digitSymbol]   || [];
  const tradexSignal  = useDigitSignal(tradexDigits, 65);
  const signal        = useDigitSignal(digitHistory, 65);

  // Live last digit for Snipe (derived from latest quote)
  const tradexLastQuote  = deriv.ticks[tradexSymbol]?.quote ?? null;
  const tradexLastDigit  = useMemo(() => {
    if (tradexLastQuote === null) return null;
    const s = tradexLastQuote.toFixed(5);
    return parseInt(s[s.length - 1]);
  }, [tradexLastQuote]);

  // BounceX — use real price history
  const hybridPrices  = deriv.priceHistory[hybridMarket] || [];
  const hybridMoves   = useMemo(() => {
    const moves: ("H" | "L")[] = [];
    for (let i = 1; i < hybridPrices.length; i++) moves.push(hybridPrices[i] > hybridPrices[i - 1] ? "H" : "L");
    return moves.slice(-50);
  }, [hybridPrices]);

  const hybridHCount     = useMemo(() => hybridMoves.filter(m => m === "H").length, [hybridMoves]);
  const hybridHPct       = hybridMoves.length > 0 ? Math.round((hybridHCount / hybridMoves.length) * 100) : 50;
  const hybridLPct       = 100 - hybridHPct;
  const currentSpot      = hybridPrices[hybridPrices.length - 1] ?? 0;

  // Initialize fixed barriers once a price arrives (only if not yet set)
  useEffect(() => {
    if (currentSpot > 0 && hybridBarrierHigh === null) {
      const ho = hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset;
      const lo = hybridHalfBarrier ? hybridLowerOffset  / 2 : hybridLowerOffset;
      setHybridBarrierHigh(currentSpot + ho);
      setHybridBarrierLow(currentSpot - lo);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSpot]);

  // Reset barriers whenever offsets or half-barrier toggle change
  useEffect(() => {
    if (currentSpot > 0) {
      const ho = hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset;
      const lo = hybridHalfBarrier ? hybridLowerOffset  / 2 : hybridLowerOffset;
      setHybridBarrierHigh(currentSpot + ho);
      setHybridBarrierLow(currentSpot - lo);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hybridHigherOffset, hybridLowerOffset, hybridHalfBarrier]);

  // Prediction = which side price is currently on (or tick momentum if inside channel)
  const hybridPrediction: "HIGHER" | "LOWER" = useMemo(() => {
    if (hybridBarrierHigh !== null && currentSpot > hybridBarrierHigh) return "HIGHER";
    if (hybridBarrierLow  !== null && currentSpot < hybridBarrierLow)  return "LOWER";
    return hybridHPct >= hybridLPct ? "HIGHER" : "LOWER";
  }, [hybridBarrierHigh, hybridBarrierLow, currentSpot, hybridHPct, hybridLPct]);

  // Confidence = barrier-position based:
  // Outside the channel = HIGH confidence (good time to fire both)
  // Inside the channel  = LOW confidence (both contracts at risk)
  const hybridConfidence = useMemo(() => {
    if (!hybridBarrierHigh || !hybridBarrierLow || currentSpot === 0) return 50;
    const channelWidth = hybridBarrierHigh - hybridBarrierLow;
    const halfWidth    = channelWidth / 2;
    if (halfWidth <= 0) return 50;

    if (currentSpot > hybridBarrierHigh) {
      // Above upper barrier — one contract already winning side
      const excess = currentSpot - hybridBarrierHigh;
      return Math.min(92, Math.round(72 + (excess / halfWidth) * 18));
    } else if (currentSpot < hybridBarrierLow) {
      // Below lower barrier — same
      const excess = hybridBarrierLow - currentSpot;
      return Math.min(92, Math.round(72 + (excess / halfWidth) * 18));
    } else {
      // Inside the channel — danger zone, both contracts exposed
      const center     = (hybridBarrierHigh + hybridBarrierLow) / 2;
      const distCenter = Math.abs(currentSpot - center);
      const depth      = 1 - (distCenter / halfWidth); // 0 at barrier edge, 1 at center
      return Math.round(48 - depth * 28); // 48 at edge → 20 at dead center
    }
  }, [hybridBarrierHigh, hybridBarrierLow, currentSpot]);

  // Barrier Fit — typical absolute price displacement over the contract duration (in ticks ≈ seconds)
  // Used to warn when the barrier is wider than the market typically moves in that window.
  const hybridTypicalDisplace = useMemo(() => {
    const prices = deriv.priceHistory[hybridMarket] || [];
    const step = Math.max(1, hybridDuration);
    if (prices.length < step + 5) return null;
    const displacements: number[] = [];
    for (let i = step; i < prices.length; i++) displacements.push(Math.abs(prices[i] - prices[i - step]));
    if (displacements.length === 0) return null;
    return displacements.reduce((a, b) => a + b, 0) / displacements.length;
  }, [deriv.priceHistory, hybridMarket, hybridDuration]);

  // Shield confidence — low avg price-change vs barrier offset = stable = good for hedge
  const shieldPrices = deriv.priceHistory[shieldMarket] || [];
  const shieldConf = useMemo(() => {
    if (shieldPrices.length < 50) return 50;
    const last = shieldPrices.slice(-50);

    // Tick-to-tick absolute moves (what actually determines barrier clearance)
    const moves: number[] = [];
    for (let i = 1; i < last.length; i++) moves.push(Math.abs(last[i] - last[i - 1]));
    if (moves.length < 10) return 50;

    // 50-tick baseline avg — the market's own typical activity level
    const baseAvg   = moves.reduce((a: number, b: number) => a + b, 0) / moves.length;
    // Recent 10-tick snapshot — what is market doing RIGHT NOW
    const recent    = moves.slice(-10);
    const recentAvg = recent.reduce((a: number, b: number) => a + b, 0) / recent.length;

    // Activity ratio: current vs baseline, on logarithmic scale so it can't saturate
    // 1.0× baseline → 65% | 1.5× → 75% | 2× → 82% | 3×+ → 92% (genuinely exceptional)
    const activityRatio = recentAvg / (baseAvg || 0.0001);
    const activityScore = Math.round(65 + Math.log(activityRatio) * 25);

    // Barrier accessibility: penalise only if typical moves can't plausibly reach barrier
    const expectedDisplacement = baseAvg * Math.sqrt(shieldDuration);
    const accessibility        = Math.min(1, expectedDisplacement / (shieldBarrierOffset || 0.001));
    const barrierPenalty       = accessibility < 1 ? Math.round((1 - accessibility) * 20) : 0;

    return Math.max(20, Math.min(92, activityScore - barrierPenalty));
  }, [shieldPrices, shieldBarrierOffset, shieldDuration]);

  const shieldTypicalDisplace = useMemo(() => {
    const step = Math.max(1, shieldDuration);
    if (shieldPrices.length < step + 5) return null;
    const displacements: number[] = [];
    for (let i = step; i < shieldPrices.length; i++) displacements.push(Math.abs(shieldPrices[i] - shieldPrices[i - step]));
    if (displacements.length === 0) return null;
    return displacements.reduce((a, b) => a + b, 0) / displacements.length;
  }, [shieldPrices, shieldDuration]);

  // DiffersX confidence — rarity of target digit in recent history
  const differsTicks = deriv.tickHistory[differsSymbol] || [];
  const differsConf = useMemo(() => {
    if (differsTicks.length < 50) return 50;
    const last = differsTicks.slice(-50);
    const freq = last.filter((d: number) => d === parseInt(differsBarrier)).length / last.length;
    return Math.max(5, Math.min(95, Math.round(50 + (0.10 - freq) * 450)));
  }, [differsTicks, differsBarrier]);

  // Edge ticks & confidence — % of digits above/below barrier
  const edgeTicks = deriv.tickHistory[millxSymbol] || [];
  const edgeLastDigit = edgeTicks.length > 0 ? edgeTicks[edgeTicks.length - 1] : null;
  const edgeConf = useMemo(() => {
    if (edgeTicks.length < 50) return 50;
    const last = edgeTicks.slice(-20);
    const barrier = parseInt(millxBarrier);
    const above = last.filter((d: number) => d > barrier).length;
    const below = last.filter((d: number) => d < barrier).length;
    if (millxType === "DIGITOVER") return Math.round((above / last.length) * 100);
    return Math.round((below / last.length) * 100);
  }, [edgeTicks, millxBarrier, millxType]);

  // OVER 0 / UNDER 9 dedicated analysis (highest-probability Edge trades)
  const edgeOver0Analysis = useMemo(() => {
    if (edgeTicks.length < 50) return null;
    const last50 = edgeTicks.slice(-50);
    const hits = last50.filter((d: number) => d > 0).length;
    const pct = Math.round((hits / last50.length) * 100);
    let streak = 0;
    for (let i = edgeTicks.length - 1; i >= 0; i--) {
      if (edgeTicks[i] > 0) streak++; else break;
    }
    const digit0Count = last50.filter((d: number) => d === 0).length;
    return { pct, streak, digit0Count, sample: last50.length };
  }, [edgeTicks]);

  const edgeUnder9Analysis = useMemo(() => {
    if (edgeTicks.length < 50) return null;
    const last50 = edgeTicks.slice(-50);
    const hits = last50.filter((d: number) => d < 9).length;
    const pct = Math.round((hits / last50.length) * 100);
    let streak = 0;
    for (let i = edgeTicks.length - 1; i >= 0; i--) {
      if (edgeTicks[i] < 9) streak++; else break;
    }
    const digit9Count = last50.filter((d: number) => d === 9).length;
    return { pct, streak, digit9Count, sample: last50.length };
  }, [edgeTicks]);

  const edgeOver1Analysis = useMemo(() => {
    if (edgeTicks.length < 50) return null;
    const last50 = edgeTicks.slice(-50);
    const hits = last50.filter((d: number) => d > 1).length;
    const pct = Math.round((hits / last50.length) * 100);
    let streak = 0;
    for (let i = edgeTicks.length - 1; i >= 0; i--) {
      if (edgeTicks[i] > 1) streak++; else break;
    }
    const killCount = last50.filter((d: number) => d <= 1).length;
    return { pct, streak, killCount, sample: last50.length };
  }, [edgeTicks]);

  const edgeUnder8Analysis = useMemo(() => {
    if (edgeTicks.length < 50) return null;
    const last50 = edgeTicks.slice(-50);
    const hits = last50.filter((d: number) => d < 8).length;
    const pct = Math.round((hits / last50.length) * 100);
    let streak = 0;
    for (let i = edgeTicks.length - 1; i >= 0; i--) {
      if (edgeTicks[i] < 8) streak++; else break;
    }
    const killCount = last50.filter((d: number) => d >= 8).length;
    return { pct, streak, killCount, sample: last50.length };
  }, [edgeTicks]);

  // Scalp ticks for live digit grid
  const scalpTicks = deriv.tickHistory[scalpSymbol] || [];
  const scalpLastDigit = scalpTicks.length > 0 ? scalpTicks[scalpTicks.length - 1] : null;
  const scalpConf = useMemo(() => {
    if (scalpTicks.length < 50) return 50;
    const last = scalpTicks.slice(-50);
    const barrier = parseInt(scalpBarrier);
    if (scalpType === "DIGITMATCH") { const f = last.filter((d: number) => d === barrier).length / last.length; return Math.max(5, Math.min(95, Math.round(f * 500))); }
    if (scalpType === "DIGITDIFF")  { const f = last.filter((d: number) => d === barrier).length / last.length; return Math.max(5, Math.min(95, Math.round(50 + (0.10 - f) * 450))); }
    if (scalpType === "DIGITOVER")  { return Math.round(last.filter((d: number) => d > barrier).length / last.length * 100); }
    if (scalpType === "DIGITUNDER") { return Math.round(last.filter((d: number) => d < barrier).length / last.length * 100); }
    if (scalpType === "DIGITEVEN")  { return Math.round(last.filter((d: number) => d % 2 === 0).length / last.length * 100); }
    if (scalpType === "DIGITODD")   { return Math.round(last.filter((d: number) => d % 2 !== 0).length / last.length * 100); }
    return 50;
  }, [scalpTicks, scalpBarrier, scalpType]);

  // Keep ref in sync so the async blitz bot can always read live ticks
  useEffect(() => { scalpTicksRef.current = scalpTicks; }, [scalpTicks]);

  // Digit frequency table — same 50-tick window as the live digit grid so they always agree
  const blitzDigitFreqs = useMemo(() => {
    const last = scalpTicks.slice(-50);
    if (last.length === 0) return Array(10).fill(10) as number[];
    return Array.from({ length: 10 }, (_, d) =>
      Math.round(last.filter((x: number) => x === d).length / last.length * 100)
    );
  }, [scalpTicks]);

  const blitzBestDiffersDigit = useMemo(() => {
    const min = Math.min(...blitzDigitFreqs);
    return blitzDigitFreqs.indexOf(min);
  }, [blitzDigitFreqs]);

  // The 5 selectable options, sorted best-first by historical win rate — same 50-tick window as digit grid
  const blitzOptions = useMemo(() => {
    const last = scalpTicks.slice(-50);
    if (last.length < 20) return [] as { id: string; label: string; contract: string; barrier: string; winRate: number; color: string; desc: string }[];
    const n = last.length;
    const over0  = Math.round(last.filter((d: number) => d > 0).length / n * 100);
    const over1  = Math.round(last.filter((d: number) => d > 1).length / n * 100);
    const under8 = Math.round(last.filter((d: number) => d < 8).length / n * 100);
    const under9 = Math.round(last.filter((d: number) => d < 9).length / n * 100);
    const diffFreq = blitzDigitFreqs[blitzBestDiffersDigit];
    const diffWin  = 100 - diffFreq;
    return [
      { id: "OVER0",   label: "OVER 0",                           contract: "DIGITOVER",  barrier: "0",                           winRate: over0,  color: "#34d399", desc: "Digits 1–9"                       },
      { id: "OVER1",   label: "OVER 1",                           contract: "DIGITOVER",  barrier: "1",                           winRate: over1,  color: "#34d399", desc: "Digits 2–9"                       },
      { id: "UNDER8",  label: "UNDER 8",                          contract: "DIGITUNDER", barrier: "8",                           winRate: under8, color: "#60a5fa", desc: "Digits 0–7"                       },
      { id: "UNDER9",  label: "UNDER 9",                          contract: "DIGITUNDER", barrier: "9",                           winRate: under9, color: "#60a5fa", desc: "Digits 0–8"                       },
      { id: "DIFFERS", label: `DIFFERS ${blitzBestDiffersDigit}`, contract: "DIGITDIFF",  barrier: String(blitzBestDiffersDigit), winRate: diffWin, color: "#f59e0b", desc: `Digit ${blitzBestDiffersDigit} at ${diffFreq}%` },
    ].sort((a, b) => b.winRate - a.winRate);
  }, [scalpTicks, blitzDigitFreqs, blitzBestDiffersDigit]);

  // Snipe confidence — cold/hot digit rarity
  const snipexConf = useMemo(() => {
    if (!tradexSignal || tradexSignal.sampleSize < 50) return 50;
    const freq = tradexSignal.digitFreq.find((f: DigitFrequency) => f.digit === parseInt(tradexBarrier));
    if (!freq) return 50;
    if (tradexType === "DIGITMATCH") return Math.max(5, Math.min(95, Math.round(freq.pct * 5)));
    return Math.max(5, Math.min(95, Math.round(50 + (10 - freq.pct) * 4)));
  }, [tradexSignal, tradexBarrier, tradexType]);

  // Vault confidence — measures tick-to-tick movement, NOT price level deviation.
  // Accumulators knock out on large SINGLE-TICK moves, not on trending price direction.
  // High confidence = small, consistent tick moves. Low = recent spikes present.
  const accuxConf = useMemo(() => {
    const prices = deriv.priceHistory[accumSymbol] || [];
    if (prices.length < 50) return 50;
    const last = prices.slice(-50);

    // Tick-to-tick absolute changes — this is what knocks out an accumulator
    const moves: number[] = [];
    for (let i = 1; i < last.length; i++) moves.push(Math.abs(last[i] - last[i - 1]));
    if (moves.length < 10) return 50;

    const priceLevel = Math.max(last[last.length - 1] || 9000, 1);

    // Recent stability: average of last 20 tick moves (smooth enough not to bounce on every tick)
    const recent20  = moves.slice(-20);
    const recentAvg = recent20.reduce((a: number, b: number) => a + b, 0) / recent20.length;

    // Spike memory: worst single tick in last 30 ticks (lingers so confidence recovers gradually)
    const last30moves = moves.slice(-30);
    const maxSpike    = Math.max(...last30moves);

    // Convert to basis points relative to price level (works across all Deriv indices)
    const recentBp = (recentAvg / priceLevel) * 10000;

    // Base stability score:
    // ~1bp/tick (quiet market) → ~80%  |  ~3bp/tick → ~60%  |  ~8bp+ → ~10%
    const stabilityScore = Math.max(0, 90 - recentBp * 10);

    // Spike penalty: only kicks in if the max spike was >2.5× the recent average
    const spikeRatio   = maxSpike / (recentAvg || 1);
    const spikePenalty = spikeRatio > 2.5 ? Math.min(30, (spikeRatio - 2.5) * 6) : 0;

    return Math.max(10, Math.min(90, Math.round(stabilityScore - spikePenalty)));
  }, [deriv.priceHistory, accumSymbol]);

  const settledPnL   = useMemo(() => deriv.recentTrades.reduce((s, t) => s + (t.profit ?? 0), 0), [deriv.recentTrades]);
  const unrealizedPnL = useMemo(() => deriv.openContracts.reduce((s, c) => s + (c.profit ?? 0), 0), [deriv.openContracts]);
  const netPnL = settledPnL + unrealizedPnL;
  const fmtCur = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(2);

  // ── Subscriptions
  useEffect(() => {
    if (deriv.status !== "authorized") return;
    deriv.subscribeTicks(hybridMarket);
  }, [deriv.status, hybridMarket]);

  useEffect(() => {
    if (deriv.status !== "authorized") return;
    [tradexSymbol, millxSymbol, digitSymbol, accumSymbol].forEach(s => deriv.subscribeTicks(s));
  }, [deriv.status, tradexSymbol, millxSymbol, digitSymbol, accumSymbol]);

  useEffect(() => {
    if (deriv.status !== "authorized") return;
    [shieldMarket, scalpSymbol, differsSymbol].forEach(s => deriv.subscribeTicks(s));
  }, [deriv.status, shieldMarket, scalpSymbol, differsSymbol]);

  // ── Vault take-profit auto-sell watcher
  useEffect(() => {
    if (!accumTpEnabled) return;
    const tp = parseFloat(accumTakeProfit);
    if (isNaN(tp) || tp <= 0) return;
    const accumContracts = deriv.openContracts.filter(c => c.contract_type === "ACCU");
    for (const c of accumContracts) {
      if ((c.profit ?? 0) >= tp) {
        deriv.sellContract(c.contract_id).then(() => {
          showToast(`Vault TP hit! Sold at +$${(c.profit ?? 0).toFixed(2)}`);
        }).catch(e => showToast(`TP sell failed: ${String(e)}`, "error"));
      }
    }
  }, [deriv.openContracts, accumTpEnabled, accumTakeProfit]);

  // Keep live refs in sync so async auto-loop always reads fresh state
  useEffect(() => { openContractsRef.current = deriv.openContracts; }, [deriv.openContracts]);
  useEffect(() => { recentTradesRef.current  = deriv.recentTrades;  }, [deriv.recentTrades]);

  // DiffersX — track last digit for glow animation
  useEffect(() => {
    if (differsTicks.length === 0) return;
    const d = differsTicks[differsTicks.length - 1];
    setDiffersLastDigit(d);
    const t = setTimeout(() => setDiffersLastDigit(null), 1400);
    return () => clearTimeout(t);
  }, [differsTicks.length]);

  // Risk limit auto-stop
  useEffect(() => {
    if (riskMaxLoss > 0 && netPnL <= -riskMaxLoss && !riskStopped) {
      setRiskStopped(true);
      setToast({ msg: `Risk limit hit: -$${riskMaxLoss} reached. Trading paused.`, type: "error" });
      setTimeout(() => setToast(null), 6000);
    }
  }, [netPnL, riskMaxLoss]);

  // Risk onboarding — show once after first auth (localStorage gate)
  useEffect(() => {
    if (deriv.status === "authorized" && !localStorage.getItem("mmx_risk_onboarded")) {
      const t = setTimeout(() => setShowRiskOnboard(true), 900);
      return () => clearTimeout(t);
    }
  }, [deriv.status]);

  // Keep Shield refs current so async loops always read live values
  useEffect(() => { shieldConfRef.current    = shieldConf;        }, [shieldConf]);
  useEffect(() => { shieldMinConfRef.current = shieldAutoMinConf; }, [shieldAutoMinConf]);
  useEffect(() => { riskStoppedRef.current  = riskStopped;        }, [riskStopped]);

  // ── BounceX auto-trade (respects count limit)
  useEffect(() => { hybridAutoRef.current = hybridAutoEnabled; }, [hybridAutoEnabled]);
  useEffect(() => {
    if (!hybridAutoRef.current || deriv.status !== "authorized" || hybridFiringRef.current) return;
    if (fusionAutoRunningRef.current) return; // never fire passively while manual auto-trader is running
    if (hybridConfidence < hybridAutoMinConf) return;
    if (hybridAutoCount > 0 && hybridAutoFired >= hybridAutoCount) return;
    const now = Date.now();
    if (now - lastAutoTradeRef.current < hybridDuration * 900) return;
    lastAutoTradeRef.current = now;
    setHybridAutoFired(f => f + 1);
    buyHybridBoth();
  }, [hybridMoves]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Clock
  const [clockTime, setClockTime] = useState("");
  useEffect(() => {
    const tick = () => setClockTime(new Date().toUTCString().slice(17, 25) + " UTC");
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, []);

  // ─── Handlers ──────────────────────────────────────────────────────────────

  async function buyHybrid(direction: "higher" | "lower") {
    if (hybridFiringRef.current || deriv.status !== "authorized") return;
    if (riskStopped) { showToast("Risk limit reached — resume in the sidebar to continue.", "error"); return; }
    hybridFiringRef.current = true;
    setHybridBuying(direction);
    try {
      const isH        = direction === "higher";
      const stake      = parseFloat(isH ? hybridHigherStake : hybridLowerStake) || 1;
      const rawOffset  = isH ? hybridHigherOffset : hybridLowerOffset;
      const offset     = hybridHalfBarrier ? rawOffset / 2 : rawOffset;
      const barrierStr = isH ? `+${offset.toFixed(2)}` : `-${offset.toFixed(2)}`;
      // Snapshot current spot so chart barriers can be pinned to this trade
      const entrySpot  = deriv.ticks[hybridMarket]?.quote ?? 0;
      const r = await deriv.buyContract({ contract_type: isH ? "CALL" : "PUT", symbol: hybridMarket, duration: hybridDuration, duration_unit: "s", amount: stake, basis: "stake", currency: deriv.balance?.currency || "USD", barrier: barrierStr }, stake);
      // Pin the chart barrier on the traded side so it reflects the actual contract
      if (entrySpot > 0) {
        if (isH) setHybridBarrierHigh(entrySpot + offset);
        else      setHybridBarrierLow(entrySpot - offset);
      }
      showToast(`${direction.toUpperCase()} #${r.contract_id} placed · barrier ${barrierStr} · entry ${entrySpot.toFixed(2)}`);
    } catch (e) { showToast(String(e), "error"); }
    finally { hybridFiringRef.current = false; setHybridBuying(null); }
  }

  const buyHybridBoth = useCallback(async () => {
    if (hybridFiringRef.current || deriv.status !== "authorized") return;
    hybridFiringRef.current = true; setHybridBuying("both");
    try {
      const hs  = parseFloat(hybridHigherStake) || 1;
      const ls  = parseFloat(hybridLowerStake)  || 1;
      const ho  = hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset;
      const lo  = hybridHalfBarrier ? hybridLowerOffset  / 2 : hybridLowerOffset;
      const hBar = `+${ho.toFixed(2)}`;
      const lBar = `-${lo.toFixed(2)}`;
      // Snapshot the live spot RIGHT NOW so the chart barriers match the actual contract
      const entrySpot = deriv.ticks[hybridMarket]?.quote ?? 0;
      const base = { symbol: hybridMarket, duration: hybridDuration, duration_unit: "s", basis: "stake", currency: deriv.balance?.currency || "USD" };
      await Promise.all([
        deriv.buyContract({ ...base, contract_type: "CALL", amount: hs, barrier: hBar }, hs),
        deriv.buyContract({ ...base, contract_type: "PUT",  amount: ls, barrier: lBar }, ls),
      ]);
      // Update chart barriers to exactly match what was sent to Deriv
      if (entrySpot > 0) {
        setHybridBarrierHigh(entrySpot + ho);
        setHybridBarrierLow(entrySpot - lo);
      }
      showToast(`Higher +${ho.toFixed(2)} & Lower -${lo.toFixed(2)} placed · entry ${entrySpot.toFixed(2)}`);
    } catch (e) { showToast(String(e), "error"); }
    finally { hybridFiringRef.current = false; setHybridBuying(null); }
  }, [deriv, hybridMarket, hybridDuration, hybridHigherStake, hybridLowerStake, hybridHigherOffset, hybridLowerOffset, hybridHalfBarrier]);

  const buyDigit = useCallback(async (symbol: string, type: string, barrier: string, stake: string) => {
    setBuying(true);
    const needsBarrier = ["DIGITMATCH","DIGITOVER","DIGITUNDER","DIGITDIFF"].includes(type);
    const s = parseFloat(stake) || 1;
    const params: Record<string, unknown> = { amount: s, basis: "stake", contract_type: type, currency: deriv.balance?.currency || "USD", duration: 1, duration_unit: "t", symbol };
    if (needsBarrier) params.barrier = barrier;
    try {
      const r = await deriv.buyContract(params, s);
      showToast(`#${r.contract_id} placed · $${r.buy_price.toFixed(2)}`);
    } catch (e) { showToast(String(e), "error"); }
    finally { setBuying(false); }
  }, [deriv]);

  const buyAccum = useCallback(async () => {
    setBuying(true);
    const s = parseFloat(accumStake) || 10;
    try {
      const r = await deriv.buyContract({ amount: s, basis: "stake", contract_type: "ACCU", currency: deriv.balance?.currency || "USD", growth_rate: accumGrowth, symbol: accumSymbol }, s);
      showToast(`Accu #${r.contract_id} running!`);
    } catch (e) { showToast(String(e), "error"); }
    finally { setBuying(false); }
  }, [deriv, accumStake, accumGrowth, accumSymbol]);

  // Poll until a contract settles (leaves openContracts), then return win/loss
  const waitForSettlement = useCallback((contractId: number, timeoutMs = 300_000): Promise<"won" | "lost" | "timeout"> => {
    return new Promise(resolve => {
      const start = Date.now();
      const iv = setInterval(() => {
        if (accumAutoStopRef.current)                { clearInterval(iv); resolve("timeout"); return; }
        if (Date.now() - start > timeoutMs)          { clearInterval(iv); resolve("timeout"); return; }
        const stillOpen = openContractsRef.current.some(c => c.contract_id === contractId);
        if (!stillOpen) {
          clearInterval(iv);
          // Give recentTrades one extra tick to update before reading result
          setTimeout(() => {
            const trade = recentTradesRef.current.find(t => t.contract_id === contractId);
            resolve(trade && (trade.profit ?? 0) > 0 ? "won" : "lost");
          }, 1200);
        }
      }, 600);
    });
  }, []);

  const runVaultAuto = useCallback(async () => {
    if (accumAutoRunningRef.current || deriv.status !== "authorized") return;
    if (!accumTpEnabled) {
      showToast("Enable Take Profit first — auto-mode uses TP hit to advance to the next trade.", "error");
      return;
    }
    const tp    = parseFloat(accumTakeProfit);
    const stake = parseFloat(accumStake) || 10;
    if (isNaN(tp) || tp <= 0) { showToast("Set a valid Take Profit amount first.", "error"); return; }

    accumAutoRunningRef.current = true;
    accumAutoStopRef.current    = false;
    setAccumAutoRunning(true);
    setAccumAutoResults({ done: 0, won: 0, lost: 0, pnl: 0 });

    const n = accumAutoCount;
    let won = 0, lost = 0, pnl = 0;

    for (let i = 0; i < n; i++) {
      if (accumAutoStopRef.current) break;

      // ── Fire the accumulator
      let contractId: number;
      try {
        const r = await deriv.buyContract({
          amount: stake, basis: "stake", contract_type: "ACCU",
          currency: deriv.balance?.currency || "USD",
          growth_rate: accumGrowth, symbol: accumSymbol,
        }, stake);
        contractId = r.contract_id;
        showToast(`Vault Auto ${i + 1}/${n} · #${contractId} running…`);
      } catch (e) {
        showToast(`Vault Auto ${i + 1} failed to start: ${String(e)}`, "error");
        break;
      }

      // ── Wait for TP sell or knock-out
      const result = await waitForSettlement(contractId);

      if (result === "timeout") {
        showToast(`Vault Auto ${i + 1}: timed out — stopping run.`, "error");
        break;
      }

      if (result === "won") {
        won++; pnl += tp;
        showToast(`Vault Auto ${i + 1}/${n} TP hit · +$${tp.toFixed(2)}`);
      } else {
        lost++; pnl -= stake;
        showToast(`Vault Auto ${i + 1}/${n} knocked out · -$${stake.toFixed(2)}`, "error");
      }

      setAccumAutoResults({ done: i + 1, won, lost, pnl });

      // Brief pause between trades
      if (i < n - 1 && !accumAutoStopRef.current) {
        await new Promise(res => setTimeout(res, 900));
      }
    }

    accumAutoRunningRef.current = false;
    setAccumAutoRunning(false);
  }, [deriv, accumAutoCount, accumGrowth, accumSymbol, accumStake, accumTpEnabled, accumTakeProfit, waitForSettlement, showToast]);

  const runNTrades = useCallback(async () => {
    if (tradesRunning || deriv.status !== "authorized") return;
    setTradesRunning(true);
    stopTradesRef.current = false;
    setTradeResults({ won: 0, lost: 0, pnl: 0 });
    const n = Math.min(4, Math.max(1, tradeCount));
    const stake = parseFloat(botStake) || 1;
    let won = 0; let lost = 0; let pnl = 0;
    for (let i = 0; i < n; i++) {
      if (stopTradesRef.current) break;
      const isHigh     = hybridPrediction === "HIGHER";
      const dir        = isHigh ? "CALL" : "PUT";
      const rawOffset  = isHigh ? hybridHigherOffset : hybridLowerOffset;
      const offset     = hybridHalfBarrier ? rawOffset / 2 : rawOffset;
      const barrierStr = isHigh ? `+${offset.toFixed(2)}` : `-${offset.toFixed(2)}`;
      const entrySpot  = deriv.ticks[hybridMarket]?.quote ?? 0;
      try {
        const r = await deriv.buyContract({ contract_type: dir, symbol: hybridMarket, duration: hybridDuration, duration_unit: "s", amount: stake, basis: "stake", currency: deriv.balance?.currency || "USD", barrier: barrierStr }, stake);
        // Sync chart barrier to actual contract entry
        if (entrySpot > 0) {
          if (isHigh) setHybridBarrierHigh(entrySpot + offset);
          else         setHybridBarrierLow(entrySpot - offset);
        }
        showToast(`Trade ${i+1}/${n} · #${r.contract_id} · barrier ${barrierStr}`);
        await new Promise(res => setTimeout(res, (hybridDuration + 3) * 1000));
        won++; pnl += stake * 0.9;
      } catch { lost++; pnl -= stake; showToast(`Trade ${i+1} failed`, "error"); }
      setTradeResults({ won, lost, pnl });
    }
    setTradesRunning(false);
  }, [deriv, tradesRunning, tradeCount, botStake, hybridPrediction, hybridMarket, hybridDuration, hybridHigherOffset, hybridLowerOffset, hybridHalfBarrier]);

  // ── Shield handler
  const buyShield = useCallback(async () => {
    if (shieldBuying || deriv.status !== "authorized" || riskStopped) {
      if (riskStopped) showToast("Risk limit reached — resume trading first.", "error");
      return;
    }
    setShieldBuying(true);
    const rawStake = parseFloat(shieldStake) || 1;
    const stake    = shieldRecovery && shieldLastResult === "loss" ? rawStake * 2 : rawStake;
    const ho = shieldBarrierOffset;
    const lo = shieldBarrierOffset;
    const base = { symbol: shieldMarket, duration: shieldDuration, duration_unit: "s", basis: "stake", currency: deriv.balance?.currency || "USD" };
    try {
      const [r1] = await Promise.all([
        deriv.buyContract({ ...base, contract_type: "CALL", amount: stake, barrier: `+${ho.toFixed(2)}` }, stake),
        deriv.buyContract({ ...base, contract_type: "PUT",  amount: stake, barrier: `-${lo.toFixed(2)}` }, stake),
      ]);
      showToast(`Shield hedged! CALL+PUT · $${(stake * 2).toFixed(2)} total · #${r1.contract_id}`);
      setShieldLastResult("win");
    } catch (e) { showToast(String(e), "error"); setShieldLastResult("loss"); }
    finally { setShieldBuying(false); }
  }, [deriv, shieldMarket, shieldDuration, shieldStake, shieldBarrierOffset, shieldBuying, shieldRecovery, shieldLastResult, riskStopped]);

  // ── Blitz Auto-Bot handler
  const runBlitzAuto = useCallback(async () => {
    // Use ref for guard — state is stale in closures and can allow double-triggers
    if (blitzAutoRunningRef.current || deriv.status !== "authorized" || riskStopped) {
      if (riskStopped) showToast("Risk limit reached — resume first.", "error");
      return;
    }
    blitzAutoRunningRef.current = true;
    setBlitzAutoRunning(true);
    setBlitzAutoResults({ won: 0, lost: 0, pnl: 0 });
    blitzStopRef.current = false;
    // Snapshot trade count NOW so user changing the input mid-run can't affect it
    const tradeCount = blitzAutoCount;

    // ── 30-second scan: watch ALL option win rates live, update best digit continuously
    setBlitzScanPhase("scanning");
    setBlitzScanCountdown(30);

    await new Promise<void>(resolve => {
      let cd = 30;
      const iv = setInterval(() => {
        if (blitzStopRef.current) { clearInterval(iv); resolve(); return; }
        cd--;
        setBlitzScanCountdown(cd);
        // Continuously update best DIFFERS digit during scan
        const ticks = scalpTicksRef.current.slice(-50);
        if (ticks.length >= 20) {
          const freqs = Array.from({ length: 10 }, (_, d) => ticks.filter(x => x === d).length);
          setBlitzActiveDig(freqs.indexOf(Math.min(...freqs)));
        }
        if (cd <= 0) { clearInterval(iv); resolve(); }
      }, 1000);
    });

    if (blitzStopRef.current) { blitzAutoRunningRef.current = false; setBlitzAutoRunning(false); setBlitzScanPhase("idle"); return; }

    // ── Auto-select the highest win-rate option from final scan data
    const finalTicks = scalpTicksRef.current.slice(-50);
    const ft = finalTicks.length;
    // ── Score all options — DIFFERS on a cold digit (appeared 0–2×) gets priority
    const MIN_WIN_RATE = 88; // minimum % to allow trading
    let bestMode  = "";
    let bestRate  = 0;
    let bestLabel = "";
    let bestDig   = -1;

    if (ft >= 20) {
      const freqs   = Array.from({ length: 10 }, (_, d) => finalTicks.filter(x => x === d).length);
      const minFreq = Math.min(...freqs);
      const diffDig = freqs.indexOf(minFreq);
      // Boost DIFFERS score when the cold digit is genuinely rare (0–2 appearances in 50 ticks)
      const diffBoost = minFreq === 0 ? 8 : minFreq === 1 ? 5 : minFreq === 2 ? 2 : 0;
      const diffRate  = (1 - minFreq / ft) * 100 + diffBoost;

      const opts = [
        { id: "OVER0",   label: "OVER 0",             rate: finalTicks.filter(x => x > 0).length / ft * 100, dig: -1 },
        { id: "OVER1",   label: "OVER 1",             rate: finalTicks.filter(x => x > 1).length / ft * 100, dig: -1 },
        { id: "UNDER8",  label: "UNDER 8",            rate: finalTicks.filter(x => x < 8).length / ft * 100, dig: -1 },
        { id: "UNDER9",  label: "UNDER 9",            rate: finalTicks.filter(x => x < 9).length / ft * 100, dig: -1 },
        { id: "DIFFERS", label: `DIFFERS ${diffDig}`, rate: diffRate,                                         dig: diffDig },
      ].sort((a, b) => b.rate - a.rate);

      bestMode  = opts[0].id;
      bestRate  = Math.min(100, opts[0].rate); // cap display at 100%
      bestLabel = opts[0].label;
      bestDig   = opts[0].dig;
      if (bestDig >= 0) setBlitzActiveDig(bestDig);
    }

    // ── Abort if signal isn't strong enough
    if (!bestMode || bestRate < MIN_WIN_RATE) {
      showToast(`No strong signal found (best: ${bestRate.toFixed(0)}%) — not trading. Try again.`, "error");
      blitzAutoRunningRef.current = false;
      setBlitzAutoRunning(false);
      setBlitzScanPhase("idle");
      return;
    }

    setBlitzAutoMode(bestMode);
    showToast(`Blitz → ${bestLabel} · ${bestRate.toFixed(0)}% signal strength`);

    // ── Trading phase: fire trades at 0.4s intervals using auto-selected mode
    setBlitzScanPhase("trading");

    // Helper: get contract params for the chosen mode
    const getParams = (): { contract_type: string; barrier?: string } => {
      if (bestMode === "OVER0")   return { contract_type: "DIGITOVER",  barrier: "0" };
      if (bestMode === "OVER1")   return { contract_type: "DIGITOVER",  barrier: "1" };
      if (bestMode === "UNDER8")  return { contract_type: "DIGITUNDER", barrier: "8" };
      if (bestMode === "UNDER9")  return { contract_type: "DIGITUNDER", barrier: "9" };
      // DIFFERS — re-check coldest digit every trade so it stays current
      const ticks = scalpTicksRef.current.slice(-50);
      const freqs = Array.from({ length: 10 }, (_, d) => ticks.filter(x => x === d).length);
      const dig   = freqs.indexOf(Math.min(...freqs));
      setBlitzActiveDig(dig);
      return { contract_type: "DIGITDIFF", barrier: String(dig) };
    };

    // Helper: stop early if the signal has weakened significantly since scan
    const isStillValid = (): boolean => {
      const ticks = scalpTicksRef.current.slice(-50);
      if (ticks.length < 20) return true;
      const n = ticks.length;
      if (bestMode === "OVER0")   return ticks.filter(x => x > 0).length / n >= 0.86;
      if (bestMode === "OVER1")   return ticks.filter(x => x > 1).length / n >= 0.76;
      if (bestMode === "UNDER8")  return ticks.filter(x => x < 8).length / n >= 0.76;
      if (bestMode === "UNDER9")  return ticks.filter(x => x < 9).length / n >= 0.86;
      if (bestMode === "DIFFERS") {
        // Stop if the cold digit has warmed up past 10% frequency
        const freqs = Array.from({ length: 10 }, (_, d) => ticks.filter(x => x === d).length / n * 100);
        return Math.min(...freqs) <= 10;
      }
      return true;
    };

    let won = 0; let lost = 0; let pnl = 0;
    let consecutiveLosses = 0;
    const MAX_CONSEC_LOSSES = 3;
    const n     = tradeCount;  // use snapshot — immune to mid-run input changes
    const stake = parseFloat(blitzAutoStake) || 0.35;

    for (let i = 0; i < n; i++) {
      if (blitzStopRef.current || riskStopped) break;

      if (!isStillValid()) {
        showToast(`Blitz: signal weakened after ${i} trades — stopping early.`, "error");
        break;
      }
      if (consecutiveLosses >= MAX_CONSEC_LOSSES) {
        showToast(`Blitz: ${MAX_CONSEC_LOSSES} consecutive losses — stopping to protect balance.`, "error");
        break;
      }

      const p = getParams();
      try {
        // Race against a 6-second timeout — prevents hanging if Deriv doesn't ACK a buy
        await Promise.race([
          deriv.buyContract({
            contract_type: p.contract_type,
            symbol: scalpSymbol,
            duration: 1,
            duration_unit: "t",
            amount: stake,
            basis: "stake",
            currency: deriv.balance?.currency || "USD",
            ...(p.barrier !== undefined ? { barrier: p.barrier } : {}),
          }, stake),
          new Promise<never>((_, rej) => setTimeout(() => rej("no server response within 6s"), 6000)),
        ]);
        won++;
        pnl += stake * 0.87;
        consecutiveLosses = 0; // reset on win
        showToast(`⚡ Blitz ${i + 1}/${n} · ${p.contract_type}${p.barrier !== undefined ? ` ${p.barrier}` : ""}`);
      } catch (e) {
        lost++;
        consecutiveLosses++;
        pnl -= stake;
        showToast(`Blitz Auto ${i + 1} failed: ${String(e)}`, "error");
      }
      setBlitzAutoResults({ won, lost, pnl });
      // Always wait 400ms between trades (including after last one, to avoid overlapping requests)
      if (!blitzStopRef.current) await new Promise(res => setTimeout(res, 400));
    }

    blitzAutoRunningRef.current = false;
    setBlitzAutoRunning(false);
    setBlitzScanPhase("idle");
  }, [blitzAutoRunning, blitzAutoCount, blitzAutoStake, deriv, scalpSymbol, riskStopped, showToast]);

  // ── Scalp handler
  const runScalp = useCallback(async () => {
    if (scalpRunning || deriv.status !== "authorized" || riskStopped) {
      if (riskStopped) showToast("Risk limit reached — resume trading first.", "error");
      return;
    }
    setScalpRunning(true);
    scalpStopRef.current = false;
    setScalpResults({ won: 0, lost: 0, pnl: 0 });
    const n     = Math.min(10, Math.max(1, scalpCount));
    const stake = parseFloat(scalpStake) || 1;
    const needsBarrier = ["DIGITMATCH", "DIGITDIFF", "DIGITOVER", "DIGITUNDER"].includes(scalpType);
    let won = 0; let lost = 0; let pnl = 0;
    for (let i = 0; i < n; i++) {
      if (scalpStopRef.current || riskStopped) break;
      const params: Record<string, unknown> = {
        contract_type: scalpType,
        symbol: scalpSymbol,
        duration: 1,
        duration_unit: "t",
        amount: stake,
        basis: "stake",
        currency: deriv.balance?.currency || "USD",
      };
      if (needsBarrier) params.barrier = scalpBarrier;
      try {
        const r = await deriv.buyContract(params, stake);
        showToast(`Scalp ${i + 1}/${n} · #${r.contract_id}`);
        await new Promise(res => setTimeout(res, Math.max(1, scalpInterval) * 1000));
        won++;
        pnl += stake * 0.87;
      } catch (e) {
        lost++;
        pnl -= stake;
        showToast(`Scalp ${i + 1} failed: ${String(e)}`, "error");
      }
      setScalpResults({ won, lost, pnl });
    }
    setScalpRunning(false);
  }, [deriv, scalpSymbol, scalpType, scalpBarrier, scalpStake, scalpCount, scalpInterval, scalpRunning, riskStopped]);

  // ── Shield auto-trade
  const runShieldAuto = useCallback(async () => {
    if (shieldAutoRunning || deriv.status !== "authorized" || riskStopped) {
      if (riskStopped) showToast("Risk limit reached — resume first.", "error");
      return;
    }
    setShieldAutoRunning(true);
    shieldAutoStopRef.current = false;
    setShieldAutoResults({ placed: 0, pnl: 0 });
    const currency = deriv.balance?.currency || "USD";

    for (let i = 0; i < shieldAutoCount; i++) {
      if (shieldAutoStopRef.current || riskStopped) break;

      // FIX 1: use refs so confidence check always reads live market data, not stale closure
      let waited = 0;
      while (shieldConfRef.current < shieldMinConfRef.current && waited < 60) {
        if (shieldAutoStopRef.current || riskStopped) break;
        showToast(`Round ${i + 1}: waiting for confidence… (${shieldConfRef.current}% < ${shieldMinConfRef.current}%)`, "error");
        await new Promise(r => setTimeout(r, 1000));
        waited++;
      }
      if (waited >= 60) { showToast(`Round ${i + 1} skipped — confidence never reached threshold`, "error"); continue; }
      if (shieldAutoStopRef.current || riskStopped) break;

      const rawStake = parseFloat(shieldStake) || 1;
      const base = { symbol: shieldMarket, duration: shieldDuration, duration_unit: "s", basis: "stake", currency };
      try {
        await Promise.all([
          deriv.buyContract({ ...base, contract_type: "CALL", amount: rawStake, barrier: `+${shieldBarrierOffset.toFixed(2)}` }, rawStake),
          deriv.buyContract({ ...base, contract_type: "PUT",  amount: rawStake, barrier: `-${shieldBarrierOffset.toFixed(2)}` }, rawStake),
        ]);
        setShieldAutoResults(p => ({ placed: p.placed + 1, pnl: p.pnl }));
        showToast(`Armor Auto ${i + 1}/${shieldAutoCount} placed · conf ${shieldConfRef.current}% ✓`);
      } catch {
        setShieldAutoResults(p => ({ placed: p.placed + 1, pnl: p.pnl }));
        showToast(`Armor Auto ${i + 1} failed — API error`, "error");
      }

      // FIX 2: wait for contracts to actually expire before next round
      // (shieldDuration + 3s buffer) so we're not firing into an already-flat market
      if (i < shieldAutoCount - 1 && !shieldAutoStopRef.current) {
        const waitMs = (shieldDuration + 3) * 1000;
        showToast(`Round ${i + 1} placed · waiting ${shieldDuration + 3}s for expiry…`);
        await new Promise(r => setTimeout(r, waitMs));
      }
    }
    setShieldAutoRunning(false);
    showToast(`Shield auto complete · ${shieldAutoCount} rounds · check open contracts for P&L`);
  }, [shieldAutoRunning, shieldAutoCount, shieldMarket, shieldDuration, shieldStake, shieldBarrierOffset, deriv, riskStopped]);

  // ── DiffersX: get least-frequent digit from last N ticks
  const getLeastFrequentDigit = useCallback((ticks: number[], scanCount = 5): number => {
    const last = ticks.slice(-scanCount);
    if (last.length === 0) return 5;
    const freq = Array(10).fill(0);
    last.forEach(d => { freq[d] = (freq[d] || 0) + 1; });
    let minDigit = 0, minCount = Infinity;
    for (let d = 0; d <= 9; d++) { if (freq[d] < minCount) { minCount = freq[d]; minDigit = d; } }
    return minDigit;
  }, []);

  // ── DiffersX: core trade runner (reusable)
  const placeDiffersTrade = useCallback(async (barrier: string, stake: number): Promise<"won" | "lost"> => {
    const currency = deriv.balance?.currency || "USD";
    const duration = differsAccelerate ? 1 : 1;
    try {
      await deriv.buyContract({ contract_type: "DIGITDIFF", symbol: differsSymbol, duration, duration_unit: "t", amount: stake, basis: "stake", currency, barrier }, stake);
      return "won";
    } catch { return "lost"; }
  }, [deriv, differsSymbol, differsAccelerate]);

  // ── DiffersX auto-trade (selected digit)
  const runDiffers = useCallback(async (count?: number, barrier?: string, mode: "intelligent" | "random" | "selected" = "selected") => {
    if (differsAutoRunning || deriv.status !== "authorized" || riskStopped) {
      if (riskStopped) showToast("Risk limit reached — resume first.", "error");
      return;
    }
    setDiffersAutoRunning(true);
    setDiffersAutoMode(mode);
    differsStopRef.current = false;
    setDiffersResults({ won: 0, lost: 0, pnl: 0 });
    const n = Math.min(20, Math.max(1, count ?? differsAutoCount));
    const stake = parseFloat(differsStake) || 1;
    const delay = differsAccelerate ? 400 : 1500;
    let won = 0, lost = 0, pnl = 0;
    for (let i = 0; i < n; i++) {
      if (differsStopRef.current || riskStopped) break;
      const currentTicks = deriv.tickHistory[differsSymbol] || [];
      const b = mode === "intelligent"
        ? String(getLeastFrequentDigit(currentTicks, 5))
        : mode === "random"
          ? String(Math.floor(Math.random() * 10))
          : (barrier ?? differsBarrier);
      if (mode === "intelligent") { setDiffersBarrier(b); setDiffersLastAutoDigit(parseInt(b)); }
      const result = await placeDiffersTrade(b, stake);
      if (result === "won") { won++; pnl += stake * 0.87; } else { lost++; pnl -= stake; }
      setDiffersResults({ won, lost, pnl });
      showToast(`Differs ${i + 1}/${n} · Digit ${b} · ${result}`, result === "won" ? "success" : "error");
      if (i < n - 1 && !differsStopRef.current) await new Promise(r => setTimeout(r, delay));
    }
    setDiffersAutoRunning(false);
    setDiffersAutoMode(null);
  }, [differsAutoRunning, differsAutoCount, differsBarrier, differsStake, differsAccelerate, deriv, riskStopped, getLeastFrequentDigit, placeDiffersTrade]);

  // ── DiffersX BURST MODE (2 trades → 30s cooldown → repeat)
  const [differsBurstRunning, setDiffersBurstRunning] = useState(false);
  const [differsBurstCooldown, setDiffersBurstCooldown] = useState(0);
  const differsBurstStopRef = useRef(false);
  const runDiffersBurst = useCallback(async () => {
    if (differsBurstRunning || deriv.status !== "authorized" || riskStopped) return;
    setDiffersBurstRunning(true);
    differsBurstStopRef.current = false;
    const stake = parseFloat(differsStake) || 1;
    let cycle = 0;
    while (!differsBurstStopRef.current && !riskStopped) {
      cycle++;
      const ticks = deriv.tickHistory[differsSymbol] || [];
      const b = String(getLeastFrequentDigit(ticks, 5));
      setDiffersBarrier(b);
      showToast(`🤖 Burst cycle ${cycle}: Digit ${b}`);
      await placeDiffersTrade(b, stake);
      await new Promise(r => setTimeout(r, 800));
      await placeDiffersTrade(b, stake);
      if (differsBurstStopRef.current) break;
      for (let s = 30; s > 0; s--) {
        if (differsBurstStopRef.current) break;
        setDiffersBurstCooldown(s);
        await new Promise(r => setTimeout(r, 1000));
      }
      setDiffersBurstCooldown(0);
    }
    setDiffersBurstRunning(false);
    setDiffersBurstCooldown(0);
  }, [differsBurstRunning, riskStopped, differsStake, differsSymbol, deriv, getLeastFrequentDigit, placeDiffersTrade]);

  // ── DiffersX INSTANT AUTO TRADE (polls every tick for digit change)
  const startInstantAuto = useCallback(() => {
    if (differsInstantActive) {
      if (differsInstantRef.current) clearInterval(differsInstantRef.current);
      setDiffersInstantActive(false);
      return;
    }
    setDiffersInstantActive(true);
    let lastDigit = -1;
    differsInstantRef.current = setInterval(async () => {
      const ticks = deriv.tickHistory[differsSymbol] || [];
      const recommended = getLeastFrequentDigit(ticks, 20);
      if (recommended !== lastDigit) {
        lastDigit = recommended;
        setDiffersBarrier(String(recommended));
        const stake = parseFloat(differsStake) || 1;
        await placeDiffersTrade(String(recommended), stake);
      }
    }, 1000);
  }, [differsInstantActive, differsSymbol, differsStake, deriv, getLeastFrequentDigit, placeDiffersTrade]);

  // ── Fusion sequential auto-trader (single button)
  const [fusionAutoRunning,   setFusionAutoRunning]   = useState(false);
  const [fusionAutoProgress,  setFusionAutoProgress]  = useState({ done: 0, total: 0 });
  const [fusionAutoRounds,    setFusionAutoRounds]    = useState(5);
  const [fusionAutoWaiting,   setFusionAutoWaiting]   = useState(false); // true while polling for confidence
  const [fusionAutoSettling,  setFusionAutoSettling]  = useState(false); // true while waiting for trade to expire
  const [fusionAutoCountdown, setFusionAutoCountdown] = useState(0);     // seconds remaining on settlement wait
  const fusionAutoStopRef    = useRef(false);
  const fusionAutoRunningRef = useRef(false); // ref guard — prevents double-trigger
  // Pin buyHybridBoth in a ref so the loop always calls the latest version
  // without needing it in the useCallback dep array (which rebuilds every tick)
  const buyHybridBothRef = useRef(buyHybridBoth);
  useEffect(() => { buyHybridBothRef.current = buyHybridBoth; }, [buyHybridBoth]);
  // Keep confidence + duration refs always current so async loops can read live values
  useEffect(() => { hybridConfidenceRef.current = hybridConfidence; }, [hybridConfidence]);
  useEffect(() => { hybridDurationRef.current   = hybridDuration;   }, [hybridDuration]);

  const runFusionAuto = useCallback(async () => {
    if (fusionAutoRunningRef.current || deriv.status !== "authorized" || riskStoppedRef.current) return;
    fusionAutoRunningRef.current = true;
    setFusionAutoRunning(true);
    setFusionAutoWaiting(false);
    setFusionAutoSettling(false);
    setFusionAutoCountdown(0);
    fusionAutoStopRef.current = false;
    const total   = fusionAutoRounds;
    const minConf = hybridAutoMinConf;
    setFusionAutoProgress({ done: 0, total });

    const shouldStop = () => fusionAutoStopRef.current || riskStoppedRef.current;

    // ── Wait until confidence ≥ minConf (max 90 s) ──────────────────────────
    const waitForConf = (): Promise<boolean> =>
      new Promise(resolve => {
        if (hybridConfidenceRef.current >= minConf) { resolve(true); return; }
        setFusionAutoWaiting(true);
        const start = Date.now();
        const id = setInterval(() => {
          if (shouldStop()) { clearInterval(id); setFusionAutoWaiting(false); resolve(false); return; }
          if (hybridConfidenceRef.current >= minConf || Date.now() - start > 90_000) {
            clearInterval(id);
            setFusionAutoWaiting(false);
            resolve(hybridConfidenceRef.current >= minConf);
          }
        }, 500);
      });

    // ── Wait for trade duration + 2 s buffer so it fully settles ────────────
    const waitForSettlement = (): Promise<void> =>
      new Promise(resolve => {
        const secs = hybridDurationRef.current + 2;
        let remaining = secs;
        setFusionAutoSettling(true);
        setFusionAutoCountdown(remaining);
        const id = setInterval(() => {
          if (shouldStop()) { clearInterval(id); setFusionAutoSettling(false); setFusionAutoCountdown(0); resolve(); return; }
          remaining -= 1;
          setFusionAutoCountdown(Math.max(0, remaining));
          if (remaining <= 0) { clearInterval(id); setFusionAutoSettling(false); setFusionAutoCountdown(0); resolve(); }
        }, 1000);
      });

    let fired = 0;
    for (let i = 0; i < total; i++) {
      if (shouldStop()) break;
      const ready = await waitForConf();
      if (!ready || shouldStop()) break;
      await buyHybridBothRef.current();
      fired = i + 1;
      setFusionAutoProgress({ done: fired, total });
      showToast(`Fusion auto ${fired}/${total} placed — settling…`);
      if (i < total - 1) await waitForSettlement();
    }
    fusionAutoRunningRef.current = false;
    setFusionAutoRunning(false);
    setFusionAutoWaiting(false);
    setFusionAutoSettling(false);
    setFusionAutoCountdown(0);
    showToast(`✓ Fusion auto complete — ${fired}/${total} trades placed`);
  }, [fusionAutoRounds, hybridAutoMinConf, deriv.status]); // riskStopped read via ref — no stale closure

  const isAuth     = deriv.status === "authorized";
  const connColor  = { authorized: "text-emerald-400", connecting: "text-amber-400", error: "text-red-400", disconnected: "text-gray-500", connected: "text-amber-400" }[deriv.status] || "text-gray-500";
  // ─── JSX ────────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-screen bg-[#04060f] overflow-hidden">

      {/* ── Toast ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className={`fixed top-3 right-3 z-50 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2 border ${toast.type === "error" ? "bg-red-950/95 text-red-300 border-red-800/60" : "bg-[#0d1f15]/95 text-emerald-300 border-emerald-800/50"}`}
            initial={{ opacity: 0, y: -12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            {toast.type === "error" ? <X size={12} /> : <Check size={12} />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Risk Onboarding Modal ────────────────────────────────────────────── */}
      <AnimatePresence>
        {showRiskOnboard && (
          <motion.div
            key="risk-onboard-backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-70 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm px-4 pb-4 sm:pb-0"
          >
            <motion.div
              key="risk-onboard-box"
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 340, damping: 30 }}
              className="w-full max-w-sm bg-[#080b1a] border border-white/[0.1] rounded-3xl shadow-2xl shadow-black/70 overflow-hidden"
            >
              {/* Header stripe */}
              <div className="px-6 pt-6 pb-4 border-b border-white/[0.06] bg-violet-500/[0.06]">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-2xl bg-violet-500/20 flex items-center justify-center">
                    <Shield size={20} className="text-violet-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Set a Session Risk Limit</h3>
                    <p className="text-[10px] text-gray-500">Optional — takes 10 seconds</p>
                  </div>
                </div>
                <p className="text-[12px] text-gray-300 leading-relaxed">
                  A risk limit automatically <span className="text-white font-semibold">pauses all trading</span> the moment your session losses reach a threshold you choose. It's the single most important safety net when using Auto Trade modes.
                </p>
              </div>

              {/* Why it matters */}
              <div className="px-6 py-4 space-y-2.5">
                <p className="text-[9px] font-bold uppercase tracking-widest text-violet-400">Why this matters</p>
                <div className="space-y-2">
                  {[
                    { icon: "⚡", title: "Auto traders fire fast", body: "Fusion, Armor, Diverge, and Blitz can place dozens of contracts in minutes. Without a limit, a bad streak can drain your balance before you notice." },
                    { icon: "🎯", title: "Locks in your worst-case", body: "Set it to the most you're comfortable losing in one session — the platform stops every strategy the moment you hit it." },
                    { icon: "🔓", title: "Always resumable", body: "You can resume trading at any time from the sidebar. The limit resets with each new session." },
                  ].map(item => (
                    <div key={item.title} className="flex items-start gap-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5">
                      <span className="text-base leading-none mt-0.5">{item.icon}</span>
                      <div>
                        <p className="text-[11px] font-semibold text-white">{item.title}</p>
                        <p className="text-[10px] text-gray-500 leading-relaxed">{item.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Input */}
              <div className="px-6 pb-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2 block">Max Loss Per Session ($)</label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-bold">$</span>
                    <input
                      type="number"
                      value={riskOnboardInput}
                      onChange={e => setRiskOnboardInput(e.target.value)}
                      min={1} step={1}
                      className="w-full bg-white/[0.05] border border-violet-500/40 rounded-xl pl-7 pr-3 py-2.5 text-sm font-mono font-bold text-white focus:outline-none focus:border-violet-500/80 transition-colors"
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-1">
                    {[5, 10, 25, 50].map(v => (
                      <button key={v} onClick={() => setRiskOnboardInput(String(v))}
                        className={`px-2 py-2.5 rounded-lg text-[10px] font-bold border transition-colors ${riskOnboardInput === String(v) ? "bg-violet-500/20 border-violet-500/50 text-violet-300" : "border-white/[0.08] text-gray-500 hover:text-gray-300"}`}>
                        ${v}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[9px] text-gray-600 mt-1.5">You can change this at any time in the sidebar under Risk Limits.</p>
              </div>

              {/* Actions */}
              <div className="px-6 pb-6 pt-4 flex flex-col gap-2">
                <button
                  onClick={() => {
                    const v = parseFloat(riskOnboardInput);
                    if (v > 0) { setRiskMaxLoss(v); setRiskStopped(false); }
                    localStorage.setItem("mmx_risk_onboarded", "1");
                    setShowRiskOnboard(false);
                    showToast(`Risk limit set to $${v || riskMaxLoss} — trading safely enabled.`, "success");
                  }}
                  className="w-full py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-violet-500 hover:opacity-90 transition-opacity active:scale-[0.98]"
                >
                  Set Limit &amp; Start Trading
                </button>
                <button
                  onClick={() => {
                    localStorage.setItem("mmx_risk_onboarded", "1");
                    setShowRiskOnboard(false);
                  }}
                  className="w-full py-2.5 rounded-xl text-[11px] font-medium text-gray-500 hover:text-gray-300 transition-colors"
                >
                  Skip for now — I'll set it manually in the sidebar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Strategy Info Modal ──────────────────────────────────────────────── */}
      <AnimatePresence>
        {strategyModal && (() => {
          const strat = STRATEGIES.find(s => s.id === strategyModal);
          const info  = STRATEGY_INFO[strategyModal];
          if (!strat || !info) return null;
          const Icon = strat.icon;
          return (
            <motion.div
              key="strat-modal-backdrop"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
              onClick={() => setStrategyModal(null)}
            >
              <motion.div
                key="strat-modal-box"
                initial={{ opacity: 0, scale: 0.93, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.93, y: 16 }}
                transition={{ type: "spring", stiffness: 320, damping: 28 }}
                onClick={e => e.stopPropagation()}
                className="w-full max-w-md bg-[#080b1a] border border-white/[0.1] rounded-3xl shadow-2xl shadow-black/60 overflow-hidden max-h-[90dvh] flex flex-col"
              >
                {/* Modal header */}
                <div className="px-6 pt-6 pb-4 border-b border-white/[0.06]" style={{ background: info.color + "10" }}>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: info.color + "22" }}>
                      <Icon size={18} style={{ color: info.color }} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">{strat.name}</h3>
                      <p className="text-[10px] text-gray-500">{strat.subtitle}</p>
                    </div>
                    <button onClick={() => setStrategyModal(null)} className="ml-auto text-gray-600 hover:text-gray-300 transition-colors">
                      <X size={16} />
                    </button>
                  </div>
                  <p className="text-[12px] text-gray-300 leading-relaxed">{info.description}</p>
                </div>

                {/* Scrollable body */}
                <div className="overflow-y-auto flex-1">

                {/* How it works */}
                <div className="px-6 py-4 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: info.color }}>How It Works</p>
                  <ol className="space-y-2">
                    {info.steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-[12px] text-gray-300">
                        <span className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[9px] font-bold mt-0.5" style={{ background: info.color + "25", color: info.color }}>
                          {i + 1}
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Recommended Settings */}
                {(() => {
                  const rec = STRATEGY_RECOMMENDED[strategyModal];
                  if (!rec) return null;
                  return (
                    <div className="mx-6 mb-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
                      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/[0.05]" style={{ background: info.color + "12" }}>
                        <Zap size={10} style={{ color: info.color }} />
                        <span className="text-[9px] font-bold uppercase tracking-widest" style={{ color: info.color }}>Recommended Settings</span>
                      </div>
                      <div className="p-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
                        {rec.settings.map(s => (
                          <div key={s.label} className="flex flex-col">
                            <span className="text-[8px] uppercase tracking-wider text-gray-600">{s.label}</span>
                            <span className={`text-[11px] font-semibold ${s.highlight ? "text-white" : "text-gray-300"}`}>{s.value}</span>
                          </div>
                        ))}
                      </div>
                      <div className="px-3 pb-3">
                        <div className="rounded-xl bg-white/[0.03] border border-white/[0.05] px-3 py-2 text-[10px] text-gray-400 leading-relaxed">
                          <span className="font-semibold" style={{ color: info.color }}>Pro tip: </span>{rec.tip}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Risk disclaimer */}
                <div className="mx-6 mb-4 rounded-2xl bg-amber-500/[0.07] border border-amber-500/20 p-3.5 flex items-start gap-2.5">
                  <AlertCircle size={13} className="text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-bold text-amber-400 uppercase tracking-wider mb-1">Risk Disclaimer</p>
                    <p className="text-[11px] text-amber-200/70 leading-relaxed">{info.risk}</p>
                  </div>
                </div>

                </div>{/* end scrollable body */}

                {/* Actions */}
                <div className="px-6 pb-6 pt-4 border-t border-white/[0.05] flex gap-2.5 shrink-0">
                  <button
                    onClick={() => setStrategyModal(null)}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-gray-400 bg-white/[0.04] border border-white/[0.07] hover:bg-white/[0.07] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      // Apply recommended settings for this strategy
                      const id = strategyModal;
                      if (id === "bouncex") {
                        setHybridMarket("R_75"); setHybridDuration(15);
                        setHybridHigherStake("1"); setHybridLowerStake("1");
                        setHybridHigherOffset(0.07); setHybridLowerOffset(0.07);
                        setHybridHalfBarrier(false);
                      } else if (id === "shield") {
                        setShieldMarket("R_25"); setShieldDuration(15);
                        setShieldStake("1"); setShieldBarrierOffset(0.05);
                        setShieldRecovery(false);
                      } else if (id === "differs") {
                        setDiffersSymbol("R_25"); setDiffersStake("0.35");
                        setDiffersAutoMinConf(65);
                      } else if (id === "snipex") {
                        setTradexSymbol("R_25"); setTradexStake("0.50");
                        setTradexType("DIGITDIFF");
                      } else if (id === "edgex") {
                        setMillxSymbol("R_50"); setMillxStake("0.50");
                        setMillxBarrier("0"); setMillxType("DIGITOVER");
                      } else if (id === "accux") {
                        setAccumSymbol("1HZ10V"); setAccumGrowth(0.01);
                        setAccumStake("1"); setAccumTpEnabled(true);
                      } else if (id === "scalp") {
                        setScalpSymbol("R_10"); setScalpStake("0.35");
                        setScalpCount(10); setScalpInterval(2);
                      }
                      setActiveStrategy(strategyModal);
                      setStrategyToggles(p => ({ ...p, [strategyModal]: true }));
                      setStrategyModal(null);
                      showToast(`${strat.name} opened with recommended settings applied.`, "success");
                    }}
                    className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-[0.98]"
                    style={{ background: `linear-gradient(135deg, ${info.color}cc, ${info.color})` }}
                  >
                    Apply &amp; Open {strat.name}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* ── Top Nav ─────────────────────────────────────────────────────────── */}
      <header className="h-12 shrink-0 flex items-center justify-between px-4 border-b border-white/[0.06] bg-[#060918]/80 backdrop-blur-md z-20">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-amber-500 flex items-center justify-center shadow-md shadow-violet-500/30">
              <svg viewBox="0 0 20 20" fill="none" className="w-3.5 h-3.5"><path d="M4 10l6-6 6 6-6 6-6-6z" fill="white" fillOpacity={0.9} /></svg>
            </div>
            <span style={{ fontFamily: "'Orbitron', sans-serif" }} className="font-black text-[12px] tracking-tight text-white">Money<span className="bg-gradient-to-r from-violet-400 to-amber-400 bg-clip-text text-transparent">Matrix</span><span className="text-amber-400 text-[9px]">ai</span></span>
          </div>
          <nav className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map(n => {
              const active = location === n.href;
              const Icon   = n.icon;
              return (
                <Link key={n.href} href={n.href} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${active ? "bg-violet-500/15 text-violet-300" : "text-gray-500 hover:text-gray-200 hover:bg-white/4"}`}>
                  <Icon size={11} />{n.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          {/* Page shortcuts — always visible beside UTC */}
          <div className="flex items-center gap-1">
            <Link href="/"
              title="Dashboard"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-gray-400 hover:text-gray-100 hover:bg-white/[0.06] transition-colors"
            >
              <LayoutDashboard size={13} />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <Link href="/settings"
              title="Settings"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-gray-400 hover:text-gray-100 hover:bg-white/[0.06] transition-colors"
            >
              <Settings2 size={13} />
              <span className="hidden sm:inline">Settings</span>
            </Link>
          </div>

          <span className="font-mono text-gray-600 hidden sm:block">{clockTime}</span>
          {deriv.balance && (
            <span className="font-mono font-bold text-white bg-white/[0.04] border border-white/[0.06] px-3 py-1 rounded-lg hidden sm:block">
              {deriv.balance.balance.toFixed(2)} <span className="text-gray-400">{deriv.balance.currency}</span>
            </span>
          )}
          <span className={`flex items-center gap-1.5 font-semibold ${connColor}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${deriv.status === "authorized" ? "bg-emerald-400 shadow-[0_0_6px_#34d399]" : deriv.status === "connecting" ? "bg-amber-400 animate-pulse" : "bg-gray-600"}`} />
            <span className="hidden sm:inline">{deriv.status === "authorized" ? "Connected" : deriv.status === "connecting" ? "Connecting…" : deriv.status === "error" ? "Error" : "Offline"}</span>
          </span>
        </div>
      </header>

      {/* ── Body ────────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ══ LEFT panel ══════════════════════════════════════════════════════ */}
        <aside className="w-[272px] shrink-0 flex flex-col border-r border-white/[0.05] overflow-y-auto" style={{ background: "linear-gradient(180deg, #050814 0%, #04060f 100%)" }}>

          {/* Account card */}
          <div className="p-3 border-b border-white/[0.05]">
            <div className="rounded-2xl border border-white/[0.07] overflow-hidden" style={{ background: "linear-gradient(135deg,#0c0e20 0%,#080b18 100%)" }}>
              {/* Account header bar */}
              <div className="px-4 pt-3 pb-3 border-b border-white/[0.05]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-gray-200 tracking-tight">Deriv API Connection</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                    deriv.status === "authorized" ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/25"
                    : deriv.status === "connecting" ? "text-amber-400 bg-amber-500/10 border-amber-500/25"
                    : "text-gray-600 bg-white/[0.04] border-white/[0.08]"
                  }`}>
                    {deriv.status === "authorized" ? "● Connected" : deriv.status === "connecting" ? "● Connecting…" : "○ Offline"}
                  </span>
                </div>
                <div className="text-[10px] text-gray-600">
                  Account Type: <span className="text-gray-400 font-semibold">{deriv.balance?.is_virtual ? "Demo Account" : "Live Account"}</span>
                  {deriv.balance && <span className="ml-2 font-mono text-gray-600">· {deriv.balance.loginid}</span>}
                </div>
              </div>

              {/* Balance + P&L */}
              <div className="px-4 py-4 grid grid-cols-2 gap-4 border-b border-white/[0.04]">
                <div>
                  <div className="text-[9px] text-gray-500 uppercase tracking-wider mb-1.5 font-semibold">Balance</div>
                  <div className="font-mono text-[22px] font-black text-white leading-none tracking-tight">
                    {deriv.balance ? deriv.balance.balance.toFixed(2) : "—"}
                  </div>
                  <div className="text-[10px] text-gray-500 mt-1 font-semibold">{deriv.balance?.currency ?? "USD"}</div>
                </div>
                <div>
                  <div className="text-[9px] text-gray-500 uppercase tracking-wider mb-1.5 font-semibold flex items-center gap-1">
                    Session P&L
                    {deriv.openContracts.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" title="Includes live contracts" />}
                  </div>
                  <div className={`font-mono text-[22px] font-black leading-none tracking-tight transition-colors duration-300 ${netPnL >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {netPnL >= 0 ? "+" : ""}{fmtCur(netPnL)}
                  </div>
                  <div className="text-[10px] text-gray-500 mt-1">
                    {deriv.recentTrades.length} settled{deriv.openContracts.length > 0 && <span className="text-amber-500/70"> · {deriv.openContracts.length} live</span>}
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="px-4 py-3">
                {isAuth ? (
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={deriv.balance?.is_virtual ? deriv.switchToReal : deriv.switchToDemo}
                      className="w-full text-[10px] py-2 rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 font-semibold transition-colors flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw size={10} />
                      {deriv.balance?.is_virtual ? "Switch to Real Account" : "Switch to Demo Account"}
                    </button>
                    <button
                      onClick={deriv.disconnect}
                      className="w-full text-[10px] py-2 rounded-xl border border-red-500/25 bg-red-500/8 text-red-400 hover:bg-red-500/15 font-semibold transition-colors"
                    >Disconnect</button>
                  </div>
                ) : (
                  <button
                    onClick={deriv.connect}
                    className="w-full text-[10px] py-2 rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 font-bold transition-colors"
                  >Connect to Deriv</button>
                )}
                {deriv.error && (
                  <div className="mt-2.5 text-[9px] text-red-400 bg-red-500/8 rounded-xl p-2.5 flex items-start gap-1.5 border border-red-500/20">
                    <AlertCircle size={10} className="shrink-0 mt-0.5" />{deriv.error}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Risk Limits */}
          <div className="px-3 pb-2 border-b border-white/[0.05]">
            <div className={`${S.card} !p-3`}>
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  <Shield size={9} className={riskStopped ? "text-red-400" : "text-emerald-400"} />Risk Limits
                </span>
                <div className="flex items-center gap-1.5">
                  {riskStopped && <span className="text-[8px] font-bold text-red-400 bg-red-500/10 px-1.5 py-px rounded border border-red-500/20">STOPPED</span>}
                  <button onClick={() => setRiskEditOpen(v => !v)} className="text-[9px] text-gray-600 hover:text-gray-300">{riskEditOpen ? "▲" : "▼"}</button>
                </div>
              </div>
              {riskEditOpen && (
                <div className="flex items-center gap-2 mb-2">
                  <label className="text-[9px] text-gray-500 shrink-0">Max Loss ($)</label>
                  <input
                    type="number"
                    value={riskMaxLoss}
                    onChange={e => { setRiskMaxLoss(Number(e.target.value)); setRiskStopped(false); }}
                    className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-lg px-2 py-1 text-xs text-white font-mono focus:outline-none focus:border-violet-500/50"
                    min={1} step={1}
                  />
                </div>
              )}
              <div className="flex items-center justify-between text-[9px]">
                <span className="text-gray-600">Session P&L vs limit</span>
                <span className={`font-mono font-bold ${netPnL <= -riskMaxLoss ? "text-red-400" : "text-emerald-400"}`}>
                  {fmtCur(netPnL)} / -${riskMaxLoss}
                </span>
              </div>
              {!riskStopped && (
                <div className="mt-1.5 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full bg-red-400 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, riskMaxLoss > 0 ? (Math.abs(Math.min(0, netPnL)) / riskMaxLoss) * 100 : 0)}%` }} />
                </div>
              )}
              {riskStopped && (
                <button onClick={() => setRiskStopped(false)} className="mt-2 w-full text-[9px] py-1.5 rounded-lg border border-amber-500/30 bg-amber-500/8 text-amber-300 hover:bg-amber-500/15 font-semibold flex items-center justify-center gap-1">
                  <Repeat2 size={9} />Resume Trading
                </button>
              )}
            </div>
          </div>

          {/* Strategy list */}
          <div className="flex-1 p-2 pb-4">
            <div className="flex items-center gap-1.5 px-1 py-2 mb-1">
              <ShieldCheck size={10} className="text-violet-400" />
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Strategies</span>
            </div>
            <div className="space-y-0.5">
              {STRATEGIES.map(s => (
                <StrategyCard
                  key={s.id}
                  strategy={s}
                  isActive={activeStrategy === s.id}
                  toggled={strategyToggles[s.id] ?? false}
                  onToggle={() => setStrategyToggles(p => ({ ...p, [s.id]: !(p[s.id] ?? false) }))}
                  onClick={() => { setActiveStrategy(s.id); setStrategyModal(s.id); }}
                />
              ))}
            </div>
          </div>

        </aside>

        {/* ══ RIGHT — Strategy Content ═════════════════════════════════════════ */}
        <div className="flex-1 overflow-y-auto bg-[#04060f]">

          {/* ╔══ BOUNCEX ═══════════════════════════════════════════════════════╗ */}
          {activeStrategy === "bouncex" && (
            <div className="p-5 space-y-4 max-w-[680px] mx-auto">
              {/* Header */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-violet-500/15 flex items-center justify-center"><TrendingUp size={18} className="text-violet-400" /></div>
                  <div><h2 className="text-lg font-bold text-white tracking-tight">Fusion</h2><p className="text-[10px] text-gray-500">Higher/Lower barrier analysis · Real-time prediction</p></div>
                </div>
                {isAuth && <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-400/8 border border-emerald-400/20 px-3 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />LIVE</span>}
              </div>

              {/* Market + Duration */}
              <div className={S.card}>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Market</label>
                    <select className={S.sel} value={hybridMarket} onChange={e => setHybridMarket(e.target.value)}>
                      {HYBRID_MARKETS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Duration</label>
                    <select className={S.sel} value={hybridDuration} onChange={e => setHybridDuration(Number(e.target.value))}>
                      {DURATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Higher Stake ($)</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white text-sm h-9 rounded-xl" value={hybridHigherStake} onChange={e => setHybridHigherStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Lower Stake ($)</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white text-sm h-9 rounded-xl" value={hybridLowerStake} onChange={e => setHybridLowerStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                </div>
              </div>

              {/* Barrier Configuration */}
              <div className={S.card}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-gray-300">Barrier Configuration</span>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <span className="text-[10px] text-gray-500">Half Barrier</span>
                    <div onClick={() => setHybridHalfBarrier(v => !v)} className={`w-7 h-4 rounded-full transition-colors relative ${hybridHalfBarrier ? "bg-violet-500" : "bg-white/10"}`}>
                      <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${hybridHalfBarrier ? "left-3.5" : "left-0.5"}`} />
                    </div>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[9px] text-emerald-400 mb-1 uppercase tracking-wider">Higher Offset</div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setHybridHigherOffset(v => Math.max(0.01, parseFloat((v - 0.01).toFixed(2))))} className="w-6 h-6 rounded-lg bg-white/[0.06] text-gray-300 hover:bg-white/10 text-xs flex items-center justify-center">−</button>
                      <span className="flex-1 text-center font-mono text-sm text-white">+{hybridHigherOffset.toFixed(2)}</span>
                      <button onClick={() => setHybridHigherOffset(v => parseFloat((v + 0.01).toFixed(2)))} className="w-6 h-6 rounded-lg bg-white/[0.06] text-gray-300 hover:bg-white/10 text-xs flex items-center justify-center">+</button>
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-red-400 mb-1 uppercase tracking-wider">Lower Offset</div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setHybridLowerOffset(v => Math.max(0.01, parseFloat((v - 0.01).toFixed(2))))} className="w-6 h-6 rounded-lg bg-white/[0.06] text-gray-300 hover:bg-white/10 text-xs flex items-center justify-center">−</button>
                      <span className="flex-1 text-center font-mono text-sm text-white">-{hybridLowerOffset.toFixed(2)}</span>
                      <button onClick={() => setHybridLowerOffset(v => parseFloat((v + 0.01).toFixed(2)))} className="w-6 h-6 rounded-lg bg-white/[0.06] text-gray-300 hover:bg-white/10 text-xs flex items-center justify-center">+</button>
                    </div>
                  </div>
                </div>
                {hybridHalfBarrier && (
                  <p className="text-[8px] text-violet-400 mt-2 text-center">Half barrier active — offsets are halved at execution</p>
                )}
              </div>

              {/* Live Price Chart */}
              <div className={S.card}>
                <LivePriceChart
                  prices={hybridPrices}
                  higherBarrier={hybridBarrierHigh ?? (currentSpot + (hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset))}
                  lowerBarrier={hybridBarrierLow  ?? (currentSpot - (hybridHalfBarrier ? hybridLowerOffset  / 2 : hybridLowerOffset))}
                />
              </div>

              {/* H/L Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl p-4 border border-emerald-500/15 bg-emerald-500/[0.05]">
                  <div className="flex items-center gap-1.5 mb-1"><ArrowUp size={11} className="text-emerald-400" /><span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">Higher</span></div>
                  <div className="text-2xl font-bold text-white font-mono">{hybridHPct}<span className="text-base">.0%</span></div>
                  <div className="text-[9px] text-gray-500 mt-0.5">{hybridMoves.filter(m => m === "H").length} ticks</div>
                  <div className="mt-2.5 h-1 bg-white/[0.06] rounded-full overflow-hidden"><div className="h-full bg-emerald-400 rounded-full transition-all duration-500" style={{ width: `${hybridHPct}%` }} /></div>
                </div>
                <div className="rounded-2xl p-4 border border-red-500/15 bg-red-500/[0.05]">
                  <div className="flex items-center gap-1.5 mb-1"><ArrowDown size={11} className="text-red-400" /><span className="text-[9px] font-bold text-red-400 uppercase tracking-wider">Lower</span></div>
                  <div className="text-2xl font-bold text-white font-mono">{hybridLPct}<span className="text-base">.0%</span></div>
                  <div className="text-[9px] text-gray-500 mt-0.5">{hybridMoves.filter(m => m === "L").length} ticks</div>
                  <div className="mt-2.5 h-1 bg-white/[0.06] rounded-full overflow-hidden"><div className="h-full bg-red-400 rounded-full transition-all duration-500" style={{ width: `${hybridLPct}%` }} /></div>
                </div>
              </div>

              {/* Recent Moves */}
              <div className={S.card}>
                <p className={S.label}><Activity size={9} />Recent Moves · last {hybridMoves.slice(-25).length} ticks</p>
                <div className="flex flex-wrap gap-1">
                  {hybridMoves.slice(-25).map((m, i) => (
                    <span key={i} className={`w-6 h-6 rounded-lg flex items-center justify-center text-[9px] font-bold ${m === "H" ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"}`}>{m}</span>
                  ))}
                  {hybridMoves.length === 0 && <span className="text-[11px] text-gray-600">Waiting for data…</span>}
                </div>
              </div>

              {/* AI Prediction + Confidence Bar */}
              {hybridMoves.length >= 5 && (
                <motion.div key={hybridPrediction} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                  className={`rounded-2xl p-4 border ${hybridPrediction === "HIGHER" ? "border-emerald-500/20 bg-emerald-500/[0.07]" : "border-red-500/20 bg-red-500/[0.07]"}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${hybridPrediction === "HIGHER" ? "bg-emerald-500/15" : "bg-red-500/15"}`}>
                        {hybridPrediction === "HIGHER" ? <ArrowUp size={20} className="text-emerald-400" /> : <ArrowDown size={20} className="text-red-400" />}
                      </div>
                      <div>
                        <div className={`text-xl font-bold tracking-tight ${hybridPrediction === "HIGHER" ? "text-emerald-400" : "text-red-400"}`}>{hybridPrediction}</div>
                        <div className="text-[9px] text-gray-500">AI predicts next tick goes {hybridPrediction.toLowerCase()}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold text-white font-mono" style={{ color: hybridConfidence >= 65 ? "#10b981" : hybridConfidence >= 55 ? "#f59e0b" : "#ef4444" }}>{hybridConfidence.toFixed(0)}<span className="text-sm">%</span></div>
                      <div className="text-[9px] text-gray-500">confidence</div>
                    </div>
                  </div>
                  {/* Confidence bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-gray-500 mb-1">
                      <span className="uppercase tracking-wider">Channel Position · Trade Signal</span>
                      <span>{hybridConfidence >= 72 ? "Outside channel — fire now" : hybridConfidence >= 55 ? "Near barrier edge" : "Inside channel — wait"}</span>
                    </div>
                    <div className="relative h-2.5 bg-white/[0.06] rounded-full overflow-hidden">
                      <div className="absolute inset-y-0 w-px bg-white/25 z-10" style={{ left: `${hybridAutoMinConf}%` }} />
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${hybridConfidence}%`, background: hybridConfidence >= 72 ? "linear-gradient(90deg,#10b98160,#10b981)" : hybridConfidence >= 55 ? "linear-gradient(90deg,#f59e0b60,#f59e0b)" : "linear-gradient(90deg,#ef444460,#ef4444)" }}
                      />
                    </div>
                    <div className="text-[8px] text-gray-600 mt-0.5">
                      {hybridConfidence >= 72
                        ? `Price is outside the display channel — momentum signal. New trade barriers reset to current price ±offset.`
                        : hybridConfidence >= 55
                        ? "Price near channel edge — approaching breakout zone"
                        : "Price inside channel — both contracts at risk, hold off"}
                      {" · "}{hybridAutoFired}/{hybridAutoCount} auto fired
                    </div>
                  </div>

                  {/* Barrier Fit */}
                  {hybridTypicalDisplace !== null && (() => {
                    const ho      = hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset;
                    const lo      = hybridHalfBarrier ? hybridLowerOffset  / 2 : hybridLowerOffset;
                    const barrier = Math.max(ho, lo);
                    const ratio   = hybridTypicalDisplace / barrier;
                    const fit     = ratio >= 1.3 ? "good" : ratio >= 0.8 ? "marginal" : "wide";
                    const suggest = (hybridTypicalDisplace * 0.65).toFixed(2);
                    return (
                      <div className={`mt-2 rounded-xl border px-3 py-2 text-[9px] space-y-0.5 ${fit === "good" ? "border-emerald-500/20 bg-emerald-500/[0.04]" : fit === "marginal" ? "border-amber-500/20 bg-amber-500/[0.04]" : "border-red-500/20 bg-red-500/[0.04]"}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400 uppercase tracking-wider font-semibold">Barrier Fit · Typical {hybridDuration}s move</span>
                          <span className={`font-bold font-mono ${fit === "good" ? "text-emerald-400" : fit === "marginal" ? "text-amber-400" : "text-red-400"}`}>
                            ±{hybridTypicalDisplace.toFixed(3)} {fit === "good" ? "✓ Good" : fit === "marginal" ? "~ Marginal" : "⚠ Too Wide"}
                          </span>
                        </div>
                        <p className="text-gray-500 leading-relaxed">
                          {fit === "good"
                            ? `Market typically moves ±${hybridTypicalDisplace.toFixed(3)} in ${hybridDuration}s — your barrier ±${barrier.toFixed(2)} is comfortably achievable.`
                            : fit === "marginal"
                            ? `Market moves ±${hybridTypicalDisplace.toFixed(3)} in ${hybridDuration}s — barrier ±${barrier.toFixed(2)} is borderline. Consider reducing to ±${suggest}.`
                            : `Market only moves ±${hybridTypicalDisplace.toFixed(3)} in ${hybridDuration}s — barrier ±${barrier.toFixed(2)} is too wide. Both contracts will likely lose. Reduce to ±${suggest} or increase duration.`}
                        </p>
                      </div>
                    );
                  })()}
                </motion.div>
              )}

              {/* Trade Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button className={`${S.btn} text-white`} style={{ background: "#22c55e" }} onClick={() => buyHybrid("higher")} disabled={!isAuth || hybridBuying !== null}>
                  {hybridBuying === "higher" ? <RefreshCw size={14} className="animate-spin" /> : <ArrowUp size={14} />}HIGHER
                </button>
                <button className={`${S.btn} text-white`} style={{ background: "#ef4444" }} onClick={() => buyHybrid("lower")} disabled={!isAuth || hybridBuying !== null}>
                  {hybridBuying === "lower" ? <RefreshCw size={14} className="animate-spin" /> : <ArrowDown size={14} />}LOWER
                </button>
              </div>
              <button className={`${S.btn} text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500`} onClick={buyHybridBoth} disabled={!isAuth || hybridBuying !== null}>
                {hybridBuying === "both" ? <RefreshCw size={14} className="animate-spin" /> : <Layers size={14} />}↑↓ HIGHER &amp; LOWER — Combined
              </button>

              {/* ── RUN AUTO TRADER button ── */}
              <div className="rounded-2xl border border-violet-500/30 bg-violet-500/[0.06] p-4 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <Bot size={15} className="text-violet-400" />
                  <span className="text-sm font-bold text-white">Run Auto Trader</span>
                  {fusionAutoRunning && (
                    <span className="ml-auto text-[9px] font-bold text-violet-300 bg-violet-500/15 border border-violet-500/30 px-2 py-px rounded-full animate-pulse">
                      {fusionAutoProgress.done}/{fusionAutoProgress.total} trades
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Trades</label>
                    <Input
                      className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl"
                      type="number"
                      min={1}
                      step={1}
                      value={fusionAutoRounds}
                      onChange={e => setFusionAutoRounds(Math.max(1, parseInt(e.target.value) || 1))}
                      disabled={fusionAutoRunning}
                    />
                  </div>
                  <div className="flex-1 pt-5">
                    <button
                      className={`${S.btn} text-white w-full`}
                      style={{ background: fusionAutoRunning ? "#374151" : `linear-gradient(135deg,#7c3aed,#4f46e5)` }}
                      onClick={runFusionAuto}
                      disabled={!isAuth || fusionAutoRunning}>
                      <Play size={12} />{`Run ${fusionAutoRounds} Trade${fusionAutoRounds !== 1 ? "s" : ""}`}
                    </button>
                  </div>
                </div>
                {fusionAutoRunning && (
                  <div className="space-y-1.5">
                    <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${fusionAutoWaiting ? "bg-amber-400 animate-pulse" : fusionAutoSettling ? "bg-sky-400" : "bg-violet-400"}`}
                        style={{ width: `${fusionAutoProgress.total > 0 ? (fusionAutoProgress.done / fusionAutoProgress.total) * 100 : 0}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      {fusionAutoWaiting ? (
                        <span className="text-[9px] text-amber-300 animate-pulse flex items-center gap-1">
                          ⏳ Waiting for confidence ≥ {hybridAutoMinConf}% · now {Math.round(hybridConfidence)}%
                        </span>
                      ) : fusionAutoSettling ? (
                        <span className="text-[9px] text-sky-300 flex items-center gap-1">
                          ⏱ Trade {fusionAutoProgress.done}/{fusionAutoProgress.total} settling · next in {fusionAutoCountdown}s
                        </span>
                      ) : (
                        <span className="text-[9px] text-violet-300 animate-pulse flex items-center gap-1">
                          🔴 Placing trade {fusionAutoProgress.done + 1}/{fusionAutoProgress.total}…
                        </span>
                      )}
                      <button
                        className="shrink-0 text-[9px] text-red-400 font-bold flex items-center gap-1 hover:text-red-300"
                        onClick={() => { fusionAutoStopRef.current = true; fusionAutoRunningRef.current = false; setFusionAutoRunning(false); setFusionAutoWaiting(false); setFusionAutoSettling(false); setFusionAutoCountdown(0); }}
                      >
                        <StopCircle size={10} />Stop
                      </button>
                    </div>
                  </div>
                )}
                <p className="text-[9px] text-gray-500">Each trade fires only when confidence ≥ {hybridAutoMinConf}% · waits for full settlement before next · results in Trade History</p>
              </div>

              {/* Auto Trading (toggle mode) */}
              <div className={`${S.card} space-y-3`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5"><Bot size={12} className="text-violet-400" /><span className="text-xs font-bold text-white">Auto Trading (Confidence Mode)</span></div>
                  <button onClick={() => { setHybridAutoEnabled(v => !v); setHybridAutoFired(0); }}>
                    {hybridAutoEnabled ? <ToggleRight size={26} className="text-violet-400" /> : <ToggleLeft size={26} className="text-gray-700" />}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1">Min Confidence</label>
                    <select className="bg-white/[0.04] border border-white/[0.07] rounded-lg px-2 py-1.5 text-[11px] text-white focus:outline-none w-full" value={hybridAutoMinConf} onChange={e => setHybridAutoMinConf(Number(e.target.value))}>
                      {[55,60,65,70,75,80,85].map(v => <option key={v} value={v}>{v}%</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1">Trade Count</label>
                    <select className="bg-white/[0.04] border border-white/[0.07] rounded-lg px-2 py-1.5 text-[11px] text-white focus:outline-none w-full" value={hybridAutoCount} onChange={e => setHybridAutoCount(Number(e.target.value))}>
                      {[1,2,3,5,7,10,15,20].map(v => <option key={v} value={v}>{v} trade{v > 1 ? "s" : ""}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-gray-500">Fires <span className="text-violet-300 font-bold">HIGHER + LOWER</span> when confidence ≥ {hybridAutoMinConf}%</span>
                  <button onClick={() => setHybridAutoFired(0)} className="text-amber-400 hover:text-amber-300 font-semibold text-[9px] underline underline-offset-2">Reset ({hybridAutoFired}/{hybridAutoCount})</button>
                </div>
                {hybridAutoEnabled && hybridAutoFired >= hybridAutoCount && (
                  <div className="text-[9px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-1.5 text-center">
                    ✓ {hybridAutoCount} trade{hybridAutoCount > 1 ? "s" : ""} completed — click Reset to run again
                  </div>
                )}
              </div>

              {/* Honest explanation */}
              <div className="rounded-2xl p-4 border border-violet-500/15 bg-violet-500/[0.05] text-[10px] text-gray-400 space-y-1.5">
                <p className="text-violet-300 font-semibold">What confidence means in Fusion — and why you still lose</p>
                <p>Confidence = the % of the last 50 ticks (cross-checked against last 20) that went in the predicted direction. <span className="text-white font-bold">65% means 65 of the last 100 ticks went {hybridPrediction.toLowerCase()}</span> — not that the next trade has a 65% chance of winning.</p>
                <p><span className="text-white font-bold">You lose</span> when the market reverses after you enter. Each tick is near-random — past direction does not guarantee future direction.</p>
                <p className="text-amber-300 font-semibold">Rule: only trade when confidence ≥ 65% AND both windows (20-tick and 50-tick) agree. Below 60% is essentially a coin flip — don't trade.</p>
              </div>
              <VolatilityGuide strategyId="bouncex" />
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ╔══ SNIPEX ════════════════════════════════════════════════════════╗ */}
          {activeStrategy === "snipex" && (
            <div className="p-4 space-y-3 max-w-[640px] mx-auto">
              {/* Header */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/15 flex items-center justify-center"><Zap size={16} className="text-sky-400" /></div>
                  <div>
                    <h2 className="text-base font-bold text-white tracking-tight">Marksman Settings</h2>
                    <p className="text-[10px] text-gray-500">Precision digit targeting · Matches / Differs</p>
                  </div>
                </div>
                {isAuth && (
                  <span className="flex items-center gap-1.5 text-[9px] font-bold text-emerald-400 bg-emerald-400/8 border border-emerald-400/20 px-2.5 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />Live
                  </span>
                )}
              </div>

              {/* Settings row — Market + Type + Stake */}
              <div className={S.card}>
                <div className="grid grid-cols-3 gap-3 mb-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1">Market</label>
                    <select className={S.sel} value={tradexSymbol} onChange={e => setTradexSymbol(e.target.value)}>
                      {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1">Trade Type</label>
                    <select className={S.sel} value={tradexType} onChange={e => setTradexType(e.target.value)}>
                      <option value="DIGITMATCH">Matches</option>
                      <option value="DIGITDIFF">Differs</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1">Stake ($)</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl text-sm" value={tradexStake} onChange={e => setTradexStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                </div>
                {/* Live price strip */}
                {deriv.ticks[tradexSymbol] && (
                  <div className="flex items-center gap-3 pt-2 border-t border-white/[0.05]">
                    <span className="text-[9px] text-gray-600 uppercase tracking-wider">Live Price</span>
                    <span className="font-mono text-xs font-bold text-white">{deriv.ticks[tradexSymbol].quote.toFixed(5)}</span>
                    <span className="text-[10px] font-black text-sky-300 bg-sky-500/10 border border-sky-500/20 px-2 py-px rounded-md">
                      Last digit: {tradexLastDigit ?? "—"}
                    </span>
                  </div>
                )}
              </div>

              {/* DIGIT PREDICTION GRID */}
              <div className={S.card}>
                {tradexSignal.sampleSize < 50 ? (
                  <div className="h-28 flex items-center justify-center gap-2 text-[11px] text-gray-600">
                    <RefreshCw size={12} className="animate-spin text-sky-500/50" />Collecting live data…
                  </div>
                ) : (
                  <DigitBoard
                    freqs={tradexSignal.digitFreq}
                    hotDigit={tradexSignal.hotDigit}
                    coldDigit={tradexSignal.coldDigit}
                    lastDigit={tradexLastDigit}
                    sampleSize={tradexSignal.sampleSize}
                    targetDigit={tradexBarrier}
                    onSelectDigit={setTradexBarrier}
                    symbol={tradexSymbol}
                  />
                )}
              </div>

              {/* Even/Odd split */}
              {tradexSignal.sampleSize >= 5 && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl p-3 border border-emerald-500/15 bg-emerald-500/[0.05]">
                    <div className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider mb-0.5">Even</div>
                    <div className="text-lg font-bold font-mono text-white">{tradexSignal.evenPct.toFixed(1)}%</div>
                    <div className="text-[9px] text-gray-600">{tradexSignal.evenCount} hits · 0,2,4,6,8</div>
                    <div className="mt-1.5 h-1 bg-white/[0.06] rounded-full overflow-hidden"><div className="h-full bg-emerald-400 rounded-full" style={{ width: `${tradexSignal.evenPct}%` }} /></div>
                  </div>
                  <div className="rounded-xl p-3 border border-red-500/15 bg-red-500/[0.05]">
                    <div className="text-[9px] font-bold text-red-400 uppercase tracking-wider mb-0.5">Odd</div>
                    <div className="text-lg font-bold font-mono text-white">{tradexSignal.oddPct.toFixed(1)}%</div>
                    <div className="text-[9px] text-gray-600">{tradexSignal.oddCount} hits · 1,3,5,7,9</div>
                    <div className="mt-1.5 h-1 bg-white/[0.06] rounded-full overflow-hidden"><div className="h-full bg-red-400 rounded-full" style={{ width: `${tradexSignal.oddPct}%` }} /></div>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="space-y-3">
                {/* Single trade */}
                <button
                  className="w-full rounded-xl font-bold text-[13px] py-3 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-40"
                  style={{ background: "linear-gradient(90deg,#0ea5e9,#38bdf8)", color: "#fff" }}
                  onClick={() => buyDigit(tradexSymbol, tradexType, tradexBarrier, tradexStake)}
                  disabled={!isAuth || buying || tradexFiring}
                >
                  {buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
                  Place {tradexType === "DIGITMATCH" ? "MATCH" : "DIFFER"} · Digit {tradexBarrier}
                </button>

                {/* Batch fire controls */}
                <div className={`${S.card} space-y-2.5`}>
                  <p className={S.label}><Zap size={9} />Rapid fire · select count then fire</p>

                  {/* Count selector */}
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 5, 7, 10].map(n => (
                      <button
                        key={n}
                        onClick={() => setTradexFireCount(n)}
                        className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold transition-all border ${tradexFireCount === n ? "bg-sky-500/20 text-sky-300 border-sky-500/40" : "bg-white/[0.04] text-gray-500 border-white/[0.07] hover:border-sky-500/30"}`}
                      >{n}×</button>
                    ))}
                  </div>

                  {/* Fire DIFFERS / Fire MATCHES */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      className="rounded-xl font-black text-[12px] py-2.5 flex items-center justify-center gap-1.5 transition-all active:scale-[0.97] disabled:opacity-40 border border-emerald-500/30"
                      style={{ background: "linear-gradient(135deg,#064e3b,#16a34a)" }}
                      onClick={async () => {
                        if (tradexFiring || !isAuth) return;
                        setTradexFiring(true);
                        for (let i = 0; i < tradexFireCount; i++) {
                          await buyDigit(tradexSymbol, "DIGITDIFF", tradexBarrier, tradexStake);
                          if (i < tradexFireCount - 1) await new Promise(r => setTimeout(r, 800));
                        }
                        setTradexFiring(false);
                      }}
                      disabled={!isAuth || tradexFiring || buying}
                    >
                      {tradexFiring ? <RefreshCw size={12} className="animate-spin text-emerald-300" /> : <Repeat2 size={12} className="text-emerald-300" />}
                      <span className="text-white">{tradexFireCount}× DIFFERS</span>
                    </button>

                    <button
                      className="rounded-xl font-black text-[12px] py-2.5 flex items-center justify-center gap-1.5 transition-all active:scale-[0.97] disabled:opacity-40 border border-red-500/30"
                      style={{ background: "linear-gradient(135deg,#7f1d1d,#dc2626)" }}
                      onClick={async () => {
                        if (tradexFiring || !isAuth) return;
                        setTradexFiring(true);
                        for (let i = 0; i < tradexFireCount; i++) {
                          await buyDigit(tradexSymbol, "DIGITMATCH", tradexBarrier, tradexStake);
                          if (i < tradexFireCount - 1) await new Promise(r => setTimeout(r, 800));
                        }
                        setTradexFiring(false);
                      }}
                      disabled={!isAuth || tradexFiring || buying}
                    >
                      {tradexFiring ? <RefreshCw size={12} className="animate-spin text-red-300" /> : <Zap size={12} className="text-red-300" />}
                      <span className="text-white">{tradexFireCount}× MATCHES</span>
                    </button>
                  </div>

                  {tradexFiring && (
                    <p className="text-[9px] text-amber-400 text-center animate-pulse">Firing batch · do not close this panel…</p>
                  )}
                </div>
              </div>

              {/* Price Chart */}
              <div className={S.card}>
                <MiniPriceChart prices={deriv.priceHistory[tradexSymbol] || []} color="#38bdf8" label="Live Price · Snipe" />
              </div>

              {/* Confidence bar */}
              <div className={S.card}>
                <div className="flex items-center justify-between mb-2">
                  <span className={S.label}><Activity size={9} />Signal Confidence</span>
                  <span className="font-mono text-sm font-bold" style={{ color: snipexConf >= 65 ? "#38bdf8" : snipexConf >= 45 ? "#f59e0b" : "#ef4444" }}>{snipexConf}%</span>
                </div>
                <div className="h-2.5 bg-white/[0.06] rounded-full overflow-hidden mb-1">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${snipexConf}%`, background: snipexConf >= 65 ? "linear-gradient(90deg,#0ea5e960,#38bdf8)" : snipexConf >= 45 ? "linear-gradient(90deg,#f59e0b60,#f59e0b)" : "linear-gradient(90deg,#ef444460,#ef4444)" }} />
                </div>
                <p className="text-[9px] text-gray-600">{snipexConf >= 65 ? "Strong signal — digit rarity is in your favour" : snipexConf >= 45 ? "Moderate — consider waiting for better odds" : "Weak — digit near baseline frequency"}</p>
              </div>
              <VolatilityGuide strategyId="snipex" />
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ╔══ EDGEX ═════════════════════════════════════════════════════════╗ */}
          {activeStrategy === "edgex" && (
            <div className="p-5 space-y-4 max-w-[520px] mx-auto">
              {/* Header */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/15 flex items-center justify-center"><Activity size={18} className="text-amber-400" /></div>
                  <div><h2 className="text-lg font-bold text-white tracking-tight">Apex</h2><p className="text-[10px] text-gray-500">Over/Under digit threshold</p></div>
                </div>
                {isAuth && <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-400/8 border border-emerald-400/20 px-3 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />LIVE</span>}
              </div>

              {/* OVER 0 / UNDER 9 Analysis */}
              {(edgeOver0Analysis || edgeUnder9Analysis) ? (
                <div className="space-y-3">
                  {/* Header */}
                  <div className="flex items-center gap-2">
                    <Brain size={12} className="text-amber-400" />
                    <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">Apex Smart Analysis · Last {edgeOver0Analysis?.sample ?? 0} ticks</span>
                  </div>

                  {/* Recommendation banner */}
                  {edgeOver0Analysis && edgeUnder9Analysis && (() => {
                    const o0 = edgeOver0Analysis.pct;
                    const u9 = edgeUnder9Analysis.pct;
                    const bothStrong = o0 >= 88 && u9 >= 88;
                    const over0Hot   = o0 > u9 || edgeOver0Analysis.streak > edgeUnder9Analysis.streak;
                    return (
                      <div className={`rounded-2xl px-4 py-3 border ${bothStrong ? "border-emerald-500/30 bg-emerald-500/[0.07]" : over0Hot ? "border-emerald-500/25 bg-emerald-500/[0.05]" : "border-blue-500/25 bg-blue-500/[0.05]"}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${bothStrong ? "bg-emerald-400/15 text-emerald-300" : over0Hot ? "bg-emerald-400/12 text-emerald-300" : "bg-blue-400/12 text-blue-300"}`}>
                            {bothStrong ? "✓ BOTH SAFE" : over0Hot ? "▲ OVER 0 FAVOURED" : "▼ UNDER 9 FAVOURED"}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-300 leading-snug">
                          {bothStrong
                            ? <>Both <span className="text-emerald-300 font-bold">OVER 0</span> ({o0}%) and <span className="text-blue-300 font-bold">UNDER 9</span> ({u9}%) are running above 88% hit rate — conditions are ideal.</>
                            : over0Hot
                              ? <>Digit 0 appeared only <span className="text-white font-bold">{edgeOver0Analysis.digit0Count}×</span> in last {edgeOver0Analysis.sample} ticks — <span className="text-emerald-300 font-bold">OVER 0</span> is the stronger play right now.</>
                              : <>Digit 9 appeared only <span className="text-white font-bold">{edgeUnder9Analysis.digit9Count}×</span> in last {edgeUnder9Analysis.sample} ticks — <span className="text-blue-300 font-bold">UNDER 9</span> is the stronger play right now.</>
                          }
                        </p>
                      </div>
                    );
                  })()}

                  {/* Two confidence cards side by side */}
                  <div className="grid grid-cols-2 gap-3">
                    {/* OVER 0 card */}
                    {edgeOver0Analysis && (
                      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <ArrowUp size={11} className="text-emerald-400" />
                            <span className="text-[10px] font-black text-emerald-300">OVER 0</span>
                          </div>
                          <span className={`text-xs font-black font-mono ${edgeOver0Analysis.pct >= 88 ? "text-emerald-300" : edgeOver0Analysis.pct >= 82 ? "text-amber-300" : "text-red-400"}`}>{edgeOver0Analysis.pct}%</span>
                        </div>
                        <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${edgeOver0Analysis.pct}%`, background: edgeOver0Analysis.pct >= 88 ? "linear-gradient(90deg,#10b98160,#34d399)" : edgeOver0Analysis.pct >= 82 ? "linear-gradient(90deg,#f59e0b60,#f59e0b)" : "linear-gradient(90deg,#ef444460,#ef4444)" }} />
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-gray-500">
                          <span>Digit 0: <span className="text-white font-bold">{edgeOver0Analysis.digit0Count}×</span></span>
                          <span>Streak: <span className="text-emerald-400 font-bold">{edgeOver0Analysis.streak}</span></span>
                        </div>
                        <p className="text-[8.5px] text-gray-600 leading-tight">
                          {edgeOver0Analysis.pct >= 88 ? "Strong — trade OVER 0" : edgeOver0Analysis.pct >= 82 ? "Moderate — watch for 0s" : "Caution — digit 0 running hot"}
                        </p>
                      </div>
                    )}

                    {/* UNDER 9 card */}
                    {edgeUnder9Analysis && (
                      <div className="rounded-2xl border border-blue-500/20 bg-blue-500/[0.04] p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <ArrowDown size={11} className="text-blue-400" />
                            <span className="text-[10px] font-black text-blue-300">UNDER 9</span>
                          </div>
                          <span className={`text-xs font-black font-mono ${edgeUnder9Analysis.pct >= 88 ? "text-blue-300" : edgeUnder9Analysis.pct >= 82 ? "text-amber-300" : "text-red-400"}`}>{edgeUnder9Analysis.pct}%</span>
                        </div>
                        <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${edgeUnder9Analysis.pct}%`, background: edgeUnder9Analysis.pct >= 88 ? "linear-gradient(90deg,#2563eb60,#60a5fa)" : edgeUnder9Analysis.pct >= 82 ? "linear-gradient(90deg,#f59e0b60,#f59e0b)" : "linear-gradient(90deg,#ef444460,#ef4444)" }} />
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-gray-500">
                          <span>Digit 9: <span className="text-white font-bold">{edgeUnder9Analysis.digit9Count}×</span></span>
                          <span>Streak: <span className="text-blue-400 font-bold">{edgeUnder9Analysis.streak}</span></span>
                        </div>
                        <p className="text-[8.5px] text-gray-600 leading-tight">
                          {edgeUnder9Analysis.pct >= 88 ? "Strong — trade UNDER 9" : edgeUnder9Analysis.pct >= 82 ? "Moderate — watch for 9s" : "Caution — digit 9 running hot"}
                        </p>
                      </div>
                    )}

                    {/* OVER 1 card */}
                    {edgeOver1Analysis && (
                      <div className="rounded-2xl border border-teal-500/20 bg-teal-500/[0.04] p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <ArrowUp size={11} className="text-teal-400" />
                            <span className="text-[10px] font-black text-teal-300">OVER 1</span>
                          </div>
                          <span className={`text-xs font-black font-mono ${edgeOver1Analysis.pct >= 80 ? "text-teal-300" : edgeOver1Analysis.pct >= 74 ? "text-amber-300" : "text-red-400"}`}>{edgeOver1Analysis.pct}%</span>
                        </div>
                        <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${edgeOver1Analysis.pct}%`, background: edgeOver1Analysis.pct >= 80 ? "linear-gradient(90deg,#0d948860,#2dd4bf)" : edgeOver1Analysis.pct >= 74 ? "linear-gradient(90deg,#f59e0b60,#f59e0b)" : "linear-gradient(90deg,#ef444460,#ef4444)" }} />
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-gray-500">
                          <span>0–1 kills: <span className="text-white font-bold">{edgeOver1Analysis.killCount}×</span></span>
                          <span>Streak: <span className="text-teal-400 font-bold">{edgeOver1Analysis.streak}</span></span>
                        </div>
                        <p className="text-[8.5px] text-gray-600 leading-tight">
                          {edgeOver1Analysis.pct >= 80 ? "Strong — trade OVER 1" : edgeOver1Analysis.pct >= 74 ? "Moderate — watch for 0s & 1s" : "Caution — 0s & 1s running hot"}
                        </p>
                      </div>
                    )}

                    {/* UNDER 8 card */}
                    {edgeUnder8Analysis && (
                      <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <ArrowDown size={11} className="text-indigo-400" />
                            <span className="text-[10px] font-black text-indigo-300">UNDER 8</span>
                          </div>
                          <span className={`text-xs font-black font-mono ${edgeUnder8Analysis.pct >= 80 ? "text-indigo-300" : edgeUnder8Analysis.pct >= 74 ? "text-amber-300" : "text-red-400"}`}>{edgeUnder8Analysis.pct}%</span>
                        </div>
                        <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${edgeUnder8Analysis.pct}%`, background: edgeUnder8Analysis.pct >= 80 ? "linear-gradient(90deg,#4338ca60,#818cf8)" : edgeUnder8Analysis.pct >= 74 ? "linear-gradient(90deg,#f59e0b60,#f59e0b)" : "linear-gradient(90deg,#ef444460,#ef4444)" }} />
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-gray-500">
                          <span>8–9 kills: <span className="text-white font-bold">{edgeUnder8Analysis.killCount}×</span></span>
                          <span>Streak: <span className="text-indigo-400 font-bold">{edgeUnder8Analysis.streak}</span></span>
                        </div>
                        <p className="text-[8.5px] text-gray-600 leading-tight">
                          {edgeUnder8Analysis.pct >= 80 ? "Strong — trade UNDER 8" : edgeUnder8Analysis.pct >= 74 ? "Moderate — watch for 8s & 9s" : "Caution — 8s & 9s running hot"}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[10px] text-gray-500 text-center">
                  Collecting ticks… analysis appears after 50 ticks
                </div>
              )}

              {/* Quick trade buttons — OVER 0 / OVER 1 / UNDER 8 / UNDER 9 */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  className="rounded-2xl font-black text-[13px] py-3 flex flex-col items-center justify-center gap-0.5 transition-all active:scale-[0.97] disabled:opacity-40 border border-emerald-500/30 hover:border-emerald-400/50"
                  style={{ background: "linear-gradient(135deg,#064e3b,#059669)" }}
                  onClick={() => { setMillxBarrier("0"); setMillxType("DIGITOVER"); buyDigit(millxSymbol, "DIGITOVER", "0", millxStake); }}
                  disabled={!isAuth || buying}
                >
                  <div className="flex items-center gap-1.5 text-white">
                    {buying && millxType === "DIGITOVER" && millxBarrier === "0" ? <RefreshCw size={13} className="animate-spin" /> : <ArrowUp size={13} />}
                    OVER 0
                  </div>
                  <span className="text-[9px] text-emerald-300/70 font-normal">Digits 1–9 win · ~90%</span>
                </button>
                <button
                  className="rounded-2xl font-black text-[13px] py-3 flex flex-col items-center justify-center gap-0.5 transition-all active:scale-[0.97] disabled:opacity-40 border border-teal-500/30 hover:border-teal-400/50"
                  style={{ background: "linear-gradient(135deg,#0d4f3c,#0d9488)" }}
                  onClick={() => { setMillxBarrier("1"); setMillxType("DIGITOVER"); buyDigit(millxSymbol, "DIGITOVER", "1", millxStake); }}
                  disabled={!isAuth || buying}
                >
                  <div className="flex items-center gap-1.5 text-white">
                    {buying && millxType === "DIGITOVER" && millxBarrier === "1" ? <RefreshCw size={13} className="animate-spin" /> : <ArrowUp size={13} />}
                    OVER 1
                  </div>
                  <span className="text-[9px] text-teal-300/70 font-normal">Digits 2–9 win · ~80%</span>
                </button>
                <button
                  className="rounded-2xl font-black text-[13px] py-3 flex flex-col items-center justify-center gap-0.5 transition-all active:scale-[0.97] disabled:opacity-40 border border-indigo-500/30 hover:border-indigo-400/50"
                  style={{ background: "linear-gradient(135deg,#1e1b4b,#4338ca)" }}
                  onClick={() => { setMillxBarrier("8"); setMillxType("DIGITUNDER"); buyDigit(millxSymbol, "DIGITUNDER", "8", millxStake); }}
                  disabled={!isAuth || buying}
                >
                  <div className="flex items-center gap-1.5 text-white">
                    {buying && millxType === "DIGITUNDER" && millxBarrier === "8" ? <RefreshCw size={13} className="animate-spin" /> : <ArrowDown size={13} />}
                    UNDER 8
                  </div>
                  <span className="text-[9px] text-indigo-300/70 font-normal">Digits 0–7 win · ~80%</span>
                </button>
                <button
                  className="rounded-2xl font-black text-[13px] py-3 flex flex-col items-center justify-center gap-0.5 transition-all active:scale-[0.97] disabled:opacity-40 border border-blue-500/30 hover:border-blue-400/50"
                  style={{ background: "linear-gradient(135deg,#1e3a5f,#2563eb)" }}
                  onClick={() => { setMillxBarrier("9"); setMillxType("DIGITUNDER"); buyDigit(millxSymbol, "DIGITUNDER", "9", millxStake); }}
                  disabled={!isAuth || buying}
                >
                  <div className="flex items-center gap-1.5 text-white">
                    {buying && millxType === "DIGITUNDER" && millxBarrier === "9" ? <RefreshCw size={13} className="animate-spin" /> : <ArrowDown size={13} />}
                    UNDER 9
                  </div>
                  <span className="text-[9px] text-blue-300/70 font-normal">Digits 0–8 win · ~90%</span>
                </button>
              </div>

              {/* Live digit stream — OVER 0 (1-9 green) / UNDER 9 (0-8 blue) / last digit pulse */}
              <div className={S.card}>
                <p className={S.label}><Activity size={9} />Live digit stream · last {Math.min(50, edgeTicks.length)} ticks · green = OVER 0 wins · blue = UNDER 9 wins</p>
                <div className="grid grid-cols-5 gap-2 mt-2">
                  {[0,1,2,3,4,5,6,7,8,9].map(d => {
                    const last = edgeTicks.slice(-50);
                    const cnt  = last.filter((x: number) => x === d).length;
                    const pct  = last.length > 0 ? Math.round(cnt / last.length * 100) : 0;
                    const isLast = edgeLastDigit === d;
                    const isZero = d === 0;
                    const isNine = d === 9;
                    return (
                      <div
                        key={d}
                        className={`rounded-xl p-2.5 border text-center transition-all duration-200 ${
                          isLast
                            ? "border-white/50 bg-white/[0.12] shadow-[0_0_14px_#ffffff30]"
                            : isZero ? "border-red-500/30 bg-red-500/[0.06]"
                            : isNine ? "border-orange-500/30 bg-orange-500/[0.06]"
                            : "border-emerald-500/20 bg-emerald-500/[0.04]"
                        }`}
                      >
                        <div className={`text-lg font-black font-mono ${
                          isLast ? "text-white" : isZero ? "text-red-400" : isNine ? "text-orange-400" : "text-emerald-300"
                        }`}>{d}</div>
                        <div className={`text-[9px] font-bold mt-0.5 ${isZero ? "text-red-500" : isNine ? "text-orange-500" : "text-emerald-500"}`}>{pct}%</div>
                        <div className="mt-1 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(pct * 4, 100)}%`, background: isZero ? "#ef4444" : isNine ? "#f97316" : "#10b981" }} />
                        </div>
                        {isLast && <div className="mt-1 flex justify-center"><span className="w-1.5 h-1.5 rounded-full animate-ping bg-white/70" /></div>}
                        {isZero && <div className="text-[7px] text-red-400 font-bold mt-0.5">KILL O0</div>}
                        {isNine && <div className="text-[7px] text-orange-400 font-bold mt-0.5">KILL U9</div>}
                      </div>
                    );
                  })}
                </div>
                <p className="text-[9px] text-gray-600 mt-2 text-center">
                  <span className="text-emerald-400">Digits 1–9 win OVER 0</span> · <span className="text-red-400">0 kills OVER 0</span> · <span className="text-orange-400">9 kills UNDER 9</span>
                  {edgeLastDigit !== null && <> · Last: <span className="text-white font-bold">{edgeLastDigit}</span></>}
                </p>
              </div>

              {/* Settings — index + stake only */}
              <div className={`${S.card} space-y-3`}>
                <p className="text-[10px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5"><Activity size={10} />Apex Settings</p>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Select Index</label>
                  <select className={S.sel} value={millxSymbol} onChange={e => setMillxSymbol(e.target.value)}>
                    {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Stake Amount ($)</label>
                  <div className="flex items-center gap-2">
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl flex-1" value={millxStake} onChange={e => setMillxStake(e.target.value)} type="number" min={0.35} step={0.35} />
                    {[1,2,5,10].map(v => (
                      <button key={v} onClick={() => setMillxStake(String(v))} className={`text-[10px] font-bold px-3 h-9 rounded-xl border transition-all ${parseFloat(millxStake) === v ? "bg-amber-500/20 text-amber-300 border-amber-500/40" : "bg-white/[0.04] text-gray-400 border-white/[0.07] hover:border-amber-500/30"}`}>${v}</button>
                    ))}
                  </div>
                  <p className="text-[9px] text-gray-600 mt-1">Stake: ${parseFloat(millxStake).toFixed(2)}</p>
                </div>
              </div>

              <VolatilityGuide strategyId="edgex" />
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ╔══ ACCUX ═════════════════════════════════════════════════════════╗ */}
          {activeStrategy === "accux" && (
            <div className="p-5 space-y-4 max-w-[520px] mx-auto">
              <div className="flex items-center gap-3 pt-1">
                <div className="w-10 h-10 rounded-2xl bg-purple-500/15 flex items-center justify-center"><Target size={18} className="text-purple-400" /></div>
                <div><h2 className="text-lg font-bold text-white tracking-tight">Vault</h2><p className="text-[10px] text-gray-500">Compound accumulator with configurable growth</p></div>
              </div>
              <div className={`${S.card} space-y-3`}>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Market</label>
                  <select className={S.sel} value={accumSymbol} onChange={e => setAccumSymbol(e.target.value)}>
                    {ACCUM_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-2">Growth Rate</label>
                  <div className="flex gap-2">
                    {GROWTH_RATES.map(g => (
                      <button key={g.value} onClick={() => setAccumGrowth(g.value)} className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${accumGrowth === g.value ? "bg-purple-500 text-white shadow-lg shadow-purple-500/20" : "bg-white/[0.04] text-gray-400 border border-white/[0.07] hover:bg-white/[0.07]"}`}>{g.label}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Stake ($)</label>
                  <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={accumStake} onChange={e => setAccumStake(e.target.value)} type="number" min={1} step={1} />
                </div>
                {/* Take profit */}
                <div className={`rounded-xl border p-3 space-y-2.5 transition-all ${accumTpEnabled ? "border-emerald-500/30 bg-emerald-500/[0.05]" : "border-white/[0.06] bg-white/[0.02]"}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-bold text-white">Take Profit</p>
                      <p className="text-[9px] text-gray-500">Auto-sell when profit reaches target</p>
                    </div>
                    <button
                      onClick={() => setAccumTpEnabled(v => !v)}
                      className="shrink-0"
                    >
                      {accumTpEnabled
                        ? <ToggleRight size={22} className="text-emerald-400" />
                        : <ToggleLeft size={22} className="text-gray-600" />}
                    </button>
                  </div>
                  {accumTpEnabled && (
                    <div className="space-y-2">
                      <label className="text-[9px] text-gray-500 uppercase tracking-wider block">Target profit ($)</label>
                      <div className="flex gap-1.5 items-center">
                        <Input
                          className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl flex-1"
                          value={accumTakeProfit}
                          onChange={e => setAccumTakeProfit(e.target.value)}
                          type="number"
                          min={0.10}
                          step={0.50}
                        />
                        {[1, 2, 5, 10].map(v => (
                          <button
                            key={v}
                            onClick={() => setAccumTakeProfit(String(v))}
                            className={`text-[10px] font-bold px-2.5 h-9 rounded-xl border transition-all ${parseFloat(accumTakeProfit) === v ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" : "bg-white/[0.04] text-gray-400 border-white/[0.07] hover:border-emerald-500/30"}`}
                          >${v}</button>
                        ))}
                      </div>
                      <p className="text-[9px] text-emerald-400/80">Contract auto-sells the moment unrealised profit ≥ ${parseFloat(accumTakeProfit) > 0 ? parseFloat(accumTakeProfit).toFixed(2) : "—"}</p>
                    </div>
                  )}
                </div>

                <button className={`${S.btn} bg-purple-500 hover:bg-purple-400 text-white`} onClick={buyAccum} disabled={!isAuth || buying || accumAutoRunning}>
                  {buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}Start Vault · {accumGrowth * 100}% Growth{accumTpEnabled ? ` · TP $${accumTakeProfit}` : ""}
                </button>
              </div>

              {/* ── Auto-Trade section */}
              <div className={`${S.card} space-y-3`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-white flex items-center gap-1.5"><Zap size={11} className="text-purple-400" />Auto-Trade</p>
                    <p className="text-[9px] text-gray-500">Fires N trades in sequence — next starts after TP is hit</p>
                  </div>
                  <button onClick={() => setAccumAutoEnabled(v => !v)} className="shrink-0">
                    {accumAutoEnabled
                      ? <ToggleRight size={22} className="text-purple-400" />
                      : <ToggleLeft  size={22} className="text-gray-600" />}
                  </button>
                </div>

                {accumAutoEnabled && (
                  <div className="space-y-3 pt-1 border-t border-white/[0.06]">
                    {!accumTpEnabled && (
                      <div className="flex items-center gap-2 text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
                        <AlertTriangle size={11} className="shrink-0" />Take Profit must be enabled — auto-mode uses TP hit to advance each trade.
                      </div>
                    )}

                    <div>
                      <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Number of trades</label>
                      <div className="flex gap-1.5 items-center">
                        <Input
                          className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl flex-1"
                          type="number" min={1} max={50} step={1}
                          value={accumAutoCount}
                          onChange={e => setAccumAutoCount(Math.max(1, parseInt(e.target.value) || 1))}
                          disabled={accumAutoRunning}
                        />
                        {[3, 5, 10, 20].map(v => (
                          <button key={v}
                            onClick={() => setAccumAutoCount(v)}
                            disabled={accumAutoRunning}
                            className={`text-[10px] font-bold px-2.5 h-9 rounded-xl border transition-all ${accumAutoCount === v ? "bg-purple-500/20 text-purple-300 border-purple-500/40" : "bg-white/[0.04] text-gray-400 border-white/[0.07] hover:border-purple-500/30"}`}
                          >{v}</button>
                        ))}
                      </div>
                    </div>

                    {/* Progress bar while running */}
                    {accumAutoRunning && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[9px] text-gray-400">
                          <span>Trade {accumAutoResults.done}/{accumAutoCount}</span>
                          <span className={accumAutoResults.pnl >= 0 ? "text-emerald-400" : "text-red-400"}>
                            P&L {accumAutoResults.pnl >= 0 ? "+" : ""}{accumAutoResults.pnl.toFixed(2)}
                          </span>
                        </div>
                        <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-purple-400 transition-all duration-500"
                            style={{ width: `${(accumAutoResults.done / accumAutoCount) * 100}%` }} />
                        </div>
                        <div className="flex gap-3 text-[9px]">
                          <span className="text-emerald-400">✓ {accumAutoResults.won} TP hit</span>
                          <span className="text-red-400">✗ {accumAutoResults.lost} knocked out</span>
                        </div>
                      </div>
                    )}

                    {/* Finished summary */}
                    {!accumAutoRunning && accumAutoResults.done > 0 && (
                      <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5 space-y-0.5">
                        <p className="text-[9px] text-gray-400 font-semibold uppercase tracking-wider">Last run summary</p>
                        <div className="flex gap-4 text-[10px] mt-1">
                          <span className="text-emerald-400">✓ {accumAutoResults.won} won</span>
                          <span className="text-red-400">✗ {accumAutoResults.lost} lost</span>
                          <span className={`font-bold ${accumAutoResults.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                            {accumAutoResults.pnl >= 0 ? "+" : ""}{accumAutoResults.pnl.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2">
                      {!accumAutoRunning ? (
                        <button
                          className={`${S.btn} flex-1 bg-purple-600 hover:bg-purple-500 text-white`}
                          onClick={runVaultAuto}
                          disabled={!isAuth || buying}
                        >
                          <Zap size={13} />Run {accumAutoCount} Auto Trades
                        </button>
                      ) : (
                        <>
                          <div className={`${S.btn} flex-1 bg-purple-900/40 text-purple-300 cursor-default border border-purple-500/20`}>
                            <RefreshCw size={13} className="animate-spin" />Running {accumAutoResults.done}/{accumAutoCount}…
                          </div>
                          <button
                            className="px-4 rounded-xl bg-red-500/15 border border-red-500/25 text-red-400 hover:bg-red-500/25 text-xs font-bold transition-colors"
                            onClick={() => { accumAutoStopRef.current = true; }}
                          >
                            Stop
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Price Chart */}
              <div className={S.card}>
                <MiniPriceChart prices={deriv.priceHistory[accumSymbol] || []} color="#c084fc" label="Live Price · Accu" />
              </div>

              {/* Confidence bar */}
              <div className={S.card}>
                <div className="flex items-center justify-between mb-2">
                  <span className={S.label}><Activity size={9} />Market Stability</span>
                  <span className="font-mono text-sm font-bold" style={{ color: accuxConf >= 65 ? "#c084fc" : accuxConf >= 45 ? "#f59e0b" : "#ef4444" }}>{accuxConf}%</span>
                </div>
                <div className="h-2.5 bg-white/[0.06] rounded-full overflow-hidden mb-1">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${accuxConf}%`, background: accuxConf >= 65 ? "linear-gradient(90deg,#a855f760,#c084fc)" : accuxConf >= 45 ? "linear-gradient(90deg,#f59e0b60,#f59e0b)" : "linear-gradient(90deg,#ef444460,#ef4444)" }} />
                </div>
                <p className="text-[9px] text-gray-600">{accuxConf >= 65 ? "Low volatility — safe for accumulator growth" : accuxConf >= 45 ? "Moderate volatility — use lower growth rates" : "High volatility — risk of early knock-out"}</p>
              </div>
              <VolatilityGuide strategyId="accux" />
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ╔══ SHIELDX ═══════════════════════════════════════════════════════╗ */}
          {activeStrategy === "shield" && (
            <div className="p-5 space-y-4 max-w-[560px] mx-auto">
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 flex items-center justify-center"><Shield size={18} className="text-emerald-400" /></div>
                  <div><h2 className="text-lg font-bold text-white tracking-tight">Armor</h2><p className="text-[10px] text-gray-500">Smart hedge · simultaneous CALL + PUT</p></div>
                </div>
                {isAuth && <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-400/8 border border-emerald-400/20 px-3 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />LIVE</span>}
              </div>

              {/* Price Chart */}
              <div className={S.card}>
                <MiniPriceChart prices={deriv.priceHistory[shieldMarket] || []} color="#10b981" label="Live Price · Shield" />
              </div>

              {/* Config */}
              <div className={`${S.card} space-y-3`}>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Market</label>
                    <select className={S.sel} value={shieldMarket} onChange={e => setShieldMarket(e.target.value)}>
                      {HYBRID_MARKETS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Duration</label>
                    <select className={S.sel} value={shieldDuration} onChange={e => setShieldDuration(Number(e.target.value))}>
                      {DURATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Stake per side ($)</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={shieldStake} onChange={e => setShieldStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Barrier Offset</label>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setShieldBarrierOffset(v => Math.max(0.01, Math.round((v - 0.01) * 100) / 100))} className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-gray-300"><ChevronDown size={12} /></button>
                      <span className="flex-1 text-center font-mono text-sm font-bold text-emerald-400">±{shieldBarrierOffset.toFixed(2)}</span>
                      <button onClick={() => setShieldBarrierOffset(v => Math.round((v + 0.01) * 100) / 100)} className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-gray-300"><ChevronUp size={12} /></button>
                    </div>
                  </div>
                </div>
                {/* Recovery mode toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                  <div>
                    <div className="text-xs font-bold text-white">Recovery Mode</div>
                    <p className="text-[9px] text-gray-500">Double stake after a loss to recover</p>
                  </div>
                  <button onClick={() => setShieldRecovery(v => !v)}>
                    {shieldRecovery ? <ToggleRight size={24} className="text-emerald-400" /> : <ToggleLeft size={24} className="text-gray-700" />}
                  </button>
                </div>
                {/* Stake preview */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: "CALL stake", val: shieldRecovery && shieldLastResult === "loss" ? (parseFloat(shieldStake) || 1) * 2 : (parseFloat(shieldStake) || 1) },
                    { label: "PUT stake",  val: shieldRecovery && shieldLastResult === "loss" ? (parseFloat(shieldStake) || 1) * 2 : (parseFloat(shieldStake) || 1) },
                    { label: "Total",      val: (shieldRecovery && shieldLastResult === "loss" ? (parseFloat(shieldStake) || 1) * 2 : (parseFloat(shieldStake) || 1)) * 2 },
                  ].map(s => (
                    <div key={s.label} className="bg-white/[0.03] rounded-xl p-2 border border-white/[0.05]">
                      <div className="text-[8px] text-gray-600 mb-0.5">{s.label}</div>
                      <div className="font-mono text-sm font-bold text-white">${s.val.toFixed(2)}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Confidence Bar */}
              <div className={S.card}>
                <p className={S.label}><Activity size={9} />Hedge Confidence · Will price move far enough to hit a barrier?</p>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] text-gray-400">
                    {shieldConf >= 65 ? "Market activity above baseline — good conditions for Armor" : shieldConf >= 45 ? "Market activity near baseline — moderate conditions" : "Market unusually quiet — both sides risk expiring worthless"}
                  </span>
                  <span className="font-mono text-sm font-bold" style={{ color: shieldConf >= 65 ? "#10b981" : shieldConf >= 45 ? "#f59e0b" : "#ef4444" }}>{shieldConf}%</span>
                </div>
                <div className="relative h-2.5 bg-white/[0.06] rounded-full overflow-hidden mb-1">
                  <div className="absolute inset-y-0 w-px bg-white/25 z-10" style={{ left: `${shieldAutoMinConf}%` }} />
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${shieldConf}%`, background: shieldConf >= 65 ? "linear-gradient(90deg,#10b98160,#10b981)" : shieldConf >= 45 ? "linear-gradient(90deg,#f59e0b60,#f59e0b)" : "linear-gradient(90deg,#ef444460,#ef4444)" }}
                  />
                </div>
                <div className="text-[8px] text-gray-600">Confidence = current 10-tick activity vs 50-tick baseline. 65% = normal market, 75–82% = more active than usual, 92% = exceptional volatility. Drops toward 20% when market goes unusually flat. Threshold marker at {shieldAutoMinConf}%.</div>

                {/* Barrier Fit */}
                {shieldTypicalDisplace !== null && (() => {
                  const barrier = shieldBarrierOffset;
                  const ratio   = shieldTypicalDisplace / barrier;
                  const fit     = ratio >= 1.3 ? "good" : ratio >= 0.8 ? "marginal" : "wide";
                  const suggest = (shieldTypicalDisplace * 0.65).toFixed(2);
                  return (
                    <div className={`mt-2 rounded-xl border px-3 py-2 text-[9px] space-y-0.5 ${fit === "good" ? "border-emerald-500/20 bg-emerald-500/[0.04]" : fit === "marginal" ? "border-amber-500/20 bg-amber-500/[0.04]" : "border-red-500/20 bg-red-500/[0.04]"}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400 uppercase tracking-wider font-semibold">Barrier Fit · Typical {shieldDuration}s move</span>
                        <span className={`font-bold font-mono ${fit === "good" ? "text-emerald-400" : fit === "marginal" ? "text-amber-400" : "text-red-400"}`}>
                          ±{shieldTypicalDisplace.toFixed(3)} {fit === "good" ? "✓ Good" : fit === "marginal" ? "~ Marginal" : "⚠ Too Wide"}
                        </span>
                      </div>
                      <p className="text-gray-500 leading-relaxed">
                        {fit === "good"
                          ? `Market typically moves ±${shieldTypicalDisplace.toFixed(3)} in ${shieldDuration}s — barrier ±${barrier.toFixed(2)} is achievable.`
                          : fit === "marginal"
                          ? `Market moves ±${shieldTypicalDisplace.toFixed(3)} in ${shieldDuration}s — barrier ±${barrier.toFixed(2)} is borderline. Consider reducing to ±${suggest}.`
                          : `Market only moves ±${shieldTypicalDisplace.toFixed(3)} in ${shieldDuration}s — barrier ±${barrier.toFixed(2)} too wide. Both sides will likely lose. Reduce to ±${suggest} or increase duration.`}
                      </p>
                    </div>
                  );
                })()}
              </div>

              {/* How it works */}
              <div className="rounded-2xl p-4 border border-emerald-500/15 bg-emerald-500/[0.05] text-[10px] text-gray-400 space-y-1.5">
                <p className="text-emerald-300 font-semibold">How Shield hedges — and why you can lose both sides</p>
                <p>Places a <span className="text-emerald-400 font-bold">CALL</span> (wins if price rises past +offset) and a <span className="text-red-400 font-bold">PUT</span> (wins if price falls past −offset) at the same time.</p>
                <p><span className="text-white font-bold">You lose both</span> when the market moves sideways and never reaches either barrier before the contract expires. This is the main risk.</p>
                <p className="text-amber-300 font-semibold">Rule of thumb: only trade when confidence ≥ 65%. If it's below that, the market is too flat — lower your barrier offset or wait.</p>
              </div>

              <button className={`${S.btn} text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500`} onClick={buyShield} disabled={!isAuth || shieldBuying}>
                {shieldBuying ? <RefreshCw size={14} className="animate-spin" /> : <Shield size={14} />}
                Place Shield Hedge · ${((shieldRecovery && shieldLastResult === "loss" ? (parseFloat(shieldStake) || 1) * 2 : (parseFloat(shieldStake) || 1)) * 2).toFixed(2)} total
              </button>

              {/* Auto Trade Section */}
              <div className={`${S.card} space-y-3`}>
                <div className="flex items-center gap-1.5 mb-1"><Bot size={12} className="text-emerald-400" /><span className="text-xs font-bold text-white">Auto Trade</span></div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1">Min Confidence</label>
                    <select className="bg-white/[0.04] border border-white/[0.07] rounded-lg px-2 py-1.5 text-[11px] text-white focus:outline-none w-full" value={shieldAutoMinConf} onChange={e => setShieldAutoMinConf(Number(e.target.value))}>
                      {[50,55,60,65,70,75,80].map(v => <option key={v} value={v}>{v}%</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1">Trade Count</label>
                    <select className="bg-white/[0.04] border border-white/[0.07] rounded-lg px-2 py-1.5 text-[11px] text-white focus:outline-none w-full" value={shieldAutoCount} onChange={e => setShieldAutoCount(Number(e.target.value))}>
                      {[1,2,3,5,7,10].map(v => <option key={v} value={v}>{v} trade{v > 1 ? "s" : ""}</option>)}
                    </select>
                  </div>
                </div>
                <p className="text-[9px] text-gray-500">Fires CALL+PUT when confidence ≥ {shieldAutoMinConf}% · waits <span className="text-amber-300 font-bold">{shieldDuration + 3}s</span> per round for contracts to expire before next entry</p>
                {shieldAutoResults.placed > 0 && (
                  <div className="rounded-xl p-2.5 border border-white/[0.06] bg-white/[0.03] text-center">
                    <div className="text-[8px] text-gray-600 mb-0.5">Rounds placed this session</div>
                    <div className="font-mono text-sm font-bold text-white">{shieldAutoResults.placed} / {shieldAutoCount}</div>
                    <div className="text-[8px] text-gray-500 mt-1">Real P&amp;L in Open Contracts panel below ↓</div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button className={`${S.btn} text-white bg-gradient-to-r from-emerald-600 to-teal-700`} onClick={runShieldAuto} disabled={!isAuth || shieldAutoRunning}>
                    {shieldAutoRunning ? <RefreshCw size={13} className="animate-spin" /> : <Bot size={13} />}{shieldAutoRunning ? "Running…" : "Start Auto"}
                  </button>
                  <button className={`${S.btn} text-white`} style={{ background: "#374151" }} onClick={() => { shieldAutoStopRef.current = true; setShieldAutoRunning(false); }} disabled={!shieldAutoRunning}>
                    <StopCircle size={13} />Stop
                  </button>
                </div>
              </div>

              <VolatilityGuide strategyId="shield" />
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ╔══ SCALPX ════════════════════════════════════════════════════════╗ */}
          {activeStrategy === "scalp" && (
            <div className="p-5 space-y-4 max-w-[560px] mx-auto">
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-orange-500/15 flex items-center justify-center"><Gauge size={18} className="text-orange-400" /></div>
                  <div><h2 className="text-lg font-bold text-white tracking-tight">Blitz</h2><p className="text-[10px] text-gray-500">High-frequency digit scalping · auto batch</p></div>
                </div>
                {isAuth && <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-400/8 border border-emerald-400/20 px-3 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />LIVE</span>}
              </div>

              {/* Price Chart */}
              <div className={S.card}>
                <MiniPriceChart prices={deriv.priceHistory[scalpSymbol] || []} color="#f97316" label="Live Price · Scalp" />
              </div>

              {/* Live digit grid */}
              <div className={S.card}>
                <div className="flex items-center justify-between mb-2">
                  <p className={S.label}><MousePointerClick size={9} />Live digit stream · tap to set barrier · last {Math.min(50, scalpTicks.length)} ticks</p>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {[0,1,2,3,4,5,6,7,8,9].map(d => {
                    const last      = scalpTicks.slice(-50);
                    const cnt       = last.filter((x: number) => x === d).length;
                    const pct       = last.length > 0 ? Math.round(cnt / last.length * 100) : 0;
                    const isBarrier = String(d) === scalpBarrier && ["DIGITMATCH","DIGITDIFF","DIGITOVER","DIGITUNDER"].includes(scalpType);
                    const isLast    = scalpLastDigit === d;
                    return (
                      <button key={d}
                        onClick={() => { setScalpBarrier(String(d)); }}
                        className={`rounded-xl p-2.5 border text-center transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 ${
                          isBarrier ? "border-orange-400/60 bg-orange-500/20 shadow-[0_0_16px_#f9731650]"
                          : isLast ? "border-white/30 bg-white/[0.08]"
                          : "border-white/[0.06] bg-white/[0.02] hover:border-orange-500/30"}`}>
                        <div className={`text-lg font-black font-mono ${isBarrier ? "text-orange-200" : isLast ? "text-white" : "text-gray-300"}`}>{d}</div>
                        <div className={`text-[9px] font-bold mt-0.5 ${isBarrier ? "text-orange-400" : isLast ? "text-gray-400" : "text-gray-600"}`}>{pct}%</div>
                        <div className="mt-1 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(pct * 4, 100)}%`, background: isBarrier ? "#f97316" : isLast ? "#d1d5db" : "#4b5563" }} />
                        </div>
                        {isLast && <div className="mt-1 flex justify-center"><span className="w-1.5 h-1.5 rounded-full animate-ping bg-white/60" /></div>}
                      </button>
                    );
                  })}
                </div>
                {scalpLastDigit !== null && (
                  <p className="text-[9px] text-gray-600 mt-2 text-center">Last digit: <span className="text-white font-bold">{scalpLastDigit}</span>{["DIGITMATCH","DIGITDIFF","DIGITOVER","DIGITUNDER"].includes(scalpType) && <> · Selected barrier: <span className="text-orange-400 font-bold">{scalpBarrier}</span></>}</p>
                )}
              </div>

              {/* Confidence bar */}
              <div className={S.card}>
                <div className="flex items-center justify-between mb-2">
                  <span className={S.label}><Activity size={9} />Signal Confidence</span>
                  <span className="font-mono text-sm font-bold" style={{ color: scalpConf >= 60 ? "#10b981" : scalpConf >= 40 ? "#f59e0b" : "#ef4444" }}>{scalpConf}%</span>
                </div>
                <div className="h-2.5 bg-white/[0.06] rounded-full overflow-hidden mb-1">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${scalpConf}%`, background: scalpConf >= 60 ? "linear-gradient(90deg,#10b98160,#10b981)" : scalpConf >= 40 ? "linear-gradient(90deg,#f59e0b60,#f59e0b)" : "linear-gradient(90deg,#ef444460,#ef4444)" }} />
                </div>
                <p className="text-[9px] text-gray-600">{scalpConf >= 60 ? "Good signal — conditions favour your setup" : scalpConf >= 40 ? "Moderate — consider adjusting barrier" : "Weak signal — digit pattern not aligned"}</p>
              </div>

              {/* ── Smart Auto-Bot ─────────────────────────────────────────── */}
              <div className="rounded-2xl border border-orange-500/25 bg-orange-500/[0.05] p-4 space-y-4">
                {/* Header */}
                <div className="flex items-center gap-2">
                  <Bot size={13} className="text-orange-400" />
                  <span className="text-[11px] font-bold text-orange-300 uppercase tracking-widest">Smart Auto-Bot</span>
                  <span className="ml-auto text-[9px] text-gray-600">0.4s between trades · 30s pre-scan</span>
                </div>

                {/* Recommendation cards */}
                <div>
                  <p className="text-[9px] text-gray-500 mb-2 uppercase tracking-widest flex items-center gap-1">
                    <Sparkles size={9} />Best trade now · last 100 ticks
                  </p>
                  {blitzOptions.length < 5 ? (
                    <div className="text-[10px] text-gray-600 text-center py-3 flex items-center justify-center gap-2">
                      <RefreshCw size={10} className="animate-spin" />Collecting ticks…
                    </div>
                  ) : (
                    <div className="grid grid-cols-5 gap-1.5">
                      {blitzOptions.map((opt, i) => {
                        const isSelected = blitzAutoMode === opt.id;
                        const isBest     = i === 0;
                        return (
                          <button key={opt.id}
                            onClick={() => { if (!blitzAutoRunning) setBlitzAutoMode(opt.id); }}
                            disabled={blitzAutoRunning}
                            className={`rounded-xl p-2 border text-center transition-all duration-200 ${
                              isSelected ? "border-orange-400/70 bg-orange-500/25 shadow-[0_0_14px_#f9731640]"
                              : isBest    ? "border-emerald-500/40 bg-emerald-500/[0.07] hover:border-emerald-400/60"
                              : "border-white/[0.06] bg-white/[0.02] hover:border-orange-500/30"}`}>
                            {isBest && !isSelected && <div className="text-[7px] font-black text-emerald-400 mb-0.5">BEST</div>}
                            {isSelected && <div className="text-[7px] font-black text-orange-300 mb-0.5">SELECTED</div>}
                            {!isBest && !isSelected && <div className="text-[7px] text-gray-600 mb-0.5">#{i + 1}</div>}
                            <div className="text-[9px] font-bold text-white leading-tight">{opt.label}</div>
                            <div className="font-mono text-sm font-black mt-0.5" style={{ color: opt.color }}>{opt.winRate}%</div>
                            <div className="text-[8px] text-gray-600 mt-0.5 leading-tight">{opt.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Trade count + stake */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Trades</label>
                    <Input
                      className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl"
                      value={blitzAutoCount}
                      onChange={e => setBlitzAutoCount(Math.max(1, parseInt(e.target.value) || 1))}
                      type="number"
                      min={1}
                      step={1}
                      disabled={blitzAutoRunning}
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Stake ($)</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={blitzAutoStake} onChange={e => setBlitzAutoStake(e.target.value)} type="number" min={0.35} step={0.35} disabled={blitzAutoRunning} />
                  </div>
                </div>

                {/* Phase status */}
                {blitzScanPhase === "scanning" && (
                  <div className="rounded-xl p-3 border border-amber-500/30 bg-amber-500/[0.08] flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[11px] font-bold text-amber-300">
                      <RefreshCw size={11} className="animate-spin" />Scanning… {blitzScanCountdown}s remaining
                    </span>
                    {blitzAutoMode === "DIFFERS" && blitzActiveDig !== null && (
                      <span className="text-[10px] text-gray-400">best digit: <span className="text-amber-300 font-bold font-mono">{blitzActiveDig}</span></span>
                    )}
                  </div>
                )}
                {blitzScanPhase === "trading" && (
                  <div className="rounded-xl p-3 border border-orange-500/30 bg-orange-500/[0.08]">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="flex items-center gap-1.5 text-orange-300 font-bold">
                        <Zap size={11} className="animate-pulse" />Firing at 0.4s intervals
                        {blitzAutoMode === "DIFFERS" && blitzActiveDig !== null && (
                          <span className="text-gray-400 font-normal"> · digit <span className="text-orange-300 font-bold font-mono">{blitzActiveDig}</span></span>
                        )}
                      </span>
                      <span className="text-gray-400 font-mono">{blitzAutoResults.won + blitzAutoResults.lost}/{blitzAutoCount}</span>
                    </div>
                    <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                      <div className="h-full bg-orange-400 rounded-full transition-all duration-300"
                        style={{ width: `${((blitzAutoResults.won + blitzAutoResults.lost) / blitzAutoCount) * 100}%` }} />
                    </div>
                  </div>
                )}

                {/* Live results */}
                {(blitzAutoResults.won + blitzAutoResults.lost) > 0 && (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-emerald-500/8 rounded-xl p-2.5 border border-emerald-500/15">
                      <div className="text-emerald-400 font-bold text-lg">{blitzAutoResults.won}</div>
                      <div className="text-[9px] text-gray-500">Won</div>
                    </div>
                    <div className="bg-red-500/8 rounded-xl p-2.5 border border-red-500/15">
                      <div className="text-red-400 font-bold text-lg">{blitzAutoResults.lost}</div>
                      <div className="text-[9px] text-gray-500">Lost</div>
                    </div>
                    <div className={`rounded-xl p-2.5 border ${blitzAutoResults.pnl >= 0 ? "bg-emerald-500/8 border-emerald-500/15" : "bg-red-500/8 border-red-500/15"}`}>
                      <div className={`font-bold font-mono text-sm ${blitzAutoResults.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(blitzAutoResults.pnl)}</div>
                      <div className="text-[9px] text-gray-500">P&L</div>
                    </div>
                  </div>
                )}

                {/* Start / Stop */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    className={`${S.btn} text-white ${blitzAutoRunning ? "bg-orange-700" : "bg-orange-500 hover:bg-orange-400"}`}
                    onClick={runBlitzAuto}
                    disabled={!isAuth || blitzAutoRunning}>
                    {blitzAutoRunning
                      ? <><RefreshCw size={13} className="animate-spin" />{blitzScanPhase === "scanning" ? `Scanning ${blitzScanCountdown}s…` : `Firing ${blitzAutoMode ?? ""}…`}</>
                      : <><Zap size={13} />Scan &amp; Auto-Pick ({blitzAutoCount} trades)</>}
                  </button>
                  <button
                    className={`${S.btn} bg-white/[0.05] border border-white/[0.08] text-gray-300 hover:bg-white/[0.09]`}
                    onClick={() => { blitzStopRef.current = true; setBlitzAutoRunning(false); setBlitzScanPhase("idle"); }}
                    disabled={!blitzAutoRunning}>
                    <StopCircle size={13} />Stop
                  </button>
                </div>
                <p className="text-[9px] text-gray-600">Scans for 30s to confirm the best option · re-evaluates DIFFERS digit on every trade · auto-stops if the win rate drops below threshold</p>
              </div>

              {/* Config */}
              <div className={`${S.card} space-y-3`}>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Market</label>
                    <select className={S.sel} value={scalpSymbol} onChange={e => setScalpSymbol(e.target.value)}>
                      {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Contract Type</label>
                    <select className={S.sel} value={scalpType} onChange={e => setScalpType(e.target.value)}>
                      <option value="DIGITMATCH">Matches</option>
                      <option value="DIGITDIFF">Differs</option>
                      <option value="DIGITOVER">Over</option>
                      <option value="DIGITUNDER">Under</option>
                      <option value="DIGITEVEN">Even</option>
                      <option value="DIGITODD">Odd</option>
                    </select>
                  </div>
                </div>
                {["DIGITMATCH","DIGITDIFF","DIGITOVER","DIGITUNDER"].includes(scalpType) && (
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Barrier Digit</label>
                    <select className={S.sel} value={scalpBarrier} onChange={e => setScalpBarrier(e.target.value)}>
                      {Array.from({ length: 10 }, (_, i) => <option key={i} value={String(i)}>{i}</option>)}
                    </select>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Stake ($)</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={scalpStake} onChange={e => setScalpStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Trades</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={scalpCount} onChange={e => setScalpCount(Math.min(10, Math.max(1, parseInt(e.target.value) || 1)))} type="number" min={1} max={10} />
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Gap (sec)</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={scalpInterval} onChange={e => setScalpInterval(Math.max(1, parseInt(e.target.value) || 1))} type="number" min={1} max={30} />
                  </div>
                </div>
              </div>

              {/* Session stats */}
              {(scalpResults.won + scalpResults.lost) > 0 && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-emerald-500/8 rounded-xl p-3 border border-emerald-500/15">
                    <div className="text-emerald-400 font-bold text-xl">{scalpResults.won}</div>
                    <div className="text-[9px] text-gray-500">Won</div>
                  </div>
                  <div className="bg-red-500/8 rounded-xl p-3 border border-red-500/15">
                    <div className="text-red-400 font-bold text-xl">{scalpResults.lost}</div>
                    <div className="text-[9px] text-gray-500">Lost</div>
                  </div>
                  <div className={`rounded-xl p-3 border ${scalpResults.pnl >= 0 ? "bg-emerald-500/8 border-emerald-500/15" : "bg-red-500/8 border-red-500/15"}`}>
                    <div className={`font-bold font-mono text-sm ${scalpResults.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(scalpResults.pnl)}</div>
                    <div className="text-[9px] text-gray-500">P&L</div>
                  </div>
                </div>
              )}

              {/* Progress bar */}
              {scalpRunning && (
                <div className="rounded-2xl p-3.5 border border-orange-500/20 bg-orange-500/[0.07]">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-orange-300 font-bold flex items-center gap-1.5"><RefreshCw size={11} className="animate-spin" />Running Scalp…</span>
                    <span className="text-gray-400 font-mono">{scalpResults.won + scalpResults.lost}/{scalpCount}</span>
                  </div>
                  <div className="h-1 bg-white/[0.06] rounded-full overflow-hidden">
                    <div className="h-full bg-orange-400 rounded-full transition-all duration-500"
                      style={{ width: `${((scalpResults.won + scalpResults.lost) / scalpCount) * 100}%` }} />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button className={`${S.btn} bg-orange-500 hover:bg-orange-400 text-white`} onClick={runScalp} disabled={!isAuth || scalpRunning}>
                  {scalpRunning ? <><RefreshCw size={13} className="animate-spin" />Running…</> : <><Gauge size={13} />Run {scalpCount} Scalps</>}
                </button>
                <button className={`${S.btn} bg-white/[0.05] border border-white/[0.08] text-gray-300 hover:bg-white/[0.09]`} onClick={() => { scalpStopRef.current = true; setScalpRunning(false); }} disabled={!scalpRunning}>
                  <StopCircle size={13} />Stop
                </button>
              </div>

              {/* Total stake display */}
              <div className="flex justify-between text-[10px] text-gray-500 px-1">
                <span>Total at risk</span>
                <span className="font-mono text-white font-bold">${((parseFloat(scalpStake) || 1) * scalpCount).toFixed(2)}</span>
              </div>

              <VolatilityGuide strategyId="scalp" />
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ╔══ DIFFERSX ══════════════════════════════════════════════════════╗ */}
          {activeStrategy === "differs" && (
            <div className="p-5 space-y-4 max-w-[560px] mx-auto">
              {/* Header */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-fuchsia-500/15 flex items-center justify-center"><Minus size={18} className="text-fuchsia-400" /></div>
                  <div><h2 className="text-lg font-bold text-white tracking-tight">Diverge</h2><p className="text-[10px] text-gray-500">Digit Differs · confidence-driven auto trader</p></div>
                </div>
                {isAuth && <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-400/8 border border-emerald-400/20 px-3 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />LIVE</span>}
              </div>

              {/* Price chart */}
              <div className={S.card}>
                <MiniPriceChart prices={deriv.priceHistory[differsSymbol] || []} color="#e879f9" label="Live Price · Differs" />
              </div>

              {/* Market + Barrier */}
              <div className={`${S.card} space-y-3`}>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Market</label>
                    <select className={S.sel} value={differsSymbol} onChange={e => setDiffersSymbol(e.target.value)}>
                      {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Barrier Digit (0–9)</label>
                    <select className={S.sel} value={differsBarrier} onChange={e => setDiffersBarrier(e.target.value)}>
                      {[0,1,2,3,4,5,6,7,8,9].map(d => <option key={d} value={String(d)}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Stake per trade ($)</label>
                  <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={differsStake} onChange={e => setDiffersStake(e.target.value)} type="number" min={0.35} step={0.35} />
                </div>
              </div>

              {/* Live digit frequency board — CLICKABLE */}
              <div className={S.card}>
                <div className="flex items-center justify-between mb-2">
                  <p className={S.label}><MousePointerClick size={9} />Tap a digit to select it · last {Math.min(50, differsTicks.length)} ticks</p>
                  {differsLastAutoDigit !== null && (
                    <span className="text-[9px] font-bold text-fuchsia-400 bg-fuchsia-500/10 border border-fuchsia-500/20 px-2 py-px rounded-full">
                      Auto: Digit {differsLastAutoDigit}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {[0,1,2,3,4,5,6,7,8,9].map(d => {
                    const last     = differsTicks.slice(-50);
                    const cnt      = last.filter((x: number) => x === d).length;
                    const pct      = last.length > 0 ? Math.round(cnt / last.length * 100) : 0;
                    const isTarget = String(d) === differsBarrier;
                    const isLast   = differsLastDigit === d;
                    return (
                      <button
                        key={d}
                        onClick={() => setDiffersBarrier(String(d))}
                        className={`rounded-xl p-2.5 border text-center transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 ${
                          isTarget ? "border-fuchsia-400/60 bg-fuchsia-500/20 shadow-[0_0_16px_#e879f960]"
                          : isLast ? "border-violet-400/40 bg-violet-500/15"
                          : "border-white/[0.07] bg-white/[0.02] hover:border-fuchsia-500/30 hover:bg-fuchsia-500/5"
                        }`}
                      >
                        <div className={`text-lg font-black font-mono ${isTarget ? "text-fuchsia-200" : isLast ? "text-violet-300" : "text-gray-300"}`}>{d}</div>
                        <div className={`text-[9px] font-bold mt-0.5 ${isTarget ? "text-fuchsia-400" : isLast ? "text-violet-400" : "text-gray-600"}`}>{pct}%</div>
                        <div className="mt-1.5 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(pct * 4, 100)}%`, background: isTarget ? "#e879f9" : isLast ? "#a78bfa" : "#4b5563" }} />
                        </div>
                        {isLast && <div className="mt-1 flex justify-center"><span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ background: isTarget ? "#e879f9" : "#a78bfa" }} /></div>}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[9px] text-gray-600 mt-2 text-center">
                  Selected: <span className="text-fuchsia-400 font-bold">Digit {differsBarrier}</span> · appears {differsTicks.slice(-50).filter((x: number) => x === parseInt(differsBarrier)).length}/{Math.min(50, differsTicks.length)} ticks · {differsConf}% confidence
                </p>
              </div>

              {/* Confidence Bar */}
              <div className={S.card}>
                <div className="flex items-center justify-between mb-2">
                  <span className={S.label}><Activity size={9} />Signal Confidence</span>
                  <span className="font-mono text-sm font-bold" style={{ color: differsConf >= 75 ? "#e879f9" : differsConf >= 55 ? "#f59e0b" : "#ef4444" }}>{differsConf}%</span>
                </div>
                <div className="relative h-2.5 bg-white/[0.06] rounded-full overflow-hidden mb-1">
                  <div className="absolute inset-y-0 w-px bg-white/25 z-10" style={{ left: `${differsAutoMinConf}%` }} />
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${differsConf}%`, background: differsConf >= 75 ? "linear-gradient(90deg,#e879f960,#e879f9)" : differsConf >= 55 ? "linear-gradient(90deg,#f59e0b60,#f59e0b)" : "linear-gradient(90deg,#ef444460,#ef4444)" }} />
                </div>
                <div className="text-[8px] text-gray-600">{differsConf >= 75 ? `Digit ${differsBarrier} is rare — strong DIFFERS edge` : differsConf >= 55 ? "Moderate signal — proceed with caution" : "Digit appearing often — lower edge"}</div>
              </div>

              {/* ── Trade Buttons ── */}
              {/* Manual Place (full width) */}
              <button className={`${S.btn} text-white`} style={{ background: "linear-gradient(135deg,#a21caf,#7c3aed)", paddingTop: "11px", paddingBottom: "11px" }}
                onClick={async () => {
                  if (!isAuth || riskStopped) return;
                  const r = await deriv.buyContract({ contract_type: "DIGITDIFF", symbol: differsSymbol, duration: 1, duration_unit: "t", amount: parseFloat(differsStake)||1, basis: "stake", currency: deriv.balance?.currency||"USD", barrier: differsBarrier }, parseFloat(differsStake)||1);
                  if (r) showToast(`DIFFERS placed · Digit ${differsBarrier} · #${r.contract_id}`);
                }} disabled={!isAuth}>
                <Minus size={14} />Place DIFFERS · Digit {differsBarrier}
              </button>

              {/* Auto trade row: 3x / 5x / Intelligent */}
              <div className="grid grid-cols-3 gap-2">
                <button className={`${S.btn} text-white`} style={{ background: differsAutoRunning ? "#374151" : "linear-gradient(135deg,#6d28d9,#7c3aed)" }}
                  onClick={() => runDiffers(3, differsBarrier, "selected")} disabled={!isAuth || differsAutoRunning}>
                  <Repeat2 size={12} />3x Auto
                </button>
                <button className={`${S.btn} text-white`} style={{ background: differsAutoRunning ? "#374151" : "linear-gradient(135deg,#be185d,#9d174d)" }}
                  onClick={() => runDiffers(5, differsBarrier, "selected")} disabled={!isAuth || differsAutoRunning}>
                  <Repeat2 size={12} />5x Auto
                </button>
                <button className={`${S.btn} text-white`} style={{ background: differsAutoRunning ? "#374151" : "linear-gradient(135deg,#4f46e5,#2563eb)" }}
                  onClick={() => runDiffers(differsAutoCount, undefined, "intelligent")} disabled={!isAuth || differsAutoRunning}>
                  <Brain size={12} />Smart
                </button>
              </div>
              <p className="text-[9px] text-gray-600 -mt-1 text-center">Smart mode scans last 5 ticks and picks the least-frequent digit automatically</p>

              {/* BURST MODE */}
              <button className={`${S.btn} text-white`}
                style={{ background: differsBurstRunning ? "#374151" : "linear-gradient(135deg,#ec4899,#be185d)" }}
                onClick={() => { if (differsBurstRunning) { differsBurstStopRef.current = true; setDiffersBurstRunning(false); } else runDiffersBurst(); }}
                disabled={!isAuth}>
                {differsBurstRunning
                  ? <><StopCircle size={14} />{differsBurstCooldown > 0 ? `Cooldown ${differsBurstCooldown}s…` : "Stop Burst"}</>
                  : <><Flame size={14} />Burst Mode · AI Auto Trade</>}
              </button>

              {/* Auto settings + results (compact) */}
              <div className={`${S.card} space-y-3`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5"><Bot size={11} className="text-fuchsia-400" /><span className="text-[11px] font-bold text-white">Auto Settings</span></div>
                  {differsAutoRunning && (
                    <button className="text-[9px] text-red-400 font-bold flex items-center gap-1" onClick={() => { differsStopRef.current = true; setDiffersAutoRunning(false); }}>
                      <StopCircle size={10} />Stop
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1">Trade Count</label>
                    <select className={S.sel} value={differsAutoCount} onChange={e => setDiffersAutoCount(Number(e.target.value))}>
                      {[1,2,3,5,7,10,15,20].map(v => <option key={v} value={v}>{v} trade{v > 1 ? "s" : ""}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1">Min Confidence</label>
                    <select className={S.sel} value={differsAutoMinConf} onChange={e => setDiffersAutoMinConf(Number(e.target.value))}>
                      {[50,55,60,65,70,75,80].map(v => <option key={v} value={v}>{v}%</option>)}
                    </select>
                  </div>
                </div>
                {differsAutoRunning && <p className="text-[9px] text-fuchsia-400 animate-pulse">● Running {differsAutoMode} mode…</p>}
                {(differsResults.won + differsResults.lost) > 0 && (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white/[0.03] rounded-xl p-2 border border-emerald-500/15"><div className="text-[8px] text-gray-600 mb-0.5">Won</div><div className="font-mono text-sm font-bold text-emerald-400">{differsResults.won}</div></div>
                    <div className="bg-white/[0.03] rounded-xl p-2 border border-red-500/15"><div className="text-[8px] text-gray-600 mb-0.5">Lost</div><div className="font-mono text-sm font-bold text-red-400">{differsResults.lost}</div></div>
                    <div className={`bg-white/[0.03] rounded-xl p-2 border ${differsResults.pnl >= 0 ? "border-emerald-500/15" : "border-red-500/15"}`}><div className="text-[8px] text-gray-600 mb-0.5">P&L</div><div className={`font-mono text-sm font-bold ${differsResults.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(differsResults.pnl)}</div></div>
                  </div>
                )}
              </div>

              <VolatilityGuide strategyId="differs" />
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
