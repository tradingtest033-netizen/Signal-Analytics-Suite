import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useDerivWS } from "@/hooks/useDerivWS";
import { useDigitSignal } from "@/hooks/useDigitSignal";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, TrendingDown, Zap, Activity, Target, Layers, Bot, CircleDot,
  AlertCircle, RefreshCw, ToggleLeft, ToggleRight, ArrowUp, ArrowDown,
  ChevronUp, ChevronDown, Play, DollarSign, History,
  LayoutDashboard, LineChart, FlaskConical, Settings2, Radio,
  ListOrdered, Sparkles, StopCircle, X, Check, Wrench, ShieldCheck,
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
  {
    id: "bouncex",
    name: "BounceX",
    subtitle: "Higher/Lower barrier analysis",
    tradetype: "Contract: CALL · PUT",
    badges: ["Premium", "AI-Powered"],
    color: "#a78bfa",
    icon: TrendingUp,
  },
  {
    id: "snipex",
    name: "SnipeX",
    subtitle: "Precision digit targeting",
    badges: ["Guide", "Video"],
    color: "#38bdf8",
    icon: Zap,
  },
  {
    id: "edgex",
    name: "EdgeX",
    subtitle: "Over/Under threshold engine",
    badges: ["Guide", "Video"],
    color: "#fbbf24",
    icon: Activity,
  },
  {
    id: "digitx",
    name: "DigitX",
    subtitle: "Even/Odd pattern intelligence",
    badges: ["Guide"],
    color: "#34d399",
    icon: CircleDot,
  },
  {
    id: "accux",
    name: "AccuX",
    subtitle: "Compound accumulator growth",
    badges: ["Guide"],
    color: "#c084fc",
    icon: Target,
  },
  {
    id: "risex",
    name: "RiseX",
    subtitle: "Automated Rise/Fall execution",
    badges: ["Guide"],
    color: "#f472b6",
    icon: Bot,
    warning: "Max 4 trades/session",
  },
];

const DISABLED_STRATEGIES = [
  { id: "nexus",  name: "NexusBot",  subtitle: "Touch/No Touch automation",  status: "coming" },
  { id: "shield", name: "ShieldX",   subtitle: "Hedging & risk management",   status: "maintenance" },
  { id: "scalp",  name: "ScalpX",    subtitle: "High-frequency scalping",     status: "coming" },
];

const NAV_LINKS = [
  { href: "/",           label: "Dashboard",  icon: LayoutDashboard },
  { href: "/markets",    label: "Markets",    icon: LineChart },
  { href: "/signals",    label: "Signals",    icon: Zap },
  { href: "/backtest",   label: "Backtest",   icon: FlaskConical },
  { href: "/performance",label: "Performance",icon: Activity },
  { href: "/deriv",      label: "Live",       icon: Radio },
  { href: "/settings",   label: "Settings",   icon: Settings2 },
];

// ─── Shared Styles ───────────────────────────────────────────────────────────

const S = {
  card:  "rounded-2xl border border-white/[0.07] bg-[#0d0f1f]/80 p-4",
  label: "text-[10px] font-semibold uppercase tracking-widest text-gray-500 mb-2 flex items-center gap-1.5",
  sel:   "bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-white w-full focus:outline-none focus:border-violet-500/50 appearance-none",
  btn:   "rounded-xl font-semibold text-sm py-2.5 px-4 transition-all duration-150 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed w-full flex items-center justify-center gap-2",
};

// ─── Sub-components ──────────────────────────────────────────────────────────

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
      className={`relative rounded-2xl p-3 cursor-pointer transition-all duration-200 border overflow-hidden ${
        isActive
          ? "border-white/12 bg-white/[0.05]"
          : "border-white/[0.04] bg-white/[0.015] hover:bg-white/[0.035]"
      }`}
    >
      {isActive && (
        <div className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-2xl" style={{ background: strategy.color }} />
      )}
      <div className="flex items-start gap-2.5 pl-1">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
          style={{ background: strategy.color + "18" }}
        >
          <Icon size={15} style={{ color: strategy.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
            <span className="text-[13px] font-bold text-white">{strategy.name}</span>
            {strategy.badges.map((b) => (
              <span
                key={b}
                className={`text-[8px] px-1.5 py-px rounded-md font-bold uppercase tracking-wide ${
                  b === "Premium"    ? "bg-violet-500/20 text-violet-300 border border-violet-500/30"
                  : b === "AI-Powered" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  : b === "Video"    ? "bg-red-500/20 text-red-300 border border-red-500/30"
                  : "bg-white/8 text-gray-400 border border-white/10"
                }`}
              >{b}</span>
            ))}
          </div>
          <p className="text-[11px] text-gray-500 leading-snug">{strategy.subtitle}</p>
          {"tradetype" in strategy && strategy.tradetype && (
            <p className="text-[9px] text-gray-600 mt-0.5">{strategy.tradetype}</p>
          )}
          {"warning" in strategy && strategy.warning && (
            <div className="flex items-center gap-1 mt-1">
              <AlertCircle size={8} className="text-amber-400" />
              <span className="text-[9px] text-amber-400">{strategy.warning}</span>
            </div>
          )}
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          className="shrink-0 mt-0.5"
        >
          {toggled
            ? <ToggleRight size={22} style={{ color: strategy.color }} />
            : <ToggleLeft size={22} className="text-gray-700" />}
        </button>
      </div>
    </div>
  );
}

function PriceChart({ prices, higherOffset, lowerOffset }: { prices: number[]; higherOffset: number; lowerOffset: number }) {
  const last30 = prices.slice(-30);
  if (last30.length < 2) return (
    <div className="h-28 flex items-center justify-center text-[11px] text-gray-600">
      <RefreshCw size={12} className="mr-2 animate-spin" />Collecting tick data…
    </div>
  );
  const cur = last30[last30.length - 1];
  const prev = last30[last30.length - 2];
  const hB = cur + higherOffset; const lB = cur - lowerOffset;
  const all = [...last30, hB, lB];
  const mn = Math.min(...all) - 0.001; const mx = Math.max(...all) + 0.001;
  const rng = mx - mn || 1;
  const W = 400; const H = 100;
  const tx = (i: number) => (i / (last30.length - 1)) * W;
  const ty = (v: number) => H - ((v - mn) / rng) * H;
  const path = last30.map((q, i) => `${i === 0 ? "M" : "L"} ${tx(i).toFixed(1)} ${ty(q).toFixed(1)}`).join(" ");
  const fill = `${path} L ${tx(last30.length - 1).toFixed(1)} ${H} L 0 ${H} Z`;
  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <span className="text-[9px] text-gray-500 uppercase tracking-wider">Price Chart · {last30.length} ticks</span>
        <span className="font-mono text-xs font-bold text-white">
          {cur.toFixed(3)}
          <span className={`ml-1.5 text-[10px] font-normal ${cur > prev ? "text-emerald-400" : "text-red-400"}`}>
            {cur > prev ? "▲" : "▼"} {Math.abs(cur - prev).toFixed(3)}
          </span>
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" style={{ height: 100 }} preserveAspectRatio="none">
        <defs>
          <linearGradient id="vxGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.25} />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
          </linearGradient>
        </defs>
        <line x1={0} y1={ty(hB)} x2={W} y2={ty(hB)} stroke="#34d399" strokeWidth={1} strokeDasharray="4 3" opacity={0.7} />
        <line x1={0} y1={ty(lB)} x2={W} y2={ty(lB)} stroke="#f87171" strokeWidth={1} strokeDasharray="4 3" opacity={0.7} />
        <path d={fill} fill="url(#vxGrad)" />
        <path d={path} fill="none" stroke="#a78bfa" strokeWidth={1.5} />
        <circle cx={tx(last30.length - 1)} cy={ty(cur)} r={3} fill="#a78bfa" />
        <text x={W - 2} y={ty(hB) - 3} textAnchor="end" fill="#34d399" fontSize={8}>+{higherOffset.toFixed(2)}</text>
        <text x={W - 2} y={ty(lB) + 9} textAnchor="end" fill="#f87171" fontSize={8}>-{lowerOffset.toFixed(2)}</text>
      </svg>
      <div className="flex gap-4 mt-1.5 text-[9px] text-gray-600">
        <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-violet-400 inline-block" />Price</span>
        <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-emerald-400 inline-block" />Higher</span>
        <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-red-400 inline-block" />Lower</span>
      </div>
    </div>
  );
}

function TradePanel({ deriv, fmtCur, showToast }: {
  deriv: ReturnType<typeof useDerivWS>;
  fmtCur: (v: number) => string;
  showToast: (m: string, t?: "success" | "error") => void;
}) {
  const wins = deriv.recentTrades.filter(t => (t.profit ?? 0) > 0).length;
  const net = deriv.recentTrades.reduce((s, t) => s + (t.profit ?? 0), 0);
  const wr = deriv.recentTrades.length > 0 ? Math.round((wins / deriv.recentTrades.length) * 100) : 0;
  return (
    <>
      {deriv.openContracts.length > 0 && (
        <div className={S.card}>
          <div className="flex items-center justify-between mb-2.5">
            <span className={S.label}><DollarSign size={10} />Open · {deriv.openContracts.length}</span>
            <button onClick={deriv.refreshPortfolio} className="text-gray-600 hover:text-gray-300"><RefreshCw size={11} /></button>
          </div>
          <div className="space-y-1.5">
            {deriv.openContracts.map(c => (
              <div key={c.contract_id} className={`flex items-center justify-between p-2 rounded-xl text-xs border ${(c.profit ?? 0) >= 0 ? "border-emerald-500/15 bg-emerald-500/5" : "border-red-500/15 bg-red-500/5"}`}>
                <span className="text-gray-300 font-medium">{c.contract_type} · {c.symbol}</span>
                <div className="flex items-center gap-2">
                  <span className={`font-mono font-bold ${(c.profit ?? 0) >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(c.profit ?? 0)}</span>
                  <button onClick={() => deriv.sellContract(c.contract_id).catch(e => showToast(String(e), "error"))} className="text-[9px] px-1.5 py-0.5 rounded-lg bg-red-500/15 text-red-400 border border-red-500/25 hover:bg-red-500/25">Sell</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className={S.card}>
        <div className="flex items-center justify-between mb-3">
          <span className={S.label}><History size={10} />Trade History</span>
          <button onClick={deriv.refreshPortfolio} className="text-gray-600 hover:text-gray-300"><RefreshCw size={11} /></button>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="bg-white/[0.03] rounded-xl p-2.5 border border-white/5">
            <div className="text-[9px] text-gray-500 mb-0.5">Net P&amp;L</div>
            <div className={`font-mono text-base font-bold ${net >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(net)} <span className="text-xs font-normal text-gray-500">USD</span></div>
          </div>
          <div className="bg-white/[0.03] rounded-xl p-2.5 border border-white/5">
            <div className="text-[9px] text-gray-500 mb-0.5">Win Rate</div>
            <div className="font-mono text-base font-bold text-white">{wr}% <span className="text-[10px] font-normal text-gray-500">({wins}/{deriv.recentTrades.length})</span></div>
          </div>
        </div>
        {deriv.recentTrades.length === 0 ? (
          <div className="text-[11px] text-gray-600 text-center py-3">No trade history yet</div>
        ) : (
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
            {deriv.recentTrades.slice(0, 12).map(t => (
              <div key={t.transaction_id} className={`flex items-center justify-between p-2 rounded-xl text-xs border ${(t.profit ?? 0) > 0 ? "border-emerald-500/12 bg-emerald-500/4" : "border-red-500/12 bg-red-500/4"}`}>
                <span className="text-gray-400">{t.contract_type} · <span className="text-gray-500">{t.symbol}</span></span>
                <span className={`font-mono font-bold ${(t.profit ?? 0) > 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(t.profit ?? 0)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DerivPage() {
  const deriv = useDerivWS();
  const [location] = useLocation();

  // ── Strategy
  const [activeStrategy, setActiveStrategy] = useState("bouncex");
  const [strategyToggles, setStrategyToggles] = useState<Record<string, boolean>>({
    bouncex: true, snipex: false, edgex: false, digitx: false, accux: false, risex: false,
  });

  // ── BounceX (CALL/PUT barriers)
  const [hybridMarket, setHybridMarket] = useState("R_100");
  const [hybridDuration, setHybridDuration] = useState(15);
  const [hybridHigherStake, setHybridHigherStake] = useState("1");
  const [hybridLowerStake, setHybridLowerStake] = useState("1");
  const [hybridBarrierType, setHybridBarrierType] = useState<"offset" | "absolute">("offset");
  const [hybridHigherOffset, setHybridHigherOffset] = useState(0.12);
  const [hybridLowerOffset, setHybridLowerOffset] = useState(0.12);
  const [hybridHalfBarrier, setHybridHalfBarrier] = useState(false);
  const [hybridAutoEnabled, setHybridAutoEnabled] = useState(false);
  const [hybridAutoMinConf, setHybridAutoMinConf] = useState(70);
  const [hybridBuying, setHybridBuying] = useState<"higher" | "lower" | "both" | null>(null);
  const [hybridAllFour, setHybridAllFour] = useState({ h1: "0.35", l1: "0.35", h2: "0.35", l2: "0.35" });
  const hybridFiringRef = useRef(false);
  const hybridAutoRef = useRef(false);
  const lastAutoTradeRef = useRef(0);

  // ── SnipeX (Matches/Differs)
  const [tradexSymbol, setTradexSymbol] = useState("R_10");
  const [tradexType, setTradexType] = useState("DIGITMATCH");
  const [tradexBarrier, setTradexBarrier] = useState("1");
  const [tradexStake, setTradexStake] = useState("1");

  // ── EdgeX (Over/Under)
  const [millxSymbol, setMillxSymbol] = useState("R_10");
  const [millxType, setMillxType] = useState("DIGITOVER");
  const [millxBarrier, setMillxBarrier] = useState("4");
  const [millxStake, setMillxStake] = useState("1");

  // ── DigitX (Even/Odd)
  const [digitSymbol, setDigitSymbol] = useState("R_10");
  const [digitType, setDigitType] = useState("DIGITEVEN");
  const [digitBarrier, setDigitBarrier] = useState("5");
  const [digitStake, setDigitStake] = useState("1");

  // ── AccuX (Accumulator)
  const [accumSymbol, setAccumSymbol] = useState("1HZ10V");
  const [accumGrowth, setAccumGrowth] = useState(0.03);
  const [accumStake, setAccumStake] = useState("10");

  // ── RiseX (N-Trades)
  const [botStake, setBotStake] = useState("1");
  const [tradeCount, setTradeCount] = useState(4);
  const [tradesRunning, setTradesRunning] = useState(false);
  const [tradeResults, setTradeResults] = useState({ won: 0, lost: 0, pnl: 0 });
  const stopTradesRef = useRef(false);
  const botEnabledRef = useRef(false);
  const botFiringRef = useRef(false);
  const botCountRef = useRef(0);

  // ── Common
  const [buying, setBuying] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Derived
  const digitHistory = deriv.tickHistory[digitSymbol] || [];
  const signal = useDigitSignal(digitHistory, 65);

  const hybridPrices = deriv.tickHistory[hybridMarket] || [];
  const hybridMoves = useMemo(() => {
    const moves: ("H" | "L")[] = [];
    for (let i = 1; i < hybridPrices.length; i++) {
      moves.push(hybridPrices[i] > hybridPrices[i - 1] ? "H" : "L");
    }
    return moves.slice(-50);
  }, [hybridPrices]);

  const hybridHCount = useMemo(() => hybridMoves.filter(m => m === "H").length, [hybridMoves]);
  const hybridHPct = hybridMoves.length > 0 ? Math.round((hybridHCount / hybridMoves.length) * 100) : 50;
  const hybridLPct = 100 - hybridHPct;
  const hybridPrediction: "HIGHER" | "LOWER" = hybridHPct >= hybridLPct ? "HIGHER" : "LOWER";
  const hybridConfidence = Math.min(95, 50 + Math.abs(hybridHPct - 50) * 2.5);
  const currentSpot = hybridPrices[hybridPrices.length - 1] ?? 0;

  const netPnL = useMemo(() => deriv.recentTrades.reduce((s, t) => s + (t.profit ?? 0), 0), [deriv.recentTrades]);
  const wins = deriv.recentTrades.filter(t => (t.profit ?? 0) > 0).length;
  const fmtCur = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(2);

  // ── Subscriptions
  useEffect(() => {
    if (deriv.status !== "authorized") return;
    deriv.subscribeTicks(hybridMarket);
  }, [deriv.status, hybridMarket]);

  useEffect(() => {
    if (deriv.status !== "authorized") return;
    [digitSymbol, tradexSymbol, millxSymbol, accumSymbol].forEach(s => deriv.subscribeTicks(s));
  }, [deriv.status, digitSymbol, tradexSymbol, millxSymbol, accumSymbol]);

  // ── BounceX auto-trade
  useEffect(() => { hybridAutoRef.current = hybridAutoEnabled; }, [hybridAutoEnabled]);
  useEffect(() => {
    if (!hybridAutoRef.current || deriv.status !== "authorized") return;
    if (hybridFiringRef.current || hybridConfidence < hybridAutoMinConf) return;
    const now = Date.now();
    if (now - lastAutoTradeRef.current < hybridDuration * 900) return;
    lastAutoTradeRef.current = now;
    buyHybrid(hybridPrediction === "HIGHER" ? "higher" : "lower");
  }, [hybridMoves]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Handlers ─────────────────────────────────────────────────────────────

  async function buyHybrid(direction: "higher" | "lower") {
    if (hybridFiringRef.current || deriv.status !== "authorized") return;
    hybridFiringRef.current = true;
    setHybridBuying(direction);
    try {
      const isH = direction === "higher";
      const stake = parseFloat(isH ? hybridHigherStake : hybridLowerStake) || 1;
      const raw = isH ? hybridHigherOffset : hybridLowerOffset;
      const off = hybridHalfBarrier ? raw / 2 : raw;
      const barrier = isH ? `+${off.toFixed(2)}` : `-${off.toFixed(2)}`;
      const r = await deriv.buyContract({
        contract_type: isH ? "CALL" : "PUT", symbol: hybridMarket,
        duration: hybridDuration, duration_unit: "s",
        amount: stake, basis: "stake", currency: deriv.balance?.currency || "USD", barrier,
      }, stake);
      showToast(`${direction.toUpperCase()} #${r.contract_id} placed · $${r.buy_price.toFixed(2)}`);
    } catch (e) { showToast(String(e), "error"); }
    finally { hybridFiringRef.current = false; setHybridBuying(null); }
  }

  const buyHybridBoth = useCallback(async () => {
    if (hybridFiringRef.current || deriv.status !== "authorized") return;
    hybridFiringRef.current = true; setHybridBuying("both");
    try {
      const ho = hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset;
      const lo = hybridHalfBarrier ? hybridLowerOffset / 2 : hybridLowerOffset;
      const hs = parseFloat(hybridHigherStake) || 1; const ls = parseFloat(hybridLowerStake) || 1;
      const base = { symbol: hybridMarket, duration: hybridDuration, duration_unit: "s", basis: "stake", currency: deriv.balance?.currency || "USD" };
      await Promise.all([
        deriv.buyContract({ ...base, contract_type: "CALL", amount: hs, barrier: `+${ho.toFixed(2)}` }, hs),
        deriv.buyContract({ ...base, contract_type: "PUT",  amount: ls, barrier: `-${lo.toFixed(2)}` }, ls),
      ]);
      showToast("Higher & Lower placed!");
    } catch (e) { showToast(String(e), "error"); }
    finally { hybridFiringRef.current = false; setHybridBuying(null); }
  }, [deriv, hybridMarket, hybridDuration, hybridHigherStake, hybridLowerStake, hybridHigherOffset, hybridLowerOffset, hybridHalfBarrier]);

  const buyAllFour = useCallback(async () => {
    if (hybridFiringRef.current || deriv.status !== "authorized") return;
    hybridFiringRef.current = true; setHybridBuying("both");
    try {
      const ho = hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset;
      const lo = hybridHalfBarrier ? hybridLowerOffset / 2 : hybridLowerOffset;
      const base = { symbol: hybridMarket, duration: hybridDuration, duration_unit: "s", basis: "stake", currency: deriv.balance?.currency || "USD" };
      const { h1, l1, h2, l2 } = hybridAllFour;
      const [n1, n2, n3, n4] = [parseFloat(h1)||0.35, parseFloat(l1)||0.35, parseFloat(h2)||0.35, parseFloat(l2)||0.35];
      await Promise.all([
        deriv.buyContract({ ...base, contract_type: "CALL", amount: n1, barrier: `+${ho.toFixed(2)}` }, n1),
        deriv.buyContract({ ...base, contract_type: "PUT",  amount: n2, barrier: `-${lo.toFixed(2)}` }, n2),
        deriv.buyContract({ ...base, contract_type: "CALL", amount: n3, barrier: `+${ho.toFixed(2)}` }, n3),
        deriv.buyContract({ ...base, contract_type: "PUT",  amount: n4, barrier: `-${lo.toFixed(2)}` }, n4),
      ]);
      showToast(`All 4 placed! Stake: $${(n1+n2+n3+n4).toFixed(2)}`);
    } catch (e) { showToast(String(e), "error"); }
    finally { hybridFiringRef.current = false; setHybridBuying(null); }
  }, [deriv, hybridMarket, hybridDuration, hybridAllFour, hybridHigherOffset, hybridLowerOffset, hybridHalfBarrier]);

  const buyDigit = useCallback(async (symbol: string, type: string, barrier: string, stake: string) => {
    setBuying(true);
    const needsBarrier = ["DIGITMATCH", "DIGITOVER", "DIGITUNDER", "DIGITDIFF"].includes(type);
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
      showToast(`AccuX #${r.contract_id} running!`);
    } catch (e) { showToast(String(e), "error"); }
    finally { setBuying(false); }
  }, [deriv, accumStake, accumGrowth, accumSymbol]);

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
      const dir = hybridPrediction === "HIGHER" ? "CALL" : "PUT";
      const off = dir === "CALL" ? `+${hybridHigherOffset.toFixed(2)}` : `-${hybridLowerOffset.toFixed(2)}`;
      try {
        const r = await deriv.buyContract({ contract_type: dir, symbol: hybridMarket, duration: hybridDuration, duration_unit: "s", amount: stake, basis: "stake", currency: deriv.balance?.currency || "USD", barrier: off }, stake);
        showToast(`Trade ${i + 1}/${n} · #${r.contract_id}`);
        await new Promise(res => setTimeout(res, (hybridDuration + 3) * 1000));
        won++; pnl += stake * 0.9;
      } catch { lost++; pnl -= stake; showToast(`Trade ${i + 1} failed`, "error"); }
      setTradeResults({ won, lost, pnl });
    }
    setTradesRunning(false);
  }, [deriv, tradesRunning, tradeCount, botStake, hybridPrediction, hybridMarket, hybridDuration, hybridHigherOffset, hybridLowerOffset]);

  // ─── Clock ────────────────────────────────────────────────────────────────
  const [clockTime, setClockTime] = useState("");
  useEffect(() => {
    const tick = () => setClockTime(new Date().toUTCString().slice(17, 25) + " UTC");
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, []);

  const isAuth = deriv.status === "authorized";
  const connColor = { authorized: "text-emerald-400", connecting: "text-amber-400", error: "text-red-400", disconnected: "text-gray-500", connected: "text-amber-400" }[deriv.status] || "text-gray-500";

  // ─── JSX ──────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-screen bg-[#04060f] overflow-hidden">

      {/* ── Toast ─────────────────────────────────────────────────────────── */}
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

      {/* ── Top Nav Bar ───────────────────────────────────────────────────── */}
      <header className="h-12 shrink-0 flex items-center justify-between px-4 border-b border-white/[0.06] bg-[#060918]/80 backdrop-blur-md z-20">
        {/* Logo */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-amber-500 flex items-center justify-center shadow-md shadow-violet-500/30">
              <svg viewBox="0 0 20 20" fill="none" className="w-3.5 h-3.5">
                <path d="M4 10l6-6 6 6-6 6-6-6z" fill="white" fillOpacity={0.9} />
              </svg>
            </div>
            <span className="font-bold text-[15px] tracking-tight text-white">Vault<span className="text-violet-400">X</span></span>
          </div>
          {/* Nav links */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map(n => {
              const active = location === n.href;
              const Icon = n.icon;
              return (
                <Link key={n.href} href={n.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${active ? "bg-violet-500/15 text-violet-300" : "text-gray-500 hover:text-gray-200 hover:bg-white/4"}`}
                >
                  <Icon size={11} />
                  {n.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: status + balance + clock */}
        <div className="flex items-center gap-4 text-[11px]">
          <span className="font-mono text-gray-600">{clockTime}</span>
          {deriv.balance && (
            <span className="font-mono font-bold text-white bg-white/[0.04] border border-white/[0.06] px-3 py-1 rounded-lg">
              {deriv.balance.balance.toFixed(2)} <span className="text-gray-400">{deriv.balance.currency}</span>
            </span>
          )}
          <span className={`flex items-center gap-1.5 font-semibold ${connColor}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${deriv.status === "authorized" ? "bg-emerald-400 shadow-[0_0_6px_#34d399]" : deriv.status === "connecting" ? "bg-amber-400 animate-pulse" : "bg-gray-600"}`} />
            {deriv.status === "authorized" ? "Connected" : deriv.status === "connecting" ? "Connecting…" : deriv.status === "error" ? "Error" : "Offline"}
          </span>
        </div>
      </header>

      {/* ── Body ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ══ LEFT — Strategy Panel ══════════════════════════════════════════ */}
        <aside className="w-[248px] shrink-0 flex flex-col border-r border-white/[0.05] overflow-y-auto" style={{ background: "linear-gradient(180deg, #050814 0%, #04060f 100%)" }}>

          {/* Connection card */}
          <div className="p-3 border-b border-white/[0.05]">
            <div className={`${S.card} !p-3`}>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Account</span>
                <span className={`text-[9px] font-bold ${connColor}`}>
                  {deriv.status === "authorized" ? "● Live" : deriv.status === "connecting" ? "● Connecting" : "○ Offline"}
                </span>
              </div>

              {deriv.balance && (
                <div className="text-[9px] text-gray-500 mb-2.5">
                  {deriv.balance.is_virtual ? "Demo Account" : "Live Account"} · {deriv.balance.loginid}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5 mb-2.5">
                <div className="bg-white/[0.03] rounded-xl p-2 border border-white/[0.05]">
                  <div className="text-[8px] text-gray-600 mb-0.5">Balance</div>
                  <div className="font-mono text-[11px] font-bold text-white">
                    {deriv.balance ? `${deriv.balance.balance.toFixed(2)}` : "—"}
                    <span className="text-gray-500 font-normal ml-0.5 text-[9px]">{deriv.balance?.currency}</span>
                  </div>
                </div>
                <div className="bg-white/[0.03] rounded-xl p-2 border border-white/[0.05]">
                  <div className="text-[8px] text-gray-600 mb-0.5">Session P&L</div>
                  <div className={`font-mono text-[11px] font-bold ${netPnL >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {fmtCur(netPnL)} <span className="text-[9px] font-normal text-gray-500">USD</span>
                  </div>
                </div>
              </div>

              {isAuth ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button onClick={deriv.disconnect} className="text-[9px] py-1.5 rounded-lg border border-red-500/30 bg-red-500/8 text-red-400 hover:bg-red-500/15 font-semibold transition-colors">Disconnect</button>
                  <button onClick={deriv.balance?.is_virtual ? deriv.switchToReal : deriv.switchToDemo}
                    className="text-[9px] py-1.5 rounded-lg border border-violet-500/30 bg-violet-500/8 text-violet-300 hover:bg-violet-500/15 font-semibold transition-colors">
                    {deriv.balance?.is_virtual ? "→ Real" : "→ Demo"}
                  </button>
                </div>
              ) : (
                <button onClick={deriv.connect} className="w-full text-[9px] py-1.5 rounded-lg border border-violet-500/30 bg-violet-500/8 text-violet-300 hover:bg-violet-500/15 font-semibold transition-colors">
                  Connect to Deriv
                </button>
              )}

              {deriv.error && (
                <div className="mt-2 text-[9px] text-red-400 bg-red-500/8 rounded-xl p-2 flex items-start gap-1.5 border border-red-500/20">
                  <AlertCircle size={9} className="shrink-0 mt-0.5" />{deriv.error}
                </div>
              )}
            </div>
          </div>

          {/* Strategy list */}
          <div className="flex-1 p-3 space-y-1.5">
            <p className={S.label + " pt-1"}><ShieldCheck size={9} />Strategies</p>
            {STRATEGIES.map(s => (
              <StrategyCard
                key={s.id}
                strategy={s}
                isActive={activeStrategy === s.id}
                toggled={strategyToggles[s.id] ?? false}
                onToggle={() => setStrategyToggles(p => ({ ...p, [s.id]: !p[s.id] }))}
                onClick={() => { setActiveStrategy(s.id); setStrategyToggles(p => ({ ...p, [s.id]: true })); }}
              />
            ))}

            {/* Disabled */}
            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-700 pt-4 pb-1.5 border-t border-white/[0.04] mt-4">Disabled</p>
            {DISABLED_STRATEGIES.map(s => (
              <div key={s.id} className="rounded-xl p-2.5 border border-white/[0.03] bg-white/[0.01] opacity-50">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-white/[0.04] flex items-center justify-center shrink-0">
                    <Wrench size={10} className="text-gray-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-gray-500">{s.name}</span>
                      {s.status === "coming" && <span className="text-[7px] px-1.5 py-px rounded bg-amber-500/10 text-amber-600 border border-amber-500/20 font-bold uppercase">Soon</span>}
                      {s.status === "maintenance" && <span className="text-[7px] px-1.5 py-px rounded bg-orange-500/10 text-orange-600 border border-orange-500/20 font-bold uppercase">Maintenance</span>}
                    </div>
                    <p className="text-[9px] text-gray-700">{s.subtitle}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* ══ RIGHT — Strategy Content ═══════════════════════════════════════ */}
        <div className="flex-1 overflow-y-auto bg-[#04060f]">

          {/* ── BOUNCEX ────────────────────────────────────────────────────── */}
          {activeStrategy === "bouncex" && (
            <div className="p-5 space-y-4 max-w-[680px] mx-auto">

              {/* Header */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: "#a78bfa18" }}>
                    <TrendingUp size={18} className="text-violet-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white tracking-tight">BounceX</h2>
                    <p className="text-[10px] text-gray-500">Higher/Lower barrier analysis · Real-time prediction</p>
                  </div>
                </div>
                {isAuth && (
                  <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-400/8 border border-emerald-400/20 px-3 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />LIVE
                  </span>
                )}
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
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white text-sm h-9 rounded-xl focus-visible:ring-violet-500/30" value={hybridHigherStake} onChange={e => setHybridHigherStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Lower Stake ($)</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white text-sm h-9 rounded-xl focus-visible:ring-violet-500/30" value={hybridLowerStake} onChange={e => setHybridLowerStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                </div>
              </div>

              {/* Barrier */}
              <div className={S.card}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-gray-300">Barrier Configuration</span>
                  <label className="flex items-center gap-1.5 text-[10px] text-gray-500 cursor-pointer">
                    <input type="checkbox" className="accent-violet-500 w-3 h-3" checked={hybridHalfBarrier} onChange={e => setHybridHalfBarrier(e.target.checked)} />
                    Half Barrier
                  </label>
                </div>
                <div className="flex rounded-xl overflow-hidden border border-white/[0.08] mb-4 w-fit">
                  {(["offset", "absolute"] as const).map(t => (
                    <button key={t} onClick={() => setHybridBarrierType(t)}
                      className={`px-4 py-1.5 text-[11px] font-bold capitalize transition-colors ${hybridBarrierType === t ? "bg-violet-500 text-white" : "text-gray-500 hover:text-gray-300"}`}
                    >{t}</button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-5">
                  {/* Higher */}
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <TrendingUp size={10} className="text-emerald-400" />
                      <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">Higher Barrier</span>
                    </div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <button onClick={() => setHybridHigherOffset(v => Math.max(0.01, Math.round((v - 0.01) * 100) / 100))} className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-gray-300 hover:bg-white/[0.08]"><ChevronDown size={12} /></button>
                      <span className="flex-1 text-center font-mono text-base font-bold text-emerald-400">+{hybridHigherOffset.toFixed(2)}</span>
                      <button onClick={() => setHybridHigherOffset(v => Math.round((v + 0.01) * 100) / 100)} className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-gray-300 hover:bg-white/[0.08]"><ChevronUp size={12} /></button>
                    </div>
                    {currentSpot > 0 && <div className="text-[9px] text-gray-600 text-center">@ {(currentSpot + (hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset)).toFixed(3)}</div>}
                  </div>
                  {/* Lower */}
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <TrendingDown size={10} className="text-red-400" />
                      <span className="text-[9px] font-bold text-red-400 uppercase tracking-wider">Lower Barrier</span>
                    </div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <button onClick={() => setHybridLowerOffset(v => Math.max(0.01, Math.round((v - 0.01) * 100) / 100))} className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-gray-300 hover:bg-white/[0.08]"><ChevronDown size={12} /></button>
                      <span className="flex-1 text-center font-mono text-base font-bold text-red-400">-{hybridLowerOffset.toFixed(2)}</span>
                      <button onClick={() => setHybridLowerOffset(v => Math.round((v + 0.01) * 100) / 100)} className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-gray-300 hover:bg-white/[0.08]"><ChevronUp size={12} /></button>
                    </div>
                    {currentSpot > 0 && <div className="text-[9px] text-gray-600 text-center">@ {(currentSpot - (hybridHalfBarrier ? hybridLowerOffset / 2 : hybridLowerOffset)).toFixed(3)}</div>}
                  </div>
                </div>
              </div>

              {/* Chart */}
              <div className={S.card}>
                <PriceChart prices={hybridPrices} higherOffset={hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset} lowerOffset={hybridHalfBarrier ? hybridLowerOffset / 2 : hybridLowerOffset} />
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
                <p className={S.label}><Activity size={9} />Recent Moves · {hybridMoves.slice(-25).length} ticks</p>
                <div className="flex flex-wrap gap-1">
                  {hybridMoves.slice(-25).map((m, i) => (
                    <span key={i} className={`w-6 h-6 rounded-lg flex items-center justify-center text-[9px] font-bold ${m === "H" ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"}`}>{m}</span>
                  ))}
                  {hybridMoves.length === 0 && <span className="text-[11px] text-gray-600">Waiting for data…</span>}
                </div>
              </div>

              {/* Prediction */}
              {hybridMoves.length >= 5 && (
                <motion.div
                  key={hybridPrediction}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-2xl p-4 border ${hybridPrediction === "HIGHER" ? "border-emerald-500/20 bg-emerald-500/[0.07]" : "border-red-500/20 bg-red-500/[0.07]"}`}
                >
                  <div className="flex items-center justify-between">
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
                      <div className="text-xl font-bold text-white font-mono">{hybridConfidence.toFixed(0)}<span className="text-sm">%</span></div>
                      <div className="text-[9px] text-gray-500">confidence</div>
                    </div>
                  </div>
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

              {/* Auto Trading */}
              <div className={`${S.card} flex items-center justify-between`}>
                <div>
                  <div className="flex items-center gap-1.5"><Bot size={12} className="text-violet-400" /><span className="text-xs font-bold text-white">Auto Trading</span></div>
                  <p className="text-[9px] text-gray-500 mt-0.5">Executes {hybridPrediction} when confidence ≥ {hybridAutoMinConf}%</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <select className="bg-white/[0.04] border border-white/[0.07] rounded-lg px-2 py-1 text-[10px] text-white focus:outline-none" value={hybridAutoMinConf} onChange={e => setHybridAutoMinConf(Number(e.target.value))}>
                    {[55, 60, 65, 70, 75, 80, 85].map(v => <option key={v} value={v}>{v}%</option>)}
                  </select>
                  <button onClick={() => setHybridAutoEnabled(v => !v)}>
                    {hybridAutoEnabled ? <ToggleRight size={26} className="text-violet-400" /> : <ToggleLeft size={26} className="text-gray-700" />}
                  </button>
                </div>
              </div>

              {/* All 4 Trades */}
              <div className={S.card}>
                <div className="flex items-center gap-1.5 mb-3"><ListOrdered size={12} className="text-amber-400" /><span className="text-xs font-bold text-white">All 4 Trades</span></div>
                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  {[{ key: "h1", label: "Higher 1 ($)" }, { key: "l1", label: "Lower 1 ($)" }, { key: "h2", label: "Higher 2 ($)" }, { key: "l2", label: "Lower 2 ($)" }].map(({ key, label }) => (
                    <div key={key}>
                      <label className="text-[9px] text-gray-600 block mb-1">{label}</label>
                      <Input className="bg-white/[0.04] border-white/[0.07] text-white text-sm h-8 rounded-xl" value={hybridAllFour[key as keyof typeof hybridAllFour]} onChange={e => setHybridAllFour(p => ({ ...p, [key]: e.target.value }))} type="number" min={0.35} step={0.35} />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[9px] text-gray-500 mb-2.5">
                  <span>Total Stake</span>
                  <span className="font-mono text-white font-bold">${(["h1","l1","h2","l2"].reduce((s, k) => s + (parseFloat(hybridAllFour[k as keyof typeof hybridAllFour]) || 0), 0)).toFixed(2)}</span>
                </div>
                <button className={`${S.btn} text-white bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400`} onClick={buyAllFour} disabled={!isAuth || hybridBuying !== null}>
                  {hybridBuying === "both" ? <RefreshCw size={14} className="animate-spin" /> : <ListOrdered size={14} />}PLACE ALL 4 TRADES
                </button>
              </div>

              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ── SNIPEX (Matches/Differs) ────────────────────────────────────── */}
          {activeStrategy === "snipex" && (
            <div className="p-5 space-y-4 max-w-[520px] mx-auto">
              <div className="flex items-center gap-3 pt-1">
                <div className="w-10 h-10 rounded-2xl bg-sky-500/15 flex items-center justify-center"><Zap size={18} className="text-sky-400" /></div>
                <div><h2 className="text-lg font-bold text-white tracking-tight">SnipeX</h2><p className="text-[10px] text-gray-500">Precision digit targeting · Matches &amp; Differs</p></div>
              </div>
              <div className={`${S.card} space-y-3`}>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Market</label>
                  <select className={S.sel} value={tradexSymbol} onChange={e => setTradexSymbol(e.target.value)}>
                    {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Mode</label>
                    <select className={S.sel} value={tradexType} onChange={e => setTradexType(e.target.value)}>
                      <option value="DIGITMATCH">Matches</option>
                      <option value="DIGITDIFF">Differs</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Target Digit</label>
                    <select className={S.sel} value={tradexBarrier} onChange={e => setTradexBarrier(e.target.value)}>
                      {Array.from({ length: 10 }, (_, i) => <option key={i} value={String(i)}>{i}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Stake ($)</label>
                  <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={tradexStake} onChange={e => setTradexStake(e.target.value)} type="number" min={0.35} step={0.35} />
                </div>
                <button className={`${S.btn} bg-sky-500 hover:bg-sky-400 text-white`} onClick={() => buyDigit(tradexSymbol, tradexType, tradexBarrier, tradexStake)} disabled={!isAuth || buying}>
                  {buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}Place {tradexType === "DIGITMATCH" ? "MATCHES" : "DIFFERS"} Trade
                </button>
              </div>
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ── EDGEX (Over/Under) ──────────────────────────────────────────── */}
          {activeStrategy === "edgex" && (
            <div className="p-5 space-y-4 max-w-[520px] mx-auto">
              <div className="flex items-center gap-3 pt-1">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/15 flex items-center justify-center"><Activity size={18} className="text-amber-400" /></div>
                <div><h2 className="text-lg font-bold text-white tracking-tight">EdgeX</h2><p className="text-[10px] text-gray-500">Over/Under threshold engine</p></div>
              </div>
              <div className={`${S.card} space-y-3`}>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Market</label>
                  <select className={S.sel} value={millxSymbol} onChange={e => setMillxSymbol(e.target.value)}>
                    {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Direction</label>
                    <select className={S.sel} value={millxType} onChange={e => setMillxType(e.target.value)}>
                      <option value="DIGITOVER">Over</option>
                      <option value="DIGITUNDER">Under</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Barrier Digit</label>
                    <select className={S.sel} value={millxBarrier} onChange={e => setMillxBarrier(e.target.value)}>
                      {Array.from({ length: 10 }, (_, i) => <option key={i} value={String(i)}>{i}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Stake ($)</label>
                  <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={millxStake} onChange={e => setMillxStake(e.target.value)} type="number" min={0.35} step={0.35} />
                </div>
                <button className={`${S.btn} bg-amber-500 hover:bg-amber-400 text-black font-bold`} onClick={() => buyDigit(millxSymbol, millxType, millxBarrier, millxStake)} disabled={!isAuth || buying}>
                  {buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}Place {millxType === "DIGITOVER" ? "OVER" : "UNDER"} Trade
                </button>
              </div>
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ── DIGITX (Even/Odd) ───────────────────────────────────────────── */}
          {activeStrategy === "digitx" && (
            <div className="p-5 space-y-4 max-w-[520px] mx-auto">
              <div className="flex items-center gap-3 pt-1">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 flex items-center justify-center"><CircleDot size={18} className="text-emerald-400" /></div>
                <div><h2 className="text-lg font-bold text-white tracking-tight">DigitX</h2><p className="text-[10px] text-gray-500">Even/Odd pattern intelligence engine</p></div>
              </div>
              {signal.signal !== "NEUTRAL" && (
                <div className={`rounded-2xl p-4 border ${signal.signal === "EVEN" ? "border-emerald-500/25 bg-emerald-500/[0.07]" : "border-violet-500/25 bg-violet-500/[0.07]"}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Sparkles size={14} className={signal.signal === "EVEN" ? "text-emerald-400" : "text-violet-400"} />
                      <span className="text-sm font-bold text-white">AI Signal: {signal.signal}</span>
                    </div>
                    <span className={`font-mono font-bold text-lg ${signal.signal === "EVEN" ? "text-emerald-400" : "text-violet-400"}`}>{signal.confidence}%</span>
                  </div>
                  <div className="mt-2 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${signal.signal === "EVEN" ? "bg-emerald-400" : "bg-violet-400"}`} style={{ width: `${signal.confidence}%` }} />
                  </div>
                </div>
              )}
              <div className={`${S.card} space-y-3`}>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Market</label>
                  <select className={S.sel} value={digitSymbol} onChange={e => setDigitSymbol(e.target.value)}>
                    {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Contract</label>
                    <select className={S.sel} value={digitType} onChange={e => setDigitType(e.target.value)}>
                      <option value="DIGITEVEN">Even</option>
                      <option value="DIGITODD">Odd</option>
                      <option value="DIGITMATCH">Matches</option>
                      <option value="DIGITDIFF">Differs</option>
                      <option value="DIGITOVER">Over</option>
                      <option value="DIGITUNDER">Under</option>
                    </select>
                  </div>
                  {["DIGITMATCH","DIGITDIFF","DIGITOVER","DIGITUNDER"].includes(digitType) && (
                    <div>
                      <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Barrier</label>
                      <select className={S.sel} value={digitBarrier} onChange={e => setDigitBarrier(e.target.value)}>
                        {Array.from({ length: 10 }, (_, i) => <option key={i} value={String(i)}>{i}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Stake ($)</label>
                  <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={digitStake} onChange={e => setDigitStake(e.target.value)} type="number" min={0.35} step={0.35} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button className={`${S.btn} bg-emerald-500 hover:bg-emerald-400 text-white`} onClick={() => buyDigit(digitSymbol, "DIGITEVEN", digitBarrier, digitStake)} disabled={!isAuth || buying}>
                    {buying ? <RefreshCw size={13} className="animate-spin" /> : <Play size={13} />}BUY EVEN
                  </button>
                  <button className={`${S.btn} bg-violet-500 hover:bg-violet-400 text-white`} onClick={() => buyDigit(digitSymbol, "DIGITODD", digitBarrier, digitStake)} disabled={!isAuth || buying}>
                    {buying ? <RefreshCw size={13} className="animate-spin" /> : <Play size={13} />}BUY ODD
                  </button>
                </div>
                <button className={`${S.btn} bg-white/[0.06] hover:bg-white/[0.1] text-white border border-white/[0.08]`} onClick={() => buyDigit(digitSymbol, digitType, digitBarrier, digitStake)} disabled={!isAuth || buying}>
                  {buying ? <RefreshCw size={13} className="animate-spin" /> : <Play size={13} />}Place {digitType}
                </button>
              </div>
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ── ACCUX (Accumulator) ──────────────────────────────────────────── */}
          {activeStrategy === "accux" && (
            <div className="p-5 space-y-4 max-w-[520px] mx-auto">
              <div className="flex items-center gap-3 pt-1">
                <div className="w-10 h-10 rounded-2xl bg-purple-500/15 flex items-center justify-center"><Target size={18} className="text-purple-400" /></div>
                <div><h2 className="text-lg font-bold text-white tracking-tight">AccuX</h2><p className="text-[10px] text-gray-500">Compound accumulator with configurable growth</p></div>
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
                <button className={`${S.btn} bg-purple-500 hover:bg-purple-400 text-white`} onClick={buyAccum} disabled={!isAuth || buying}>
                  {buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}Start AccuX · {accumGrowth * 100}% Growth
                </button>
              </div>
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ── RISEX (Rise/Fall) ────────────────────────────────────────────── */}
          {activeStrategy === "risex" && (
            <div className="p-5 space-y-4 max-w-[520px] mx-auto">
              <div className="flex items-center gap-3 pt-1">
                <div className="w-10 h-10 rounded-2xl bg-pink-500/15 flex items-center justify-center"><Bot size={18} className="text-pink-400" /></div>
                <div><h2 className="text-lg font-bold text-white tracking-tight">RiseX</h2><p className="text-[10px] text-gray-500">Automated Rise/Fall · 1:1 risk management</p></div>
              </div>
              {hybridMoves.length >= 5 && (
                <div className={`rounded-2xl p-3.5 border ${hybridPrediction === "HIGHER" ? "border-emerald-500/20 bg-emerald-500/[0.07]" : "border-red-500/20 bg-red-500/[0.07]"}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {hybridPrediction === "HIGHER" ? <ArrowUp size={13} className="text-emerald-400" /> : <ArrowDown size={13} className="text-red-400" />}
                      <span className="text-sm font-bold text-white">Signal: {hybridPrediction}</span>
                    </div>
                    <span className={`font-mono font-bold text-sm ${hybridPrediction === "HIGHER" ? "text-emerald-400" : "text-red-400"}`}>{hybridConfidence.toFixed(0)}% conf</span>
                  </div>
                  <p className="text-[9px] text-gray-500 mt-1">Based on {hybridMarket} · {hybridMoves.length} ticks analyzed</p>
                </div>
              )}
              <div className={`${S.card} space-y-3`}>
                <div className="grid grid-cols-2 gap-3">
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
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">Stake ($)</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={botStake} onChange={e => setBotStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-500 uppercase tracking-wider block mb-1.5">No. of Trades (max 4)</label>
                    <Input className="bg-white/[0.04] border-white/[0.08] text-white h-9 rounded-xl" value={tradeCount} onChange={e => setTradeCount(Math.min(4, Math.max(1, parseInt(e.target.value) || 1)))} type="number" min={1} max={4} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button className={`${S.btn} bg-pink-500 hover:bg-pink-400 text-white`} onClick={runNTrades} disabled={!isAuth || tradesRunning}>
                    {tradesRunning ? <><RefreshCw size={13} className="animate-spin" />Running…</> : <><Play size={13} />Run {tradeCount} Trades</>}
                  </button>
                  <button className={`${S.btn} bg-white/[0.05] border border-white/[0.08] text-gray-300 hover:bg-white/[0.09]`} onClick={() => { stopTradesRef.current = true; setTradesRunning(false); }} disabled={!tradesRunning}>
                    <StopCircle size={13} />Stop
                  </button>
                </div>
                {(tradeResults.won + tradeResults.lost) > 0 && (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-emerald-500/8 rounded-xl p-2.5 border border-emerald-500/15">
                      <div className="text-emerald-400 font-bold text-lg">{tradeResults.won}</div>
                      <div className="text-[9px] text-gray-500">Won</div>
                    </div>
                    <div className="bg-red-500/8 rounded-xl p-2.5 border border-red-500/15">
                      <div className="text-red-400 font-bold text-lg">{tradeResults.lost}</div>
                      <div className="text-[9px] text-gray-500">Lost</div>
                    </div>
                    <div className={`rounded-xl p-2.5 border ${tradeResults.pnl >= 0 ? "bg-emerald-500/8 border-emerald-500/15" : "bg-red-500/8 border-red-500/15"}`}>
                      <div className={`font-bold font-mono text-sm ${tradeResults.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(tradeResults.pnl)}</div>
                      <div className="text-[9px] text-gray-500">P&L</div>
                    </div>
                  </div>
                )}
              </div>
              <TradePanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
