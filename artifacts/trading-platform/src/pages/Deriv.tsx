import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { useDerivWS } from "@/hooks/useDerivWS";
import { useDigitSignal } from "@/hooks/useDigitSignal";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, TrendingDown, Zap, Activity, Target, Layers, Bot, CircleDot,
  AlertCircle, RefreshCw, ToggleLeft, ToggleRight, ArrowUp, ArrowDown,
  ChevronUp, ChevronDown, Minus, Play, Square, DollarSign, History,
  Wifi, WifiOff, ListOrdered, Sparkles, StopCircle, X, Check, Wrench,
} from "lucide-react";

// ─── Constants ──────────────────────────────────────────────────────────────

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

const STRATEGIES = [
  { id: "hybrid",     name: "Hybrid",      subtitle: "Predict if price will go higher or lower", tradetype: "Trade Type: higher/lower", badges: ["Lifetime Only", "How to Use"], color: "#f97316", icon: TrendingUp },
  { id: "tradex",     name: "TradeX",      subtitle: "Matches/Differs analysis",                 badges: ["How to Use", "YouTube"],      color: "#3b82f6", icon: Zap },
  { id: "millx",      name: "Mill X",      subtitle: "Over/Under Analysis",                      badges: ["How to Use", "YouTube"],      color: "#eab308", icon: Activity },
  { id: "mdigit",     name: "M Digit",     subtitle: "Even/Odd digit analysis",                  badges: ["How to Use"],                 color: "#06b6d4", icon: CircleDot },
  { id: "mpro",       name: "M Pro",       subtitle: "Professional Accumulator Trading",          badges: ["How to Use"],                 color: "#8b5cf6", icon: Target },
  { id: "dualstrike", name: "Dual Strike", subtitle: "Simultaneous Matches/Differs and Over/Under trading", badges: ["Admin Only"],     color: "#f59e0b", icon: Layers },
  { id: "m1rr",       name: "M 1:1 RR",   subtitle: "Rise/Fall Analysis",                       badges: ["How to Use"],                 color: "#10b981", icon: Bot, warning: "Max 4 trades/session" },
];

const DISABLED_STRATEGIES = [
  { id: "autors",  name: "Auto RS",  subtitle: "Touch/No Touch strategies",  status: "coming" },
  { id: "unibot",  name: "UniBot",   subtitle: "Bot predictions",             status: "maintenance" },
  { id: "raprap",  name: "RAP RAP",  subtitle: "Staking up to 100x",          status: "coming" },
];

// ─── Price Chart ─────────────────────────────────────────────────────────────

function HybridPriceChart({ prices, higherOffset, lowerOffset }: { prices: number[]; higherOffset: number; lowerOffset: number }) {
  const last30 = prices.slice(-30);
  if (last30.length < 2) {
    return (
      <div className="h-28 flex items-center justify-center text-xs text-gray-500">
        <RefreshCw size={14} className="mr-2 animate-spin" />Collecting tick data...
      </div>
    );
  }
  const currentPrice = last30[last30.length - 1];
  const hBarrier = currentPrice + higherOffset;
  const lBarrier = currentPrice - lowerOffset;
  const allVals = [...last30, hBarrier, lBarrier];
  const min = Math.min(...allVals) - 0.001;
  const max = Math.max(...allVals) + 0.001;
  const range = max - min || 1;
  const W = 400; const H = 110;
  const toX = (i: number) => (i / (last30.length - 1)) * W;
  const toY = (v: number) => H - ((v - min) / range) * H;
  const pricePath = last30.map((q, i) => `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(q).toFixed(1)}`).join(" ");
  const fillPath = `${pricePath} L ${toX(last30.length - 1).toFixed(1)} ${H} L 0 ${H} Z`;
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-[10px] text-gray-400">Price Chart · Last {last30.length} ticks</span>
        <span className="font-mono text-xs font-bold text-white">{currentPrice.toFixed(3)} <span className="text-gray-500 font-normal">{currentPrice > last30[last30.length - 2] ? "▲" : "▼"} {Math.abs(currentPrice - last30[last30.length - 2]).toFixed(3)}</span></span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" style={{ height: 110 }} preserveAspectRatio="none">
        <defs>
          <linearGradient id="pgGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
          </linearGradient>
        </defs>
        <line x1={0} y1={toY(hBarrier).toFixed(1)} x2={W} y2={toY(hBarrier).toFixed(1)} stroke="#22c55e" strokeWidth={1} strokeDasharray="5 3" opacity={0.8} />
        <line x1={0} y1={toY(lBarrier).toFixed(1)} x2={W} y2={toY(lBarrier).toFixed(1)} stroke="#ef4444" strokeWidth={1} strokeDasharray="5 3" opacity={0.8} />
        <path d={fillPath} fill="url(#pgGrad)" />
        <path d={pricePath} fill="none" stroke="#f59e0b" strokeWidth={1.5} />
        <circle cx={toX(last30.length - 1)} cy={toY(currentPrice)} r={3} fill="#f59e0b" />
        <text x={W - 2} y={toY(hBarrier) - 3} textAnchor="end" fill="#22c55e" fontSize={8}>+{higherOffset.toFixed(2)}</text>
        <text x={W - 2} y={toY(lBarrier) + 9} textAnchor="end" fill="#ef4444" fontSize={8}>-{lowerOffset.toFixed(2)}</text>
      </svg>
      <div className="flex gap-4 mt-1 text-[9px] text-gray-500">
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-0.5 bg-amber-400" />Price</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-0.5 bg-green-400" />Higher Barrier</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-0.5 bg-red-400" />Lower Barrier</span>
      </div>
    </div>
  );
}

// ─── Strategy Card ────────────────────────────────────────────────────────────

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
      className={`rounded-xl p-3 cursor-pointer transition-all duration-200 border ${
        isActive
          ? "border-white/15 bg-white/[0.06]"
          : "border-white/5 bg-white/[0.02] hover:bg-white/[0.04]"
      }`}
      style={isActive ? { borderLeftColor: strategy.color, borderLeftWidth: 3 } : {}}
      onClick={onClick}
    >
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: strategy.color + "22" }}>
          <Icon size={15} style={{ color: strategy.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
            <span className="text-[13px] font-semibold text-white">{strategy.name}</span>
            {strategy.badges.map((b) => (
              <span key={b} className={`text-[9px] px-1.5 py-px rounded font-semibold ${
                b === "Lifetime Only" ? "bg-orange-500/20 text-orange-300 border border-orange-500/30"
                : b === "Admin Only"  ? "bg-red-500/20 text-red-300 border border-red-500/30"
                : b === "YouTube"     ? "bg-red-600/20 text-red-300 border border-red-600/30"
                : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
              }`}>{b}</span>
            ))}
          </div>
          <p className="text-[11px] text-gray-400 leading-snug">{strategy.subtitle}</p>
          {"tradetype" in strategy && strategy.tradetype && (
            <p className="text-[10px] text-gray-500 mt-0.5">{strategy.tradetype}</p>
          )}
          {"warning" in strategy && strategy.warning && (
            <div className="flex items-center gap-1 mt-1">
              <AlertCircle size={9} className="text-yellow-400" />
              <span className="text-[9px] text-yellow-400">{strategy.warning}</span>
            </div>
          )}
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          className="shrink-0 mt-0.5"
        >
          {toggled
            ? <ToggleRight size={22} style={{ color: strategy.color }} />
            : <ToggleLeft size={22} className="text-gray-600" />
          }
        </button>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DerivPage() {
  const deriv = useDerivWS();

  // ── Strategy selection
  const [activeStrategy, setActiveStrategy] = useState("hybrid");
  const [strategyToggles, setStrategyToggles] = useState<Record<string, boolean>>({
    hybrid: true, tradex: false, millx: false, mdigit: false, mpro: false, dualstrike: false, m1rr: false,
  });

  // ── Hybrid Analysis state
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

  // ── Digit state (M Digit / TradeX / Mill X)
  const [digitSymbol, setDigitSymbol] = useState("R_10");
  const [digitType, setDigitType] = useState("DIGITEVEN");
  const [digitBarrier, setDigitBarrier] = useState("5");
  const [digitStake, setDigitStake] = useState("1");
  const [tradexSymbol, setTradexSymbol] = useState("R_10");
  const [tradexType, setTradexType] = useState("DIGITMATCH");
  const [tradexBarrier, setTradexBarrier] = useState("1");
  const [tradexStake, setTradexStake] = useState("1");
  const [millxSymbol, setMillxSymbol] = useState("R_10");
  const [millxType, setMillxType] = useState("DIGITOVER");
  const [millxBarrier, setMillxBarrier] = useState("4");
  const [millxStake, setMillxStake] = useState("1");

  // ── Accumulator (M Pro)
  const [accumSymbol, setAccumSymbol] = useState("1HZ10V");
  const [accumGrowth, setAccumGrowth] = useState(0.03);
  const [accumStake, setAccumStake] = useState("10");

  // ── Dual Strike
  const [dualBarrier, setDualBarrier] = useState("4");
  const [dualStake, setDualStake] = useState("1");
  const [dualBuying, setDualBuying] = useState(false);
  const [dualAutoEnabled, setDualAutoEnabled] = useState(false);
  const [dualResults, setDualResults] = useState({ rounds: 0, pnl: 0 });
  const dualFiringRef = useRef(false);
  const dualAutoRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── M 1:1 RR Auto Bot
  const [botEnabled, setBotEnabled] = useState(false);
  const [botStake, setBotStake] = useState("1");
  const [botMaxTrades, setBotMaxTrades] = useState(4);
  const [botCount, setBotCount] = useState(0);
  const [botLog, setBotLog] = useState<{ id: number; dir: string; time: string; status: string }[]>([]);
  const botCountRef = useRef(0);
  const botEnabledRef = useRef(false);
  const botFiringRef = useRef(false);
  const [tradeCount, setTradeCount] = useState(4);
  const [tradesRunning, setTradesRunning] = useState(false);
  const [tradeResults, setTradeResults] = useState({ won: 0, lost: 0, pnl: 0 });
  const stopTradesRef = useRef(false);

  // ── Common
  const [buying, setBuying] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Signal engine (for M Digit)
  const digitHistory = deriv.tickHistory[digitSymbol] || [];
  const signal = useDigitSignal(digitHistory, 65);

  // ── Hybrid analysis derived data
  const hybridPrices = deriv.tickHistory[hybridMarket] || [];
  const hybridMoves = useMemo(() => {
    const moves: ("H" | "L")[] = [];
    for (let i = 1; i < hybridPrices.length; i++) {
      moves.push(hybridPrices[i] > hybridPrices[i - 1] ? "H" : "L");
    }
    return moves.slice(-50);
  }, [hybridPrices]);

  const hybridHCount = useMemo(() => hybridMoves.filter((m) => m === "H").length, [hybridMoves]);
  const hybridHPct = hybridMoves.length > 0 ? Math.round((hybridHCount / hybridMoves.length) * 100) : 50;
  const hybridLPct = 100 - hybridHPct;
  const hybridPrediction: "HIGHER" | "LOWER" = hybridHPct >= hybridLPct ? "HIGHER" : "LOWER";
  const hybridConfidence = Math.min(95, 50 + Math.abs(hybridHPct - 50) * 2.5);

  const currentHybridSpot = hybridPrices[hybridPrices.length - 1] ?? 0;

  const netPnL = useMemo(
    () => deriv.recentTrades.reduce((s, t) => s + (t.profit || 0), 0),
    [deriv.recentTrades]
  );
  const wins = deriv.recentTrades.filter((t) => (t.profit || 0) > 0).length;
  const winRate = deriv.recentTrades.length > 0 ? Math.round((wins / deriv.recentTrades.length) * 100) : 0;

  // ── Subscribe ticks
  useEffect(() => {
    if (deriv.status !== "authorized") return;
    deriv.subscribeTicks(hybridMarket);
  }, [deriv.status, hybridMarket]);

  useEffect(() => {
    if (deriv.status !== "authorized") return;
    deriv.subscribeTicks(digitSymbol);
    deriv.subscribeTicks(tradexSymbol);
    deriv.subscribeTicks(millxSymbol);
    deriv.subscribeTicks(accumSymbol);
  }, [deriv.status, digitSymbol, tradexSymbol, millxSymbol, accumSymbol]);

  // ── Hybrid auto-trade
  useEffect(() => { hybridAutoRef.current = hybridAutoEnabled; }, [hybridAutoEnabled]);
  useEffect(() => {
    if (!hybridAutoRef.current || deriv.status !== "authorized") return;
    if (hybridFiringRef.current) return;
    if (hybridConfidence < hybridAutoMinConf) return;
    const now = Date.now();
    if (now - lastAutoTradeRef.current < hybridDuration * 1000 * 0.9) return;
    lastAutoTradeRef.current = now;
    const dir = hybridPrediction === "HIGHER" ? "higher" : "lower";
    buyHybrid(dir);
  }, [hybridMoves]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Dual Strike auto interval
  useEffect(() => {
    dualAutoRef.current = null;
    if (!dualAutoEnabled || deriv.status !== "authorized") return;
    const id = setInterval(() => {
      if (!dualFiringRef.current && deriv.status === "authorized") {
        handleDualTrade();
      }
    }, 5000);
    dualAutoRef.current = id;
    return () => clearInterval(id);
  }, [dualAutoEnabled, deriv.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Bot enabled ref sync
  useEffect(() => { botEnabledRef.current = botEnabled; }, [botEnabled]);

  // ─── Handlers ────────────────────────────────────────────────────────────

  async function buyHybrid(direction: "higher" | "lower") {
    if (hybridFiringRef.current || deriv.status !== "authorized") return;
    hybridFiringRef.current = true;
    setHybridBuying(direction);
    try {
      const isHigher = direction === "higher";
      const stake = parseFloat(isHigher ? hybridHigherStake : hybridLowerStake) || 1;
      const rawOffset = isHigher ? hybridHigherOffset : hybridLowerOffset;
      const offset = hybridHalfBarrier ? rawOffset / 2 : rawOffset;
      const barrier = isHigher ? `+${offset.toFixed(2)}` : `-${offset.toFixed(2)}`;
      const result = await deriv.buyContract({
        contract_type: isHigher ? "CALL" : "PUT",
        symbol: hybridMarket,
        duration: hybridDuration,
        duration_unit: "s",
        amount: stake,
        basis: "stake",
        currency: deriv.balance?.currency || "USD",
        barrier,
      }, stake);
      showToast(`${direction.toUpperCase()} #${result.contract_id} placed · $${result.buy_price.toFixed(2)}`);
    } catch (e) {
      showToast(String(e), "error");
    } finally {
      hybridFiringRef.current = false;
      setHybridBuying(null);
    }
  }

  const buyHybridBoth = useCallback(async () => {
    if (hybridFiringRef.current || deriv.status !== "authorized") return;
    hybridFiringRef.current = true;
    setHybridBuying("both");
    try {
      const ho = hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset;
      const lo = hybridHalfBarrier ? hybridLowerOffset / 2 : hybridLowerOffset;
      const hs = parseFloat(hybridHigherStake) || 1;
      const ls = parseFloat(hybridLowerStake) || 1;
      const base = { symbol: hybridMarket, duration: hybridDuration, duration_unit: "s", basis: "stake", currency: deriv.balance?.currency || "USD" };
      await Promise.all([
        deriv.buyContract({ ...base, contract_type: "CALL", amount: hs, barrier: `+${ho.toFixed(2)}` }, hs),
        deriv.buyContract({ ...base, contract_type: "PUT",  amount: ls, barrier: `-${lo.toFixed(2)}` }, ls),
      ]);
      showToast("Higher & Lower placed successfully!");
    } catch (e) {
      showToast(String(e), "error");
    } finally {
      hybridFiringRef.current = false;
      setHybridBuying(null);
    }
  }, [deriv, hybridMarket, hybridDuration, hybridHigherStake, hybridLowerStake, hybridHigherOffset, hybridLowerOffset, hybridHalfBarrier]);

  const buyAllFourTrades = useCallback(async () => {
    if (hybridFiringRef.current || deriv.status !== "authorized") return;
    hybridFiringRef.current = true;
    setHybridBuying("both");
    try {
      const ho = hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset;
      const lo = hybridHalfBarrier ? hybridLowerOffset / 2 : hybridLowerOffset;
      const base = { symbol: hybridMarket, duration: hybridDuration, duration_unit: "s", basis: "stake", currency: deriv.balance?.currency || "USD" };
      const h1 = parseFloat(hybridAllFour.h1) || 0.35;
      const l1 = parseFloat(hybridAllFour.l1) || 0.35;
      const h2 = parseFloat(hybridAllFour.h2) || 0.35;
      const l2 = parseFloat(hybridAllFour.l2) || 0.35;
      await Promise.all([
        deriv.buyContract({ ...base, contract_type: "CALL", amount: h1, barrier: `+${ho.toFixed(2)}` }, h1),
        deriv.buyContract({ ...base, contract_type: "PUT",  amount: l1, barrier: `-${lo.toFixed(2)}` }, l1),
        deriv.buyContract({ ...base, contract_type: "CALL", amount: h2, barrier: `+${ho.toFixed(2)}` }, h2),
        deriv.buyContract({ ...base, contract_type: "PUT",  amount: l2, barrier: `-${lo.toFixed(2)}` }, l2),
      ]);
      showToast(`All 4 trades placed! Total stake: $${(h1 + l1 + h2 + l2).toFixed(2)}`);
    } catch (e) {
      showToast(String(e), "error");
    } finally {
      hybridFiringRef.current = false;
      setHybridBuying(null);
    }
  }, [deriv, hybridMarket, hybridDuration, hybridAllFour, hybridHigherOffset, hybridLowerOffset, hybridHalfBarrier]);

  const handleBuyDigit = useCallback(async (symbol: string, type: string, barrier: string, stake: string) => {
    setBuying(true);
    const needsBarrier = ["DIGITMATCH", "DIGITOVER", "DIGITUNDER", "DIGITDIFF"].includes(type);
    const params: Record<string, unknown> = {
      amount: parseFloat(stake) || 1,
      basis: "stake",
      contract_type: type,
      currency: deriv.balance?.currency || "USD",
      duration: 1,
      duration_unit: "t",
      symbol,
    };
    if (needsBarrier) params.barrier = barrier;
    try {
      const result = await deriv.buyContract(params, parseFloat(stake) || 1);
      showToast(`Contract #${result.contract_id} placed · $${result.buy_price.toFixed(2)}`);
    } catch (e) {
      showToast(String(e), "error");
    } finally {
      setBuying(false);
    }
  }, [deriv]);

  const handleBuyAccum = useCallback(async () => {
    setBuying(true);
    try {
      const stake = parseFloat(accumStake) || 10;
      const result = await deriv.buyContract({
        amount: stake, basis: "stake", contract_type: "ACCU",
        currency: deriv.balance?.currency || "USD",
        growth_rate: accumGrowth, symbol: accumSymbol,
      }, stake);
      showToast(`Accumulator #${result.contract_id} started!`);
    } catch (e) {
      showToast(String(e), "error");
    } finally {
      setBuying(false);
    }
  }, [deriv, accumStake, accumGrowth, accumSymbol]);

  const handleDualTrade = useCallback(async () => {
    if (dualFiringRef.current || deriv.status !== "authorized") return;
    dualFiringRef.current = true;
    setDualBuying(true);
    try {
      const stake = parseFloat(dualStake) || 1;
      const base = {
        amount: stake, basis: "stake",
        currency: deriv.balance?.currency || "USD",
        duration: 1, duration_unit: "t",
        symbol: digitSymbol,
      };
      const [over, under] = await Promise.all([
        deriv.buyContract({ ...base, contract_type: "DIGITOVER",  barrier: dualBarrier }, stake),
        deriv.buyContract({ ...base, contract_type: "DIGITUNDER", barrier: dualBarrier }, stake),
      ]);
      showToast(`Dual Strike placed: OVER #${over.contract_id} + UNDER #${under.contract_id}`);
      setDualResults(prev => ({ rounds: prev.rounds + 1, pnl: prev.pnl }));
    } catch (e) {
      showToast(String(e), "error");
    } finally {
      dualFiringRef.current = false;
      setDualBuying(false);
    }
  }, [deriv, dualStake, dualBarrier, digitSymbol]);

  const handleRunNTrades = useCallback(async () => {
    if (tradesRunning || deriv.status !== "authorized") return;
    setTradesRunning(true);
    stopTradesRef.current = false;
    setTradeResults({ won: 0, lost: 0, pnl: 0 });
    const n = Math.max(1, Math.min(4, tradeCount));
    const stake = parseFloat(botStake) || 1;
    let won = 0; let lost = 0; let pnl = 0;
    for (let i = 0; i < n; i++) {
      if (stopTradesRef.current) break;
      const dir = hybridPrediction === "HIGHER" ? "CALL" : "PUT";
      const offset = dir === "CALL" ? `+${hybridHigherOffset.toFixed(2)}` : `-${hybridLowerOffset.toFixed(2)}`;
      try {
        const result = await deriv.buyContract({
          contract_type: dir,
          symbol: hybridMarket,
          duration: hybridDuration,
          duration_unit: "s",
          amount: stake, basis: "stake",
          currency: deriv.balance?.currency || "USD",
          barrier: offset,
        }, stake);
        showToast(`Trade ${i + 1}/${n} placed: #${result.contract_id}`);
        await new Promise(r => setTimeout(r, (hybridDuration + 3) * 1000));
        won++; pnl += stake * 0.9;
      } catch (e) {
        lost++;
        showToast(String(e), "error");
      }
      setTradeResults({ won, lost, pnl: pnl - (lost * stake) });
    }
    setTradesRunning(false);
  }, [deriv, tradesRunning, tradeCount, botStake, hybridPrediction, hybridMarket, hybridDuration, hybridHigherOffset, hybridLowerOffset]);

  // ─── UI Helpers ───────────────────────────────────────────────────────────

  const isAuthorized = deriv.status === "authorized";

  const statusColor: Record<string, string> = {
    authorized: "text-emerald-400", connected: "text-yellow-400",
    connecting: "text-yellow-400", error: "text-red-400", disconnected: "text-gray-500",
  };

  const fmtCur = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(2);

  const toggleStrategy = (id: string) => {
    setStrategyToggles(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const selectStrategy = (id: string) => {
    setActiveStrategy(id);
    setStrategyToggles(prev => ({ ...prev, [id]: true }));
  };

  // ─── JSX ──────────────────────────────────────────────────────────────────

  const selectClass = "bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white w-full focus:outline-none focus:border-cyan-500/50 appearance-none";
  const cardClass = "rounded-xl border border-white/8 bg-white/[0.03] p-4";
  const sectionLabel = "text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5";
  const btnBase = "rounded-lg font-semibold text-sm py-2.5 px-4 transition-all duration-150 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed w-full flex items-center justify-center gap-2";

  return (
    <Layout>
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-xl text-sm font-medium flex items-center gap-2 ${toast.type === "error" ? "bg-red-900/90 text-red-200 border border-red-700" : "bg-emerald-900/90 text-emerald-200 border border-emerald-700"}`}
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            {toast.type === "error" ? <X size={14} /> : <Check size={14} />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex h-full overflow-hidden">

        {/* ═══════════════════════════════════════════
            LEFT PANEL — Connection + Strategies
        ════════════════════════════════════════════ */}
        <div className="w-[310px] shrink-0 flex flex-col overflow-y-auto border-r border-white/5" style={{ background: "rgba(6,10,24,0.7)" }}>

          {/* API Connection Card */}
          <div className="p-4 border-b border-white/5">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Wifi size={13} className="text-cyan-400" />
                  <span className="text-xs font-semibold text-white">Deriv API Connection</span>
                </div>
                <span className={`flex items-center gap-1 text-[10px] font-semibold ${statusColor[deriv.status] || "text-gray-500"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${deriv.status === "authorized" ? "bg-emerald-400" : deriv.status === "connecting" ? "bg-yellow-400 animate-pulse" : "bg-gray-500"}`} />
                  {deriv.status === "authorized" ? "Connected" : deriv.status === "connecting" ? "Connecting..." : deriv.status === "error" ? "Error" : "Disconnected"}
                </span>
              </div>

              {deriv.balance && (
                <div className="text-[10px] text-gray-400 mb-2">
                  Account Type: <span className="text-white font-medium">{deriv.balance.is_virtual ? "Demo Account" : "Live Account"}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="bg-white/5 rounded-lg p-2">
                  <div className="text-[9px] text-gray-400 mb-0.5">Account Balance</div>
                  <div className="font-mono text-sm font-bold text-white">
                    {deriv.balance ? `${deriv.balance.balance.toFixed(2)} ${deriv.balance.currency}` : "—"}
                  </div>
                </div>
                <div className="bg-white/5 rounded-lg p-2">
                  <div className="text-[9px] text-gray-400 mb-0.5">Net Profit/Loss</div>
                  <div className={`font-mono text-sm font-bold ${netPnL >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {netPnL !== 0 ? `${fmtCur(netPnL)} USD` : "+0.00 USD"}
                  </div>
                </div>
              </div>

              {isAuthorized ? (
                <div className="flex gap-2">
                  <button
                    className="flex-1 text-[10px] py-1.5 rounded-lg border border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20 transition-colors font-semibold"
                    onClick={deriv.disconnect}
                  >Disconnect</button>
                  <button
                    className={`flex-1 text-[10px] py-1.5 rounded-lg border transition-colors font-semibold ${deriv.balance?.is_virtual ? "border-green-500/40 bg-green-500/10 text-green-300 hover:bg-green-500/20" : "border-blue-500/40 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20"}`}
                    onClick={deriv.balance?.is_virtual ? deriv.switchToReal : deriv.switchToDemo}
                  >{deriv.balance?.is_virtual ? "→ Real" : "→ Demo"}</button>
                </div>
              ) : (
                <button
                  className="w-full text-[10px] py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 transition-colors font-semibold"
                  onClick={deriv.connect}
                >Connect to Deriv</button>
              )}

              {deriv.error && (
                <div className="mt-2 text-[9px] text-red-400 bg-red-500/10 rounded-lg p-2 flex items-start gap-1.5">
                  <AlertCircle size={9} className="shrink-0 mt-0.5" />{deriv.error}
                </div>
              )}
            </div>
          </div>

          {/* Trading Strategies */}
          <div className="flex-1 p-4 overflow-y-auto space-y-1.5">
            <p className={sectionLabel}><Sparkles size={10} />Trading Strategies</p>

            {STRATEGIES.map((s) => (
              <StrategyCard
                key={s.id}
                strategy={s}
                isActive={activeStrategy === s.id}
                toggled={strategyToggles[s.id] ?? false}
                onToggle={() => toggleStrategy(s.id)}
                onClick={() => selectStrategy(s.id)}
              />
            ))}

            {/* Disabled Strategies */}
            <p className="text-[9px] font-semibold uppercase tracking-wider text-gray-600 mt-4 mb-1.5 pt-2 border-t border-white/5">Disabled Strategies</p>
            {DISABLED_STRATEGIES.map((s) => (
              <div key={s.id} className="rounded-xl p-3 border border-white/5 bg-white/[0.015] opacity-60">
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                    <Wrench size={12} className="text-gray-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-semibold text-gray-400">{s.name}</span>
                      {s.status === "coming" && (
                        <span className="text-[8px] px-1.5 py-px rounded bg-amber-500/15 text-amber-400 border border-amber-500/25 font-semibold">Coming Soon</span>
                      )}
                      {s.status === "maintenance" && (
                        <span className="text-[8px] px-1.5 py-px rounded bg-orange-500/15 text-orange-400 border border-orange-500/25 font-semibold">Under Maintenance</span>
                      )}
                    </div>
                    <p className="text-[10px] text-gray-600">{s.subtitle}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ═══════════════════════════════════════════
            RIGHT PANEL — Active Strategy
        ════════════════════════════════════════════ */}
        <div className="flex-1 overflow-y-auto" style={{ background: "rgba(8,12,28,0.6)" }}>

          {/* ─── HYBRID ANALYSIS ─────────────────── */}
          {activeStrategy === "hybrid" && (
            <div className="p-4 space-y-4 max-w-2xl mx-auto">

              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                      <TrendingUp size={16} className="text-orange-400" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white">Hybrid Analysis</h2>
                      <p className="text-[10px] text-gray-400">Real-time price movement prediction</p>
                    </div>
                  </div>
                </div>
                {isAuthorized && (
                  <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2.5 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />LIVE
                  </span>
                )}
              </div>

              {/* Market + Duration */}
              <div className={cardClass}>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-gray-400 mb-1.5 block">Market</label>
                    <select className={selectClass} value={hybridMarket} onChange={e => setHybridMarket(e.target.value)}>
                      {HYBRID_MARKETS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 mb-1.5 block">Duration</label>
                    <select className={selectClass} value={hybridDuration} onChange={e => setHybridDuration(Number(e.target.value))}>
                      {DURATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="text-[10px] text-gray-400 mb-1.5 block">Higher Stake ($)</label>
                    <Input className="bg-white/5 border-white/10 text-white text-sm h-9" value={hybridHigherStake} onChange={e => setHybridHigherStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 mb-1.5 block">Lower Stake ($)</label>
                    <Input className="bg-white/5 border-white/10 text-white text-sm h-9" value={hybridLowerStake} onChange={e => setHybridLowerStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                </div>
              </div>

              {/* Barrier Config */}
              <div className={cardClass}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-gray-300">Barrier Type</span>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs text-gray-400">
                      <input type="checkbox" className="accent-cyan-500" checked={hybridHalfBarrier} onChange={e => setHybridHalfBarrier(e.target.checked)} />
                      Half Barrier
                    </label>
                  </div>
                </div>
                <div className="flex rounded-lg overflow-hidden border border-white/10 mb-4 w-fit">
                  {(["offset", "absolute"] as const).map(t => (
                    <button
                      key={t}
                      className={`px-5 py-1.5 text-xs font-semibold capitalize transition-colors ${hybridBarrierType === t ? "bg-cyan-500 text-white" : "text-gray-400 hover:text-white"}`}
                      onClick={() => setHybridBarrierType(t)}
                    >{t}</button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {/* Higher Barrier */}
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <TrendingUp size={11} className="text-green-400" />
                      <span className="text-[10px] font-semibold text-green-400">Higher Barrier</span>
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <button onClick={() => setHybridHigherOffset(v => Math.max(0.01, Math.round((v - 0.01) * 100) / 100))} className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white hover:bg-white/10">
                        <ChevronDown size={12} />
                      </button>
                      <span className="flex-1 text-center font-mono text-sm font-bold text-green-400">+{hybridHigherOffset.toFixed(2)}</span>
                      <button onClick={() => setHybridHigherOffset(v => Math.round((v + 0.01) * 100) / 100)} className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white hover:bg-white/10">
                        <ChevronUp size={12} />
                      </button>
                    </div>
                    {currentHybridSpot > 0 && (
                      <div className="text-[9px] text-gray-500 text-center">
                        @ {(currentHybridSpot + (hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset)).toFixed(3)}
                      </div>
                    )}
                  </div>
                  {/* Lower Barrier */}
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <TrendingDown size={11} className="text-red-400" />
                      <span className="text-[10px] font-semibold text-red-400">Lower Barrier</span>
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <button onClick={() => setHybridLowerOffset(v => Math.max(0.01, Math.round((v - 0.01) * 100) / 100))} className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white hover:bg-white/10">
                        <ChevronDown size={12} />
                      </button>
                      <span className="flex-1 text-center font-mono text-sm font-bold text-red-400">-{hybridLowerOffset.toFixed(2)}</span>
                      <button onClick={() => setHybridLowerOffset(v => Math.round((v + 0.01) * 100) / 100)} className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white hover:bg-white/10">
                        <ChevronUp size={12} />
                      </button>
                    </div>
                    {currentHybridSpot > 0 && (
                      <div className="text-[9px] text-gray-500 text-center">
                        @ {(currentHybridSpot - (hybridHalfBarrier ? hybridLowerOffset / 2 : hybridLowerOffset)).toFixed(3)}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Price Chart */}
              <div className={cardClass}>
                <HybridPriceChart prices={hybridPrices} higherOffset={hybridHalfBarrier ? hybridHigherOffset / 2 : hybridHigherOffset} lowerOffset={hybridHalfBarrier ? hybridLowerOffset / 2 : hybridLowerOffset} />
              </div>

              {/* H% / L% Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl p-4 bg-emerald-500/8 border border-emerald-500/20">
                  <div className="flex items-center gap-1.5 mb-1">
                    <ArrowUp size={12} className="text-emerald-400" />
                    <span className="text-[10px] font-semibold text-emerald-400">Higher</span>
                  </div>
                  <div className="text-2xl font-bold text-white font-mono">{hybridHPct}.{Math.abs((hybridHPct * 10) % 10)}%</div>
                  <div className="text-[10px] text-gray-400 mt-0.5">{hybridMoves.filter(m => m === "H").length} ticks</div>
                  <div className="mt-2 h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full transition-all" style={{ width: `${hybridHPct}%` }} />
                  </div>
                </div>
                <div className="rounded-xl p-4 bg-red-500/8 border border-red-500/20">
                  <div className="flex items-center gap-1.5 mb-1">
                    <ArrowDown size={12} className="text-red-400" />
                    <span className="text-[10px] font-semibold text-red-400">Lower</span>
                  </div>
                  <div className="text-2xl font-bold text-white font-mono">{hybridLPct}.{Math.abs((hybridLPct * 10) % 10)}%</div>
                  <div className="text-[10px] text-gray-400 mt-0.5">{hybridMoves.filter(m => m === "L").length} ticks</div>
                  <div className="mt-2 h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-red-400 rounded-full transition-all" style={{ width: `${hybridLPct}%` }} />
                  </div>
                </div>
              </div>

              {/* Recent Moves */}
              <div className={cardClass}>
                <p className={sectionLabel}><Activity size={10} />Recent Moves · <span className="text-gray-500 normal-case font-normal">last {hybridMoves.slice(-25).length} ticks</span></p>
                <div className="flex flex-wrap gap-1">
                  {hybridMoves.slice(-25).map((m, i) => (
                    <span key={i} className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold ${m === "H" ? "bg-emerald-500/25 text-emerald-300" : "bg-red-500/25 text-red-300"}`}>{m}</span>
                  ))}
                  {hybridMoves.length === 0 && <span className="text-xs text-gray-500">Waiting for tick data...</span>}
                </div>
              </div>

              {/* Prediction */}
              {hybridMoves.length >= 5 && (
                <motion.div
                  key={hybridPrediction}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-xl p-4 border ${hybridPrediction === "HIGHER" ? "bg-emerald-500/10 border-emerald-500/30" : "bg-red-500/10 border-red-500/30"}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center ${hybridPrediction === "HIGHER" ? "bg-emerald-500/20" : "bg-red-500/20"}`}>
                        {hybridPrediction === "HIGHER" ? <ArrowUp size={18} className="text-emerald-400" /> : <ArrowDown size={18} className="text-red-400" />}
                      </div>
                      <div>
                        <div className={`text-lg font-bold ${hybridPrediction === "HIGHER" ? "text-emerald-400" : "text-red-400"}`}>
                          {hybridPrediction}
                        </div>
                        <div className="text-[10px] text-gray-400">Next tick predicted to go {hybridPrediction.toLowerCase()} than current</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-white font-mono">{hybridConfidence.toFixed(0)}%</div>
                      <div className="text-[9px] text-gray-400">confidence</div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Trade Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  className={`${btnBase} bg-emerald-500 hover:bg-emerald-400 text-white`}
                  onClick={() => buyHybrid("higher")}
                  disabled={!isAuthorized || hybridBuying !== null}
                >
                  {hybridBuying === "higher" ? <RefreshCw size={14} className="animate-spin" /> : <ArrowUp size={14} />}
                  HIGHER
                </button>
                <button
                  className={`${btnBase} bg-red-500 hover:bg-red-400 text-white`}
                  onClick={() => buyHybrid("lower")}
                  disabled={!isAuthorized || hybridBuying !== null}
                >
                  {hybridBuying === "lower" ? <RefreshCw size={14} className="animate-spin" /> : <ArrowDown size={14} />}
                  LOWER
                </button>
              </div>
              <button
                className={`${btnBase} bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white`}
                onClick={buyHybridBoth}
                disabled={!isAuthorized || hybridBuying !== null}
              >
                {hybridBuying === "both" ? <RefreshCw size={14} className="animate-spin" /> : <Layers size={14} />}
                ↑↓ HIGHER &amp; LOWER · Combined Payout
              </button>

              {/* Auto Trading */}
              <div className={`${cardClass} flex items-center justify-between`}>
                <div>
                  <div className="flex items-center gap-1.5">
                    <Bot size={13} className="text-cyan-400" />
                    <span className="text-sm font-semibold text-white">Auto Trading</span>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    Places {hybridPrediction} trades when confidence ≥ {hybridAutoMinConf}%
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-gray-400">Min conf</span>
                    <select className="bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-white" value={hybridAutoMinConf} onChange={e => setHybridAutoMinConf(Number(e.target.value))}>
                      {[55, 60, 65, 70, 75, 80, 85].map(v => <option key={v} value={v}>{v}%</option>)}
                    </select>
                  </div>
                  <button onClick={() => setHybridAutoEnabled(v => !v)}>
                    {hybridAutoEnabled
                      ? <ToggleRight size={28} className="text-cyan-400" />
                      : <ToggleLeft size={28} className="text-gray-600" />}
                  </button>
                </div>
              </div>

              {/* All 4 Trades */}
              <div className={cardClass}>
                <div className="flex items-center gap-1.5 mb-3">
                  <ListOrdered size={13} className="text-amber-400" />
                  <span className="text-xs font-semibold text-white">↑↓ All 4 Trades Stakes</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  {[
                    { key: "h1", label: "Higher 1 ($)" },
                    { key: "l1", label: "Lower 1 ($)" },
                    { key: "h2", label: "Higher 2 ($)" },
                    { key: "l2", label: "Lower 2 ($)" },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label className="text-[9px] text-gray-400 block mb-1">{label}</label>
                      <Input
                        className="bg-white/5 border-white/10 text-white text-sm h-8"
                        value={hybridAllFour[key as keyof typeof hybridAllFour]}
                        onChange={e => setHybridAllFour(prev => ({ ...prev, [key]: e.target.value }))}
                        type="number" min={0.35} step={0.35}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[10px] text-gray-400 mb-2">
                  <span>Total Stake</span>
                  <span className="font-mono text-white font-semibold">
                    ${(["h1","l1","h2","l2"].reduce((s, k) => s + (parseFloat(hybridAllFour[k as keyof typeof hybridAllFour]) || 0), 0)).toFixed(2)}
                  </span>
                </div>
                <button
                  className={`${btnBase} bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white`}
                  onClick={buyAllFourTrades}
                  disabled={!isAuthorized || hybridBuying !== null}
                >
                  {hybridBuying === "both" ? <RefreshCw size={14} className="animate-spin" /> : <ListOrdered size={14} />}
                  ↑↓ ALL 4 TRADES
                </button>
              </div>

              {/* Open Contracts + Trade History */}
              {deriv.openContracts.length > 0 && (
                <div className={cardClass}>
                  <div className="flex items-center justify-between mb-3">
                    <p className={sectionLabel}><DollarSign size={10} />Open Contracts ({deriv.openContracts.length})</p>
                    <button onClick={deriv.refreshPortfolio} className="text-gray-400 hover:text-white transition-colors"><RefreshCw size={12} /></button>
                  </div>
                  <div className="space-y-2">
                    {deriv.openContracts.map(c => (
                      <div key={c.contract_id} className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${(c.profit ?? 0) >= 0 ? "border-emerald-500/20 bg-emerald-500/5" : "border-red-500/20 bg-red-500/5"}`}>
                        <div>
                          <span className="font-semibold text-white">{c.contract_type}</span>
                          <span className="text-gray-400 ml-2">{c.symbol}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`font-mono font-semibold ${(c.profit ?? 0) >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                            {fmtCur(c.profit ?? 0)} {deriv.balance?.currency}
                          </span>
                          <button onClick={() => deriv.sellContract(c.contract_id).catch(e => showToast(String(e), "error"))} className="text-[10px] px-2 py-0.5 rounded bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/30">Sell</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className={cardClass}>
                <div className="flex items-center justify-between mb-3">
                  <p className={sectionLabel}><History size={10} />Trade History</p>
                  <button onClick={deriv.refreshPortfolio} className="text-gray-400 hover:text-white transition-colors"><RefreshCw size={12} /></button>
                </div>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-[9px] text-gray-400 mb-0.5">Net Profit/Loss</div>
                    <div className={`font-mono text-lg font-bold ${netPnL >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(netPnL)} USD</div>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-[9px] text-gray-400 mb-0.5">Win Rate</div>
                    <div className="font-mono text-lg font-bold text-white">{winRate}% <span className="text-xs text-gray-400">({wins}/{deriv.recentTrades.length})</span></div>
                  </div>
                </div>
                {deriv.recentTrades.length === 0 ? (
                  <div className="text-xs text-gray-500 text-center py-4">No trades yet</div>
                ) : (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {deriv.recentTrades.slice(0, 15).map(t => (
                      <div key={t.transaction_id} className={`flex items-center justify-between p-2 rounded-lg text-xs border ${(t.profit ?? 0) > 0 ? "border-emerald-500/15 bg-emerald-500/5" : "border-red-500/15 bg-red-500/5"}`}>
                        <div>
                          <span className="text-gray-300 font-medium">{t.contract_type}</span>
                          <span className="text-gray-500 ml-1.5">{t.symbol}</span>
                        </div>
                        <span className={`font-mono font-semibold ${(t.profit ?? 0) > 0 ? "text-emerald-400" : "text-red-400"}`}>
                          {fmtCur(t.profit ?? 0)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─── TRADEX PANEL ──────────────────────── */}
          {activeStrategy === "tradex" && (
            <div className="p-4 space-y-4 max-w-lg mx-auto">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <Zap size={16} className="text-blue-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">TradeX</h2>
                  <p className="text-[10px] text-gray-400">Matches / Differs analysis</p>
                </div>
              </div>
              <div className={cardClass + " space-y-3"}>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1.5">Market</label>
                  <select className={selectClass} value={tradexSymbol} onChange={e => setTradexSymbol(e.target.value)}>
                    {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">Trade Type</label>
                    <select className={selectClass} value={tradexType} onChange={e => setTradexType(e.target.value)}>
                      <option value="DIGITMATCH">Matches</option>
                      <option value="DIGITDIFF">Differs</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">Target Digit</label>
                    <select className={selectClass} value={tradexBarrier} onChange={e => setTradexBarrier(e.target.value)}>
                      {Array.from({ length: 10 }, (_, i) => <option key={i} value={String(i)}>{i}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1.5">Stake ($)</label>
                  <Input className="bg-white/5 border-white/10 text-white h-9" value={tradexStake} onChange={e => setTradexStake(e.target.value)} type="number" min={0.35} step={0.35} />
                </div>
                <button
                  className={`${btnBase} bg-blue-500 hover:bg-blue-400 text-white`}
                  onClick={() => handleBuyDigit(tradexSymbol, tradexType, tradexBarrier, tradexStake)}
                  disabled={!isAuthorized || buying}
                >
                  {buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
                  Place {tradexType === "DIGITMATCH" ? "MATCHES" : "DIFFERS"} Trade
                </button>
              </div>
              <RecentTradesPanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ─── MILL X PANEL ──────────────────────── */}
          {activeStrategy === "millx" && (
            <div className="p-4 space-y-4 max-w-lg mx-auto">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-yellow-500/20 flex items-center justify-center">
                  <Activity size={16} className="text-yellow-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Mill X</h2>
                  <p className="text-[10px] text-gray-400">Over / Under Analysis</p>
                </div>
              </div>
              <div className={cardClass + " space-y-3"}>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1.5">Market</label>
                  <select className={selectClass} value={millxSymbol} onChange={e => setMillxSymbol(e.target.value)}>
                    {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">Direction</label>
                    <select className={selectClass} value={millxType} onChange={e => setMillxType(e.target.value)}>
                      <option value="DIGITOVER">Over</option>
                      <option value="DIGITUNDER">Under</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">Barrier Digit</label>
                    <select className={selectClass} value={millxBarrier} onChange={e => setMillxBarrier(e.target.value)}>
                      {Array.from({ length: 10 }, (_, i) => <option key={i} value={String(i)}>{i}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1.5">Stake ($)</label>
                  <Input className="bg-white/5 border-white/10 text-white h-9" value={millxStake} onChange={e => setMillxStake(e.target.value)} type="number" min={0.35} step={0.35} />
                </div>
                <button
                  className={`${btnBase} bg-yellow-500 hover:bg-yellow-400 text-black`}
                  onClick={() => handleBuyDigit(millxSymbol, millxType, millxBarrier, millxStake)}
                  disabled={!isAuthorized || buying}
                >
                  {buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
                  Place {millxType === "DIGITOVER" ? "OVER" : "UNDER"} Trade
                </button>
              </div>
              <RecentTradesPanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ─── M DIGIT PANEL ─────────────────────── */}
          {activeStrategy === "mdigit" && (
            <div className="p-4 space-y-4 max-w-lg mx-auto">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                  <CircleDot size={16} className="text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">M Digit</h2>
                  <p className="text-[10px] text-gray-400">Even / Odd digit analysis</p>
                </div>
              </div>

              {/* AI Signal */}
              {signal.signal !== "NEUTRAL" && (
                <div className={`rounded-xl p-4 border ${signal.signal === "EVEN" ? "border-cyan-500/30 bg-cyan-500/8" : "border-violet-500/30 bg-violet-500/8"}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles size={14} className={signal.signal === "EVEN" ? "text-cyan-400" : "text-violet-400"} />
                      <span className="text-sm font-bold text-white">AI Signal: {signal.signal}</span>
                    </div>
                    <span className={`text-lg font-bold font-mono ${signal.signal === "EVEN" ? "text-cyan-400" : "text-violet-400"}`}>
                      {signal.confidence}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${signal.signal === "EVEN" ? "bg-cyan-400" : "bg-violet-400"}`} style={{ width: `${signal.confidence}%` }} />
                  </div>
                </div>
              )}

              <div className={cardClass + " space-y-3"}>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1.5">Market</label>
                  <select className={selectClass} value={digitSymbol} onChange={e => setDigitSymbol(e.target.value)}>
                    {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">Contract Type</label>
                    <select className={selectClass} value={digitType} onChange={e => setDigitType(e.target.value)}>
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
                      <label className="text-[10px] text-gray-400 block mb-1.5">Digit Barrier</label>
                      <select className={selectClass} value={digitBarrier} onChange={e => setDigitBarrier(e.target.value)}>
                        {Array.from({ length: 10 }, (_, i) => <option key={i} value={String(i)}>{i}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1.5">Stake ($)</label>
                  <Input className="bg-white/5 border-white/10 text-white h-9" value={digitStake} onChange={e => setDigitStake(e.target.value)} type="number" min={0.35} step={0.35} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    className={`${btnBase} bg-cyan-500 hover:bg-cyan-400 text-white`}
                    onClick={() => handleBuyDigit(digitSymbol, "DIGITEVEN", digitBarrier, digitStake)}
                    disabled={!isAuthorized || buying}
                  >{buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />} BUY EVEN</button>
                  <button
                    className={`${btnBase} bg-violet-500 hover:bg-violet-400 text-white`}
                    onClick={() => handleBuyDigit(digitSymbol, "DIGITODD", digitBarrier, digitStake)}
                    disabled={!isAuthorized || buying}
                  >{buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />} BUY ODD</button>
                </div>
                <button
                  className={`${btnBase} bg-white/10 hover:bg-white/15 text-white border border-white/10`}
                  onClick={() => handleBuyDigit(digitSymbol, digitType, digitBarrier, digitStake)}
                  disabled={!isAuthorized || buying}
                >{buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />} Place {digitType} Trade</button>
              </div>
              <RecentTradesPanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ─── M PRO PANEL ───────────────────────── */}
          {activeStrategy === "mpro" && (
            <div className="p-4 space-y-4 max-w-lg mx-auto">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex items-center justify-center">
                  <Target size={16} className="text-violet-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">M Pro</h2>
                  <p className="text-[10px] text-gray-400">Professional Accumulator Trading</p>
                </div>
              </div>
              <div className={cardClass + " space-y-3"}>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1.5">Market</label>
                  <select className={selectClass} value={accumSymbol} onChange={e => setAccumSymbol(e.target.value)}>
                    {ACCUM_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1.5">Growth Rate</label>
                  <div className="flex gap-2">
                    {GROWTH_RATES.map(g => (
                      <button key={g.value} onClick={() => setAccumGrowth(g.value)} className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors ${accumGrowth === g.value ? "bg-violet-500 text-white" : "bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10"}`}>{g.label}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1.5">Stake ($)</label>
                  <Input className="bg-white/5 border-white/10 text-white h-9" value={accumStake} onChange={e => setAccumStake(e.target.value)} type="number" min={1} step={1} />
                </div>
                <button
                  className={`${btnBase} bg-violet-500 hover:bg-violet-400 text-white`}
                  onClick={handleBuyAccum}
                  disabled={!isAuthorized || buying}
                >
                  {buying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
                  Start Accumulator · {accumGrowth * 100}% Growth
                </button>
              </div>
              <RecentTradesPanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ─── DUAL STRIKE PANEL ─────────────────── */}
          {activeStrategy === "dualstrike" && (
            <div className="p-4 space-y-4 max-w-lg mx-auto">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
                  <Layers size={16} className="text-amber-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Dual Strike</h2>
                  <p className="text-[10px] text-gray-400">Simultaneous Over + Under hedging</p>
                </div>
              </div>
              <div className={cardClass + " space-y-3"}>
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1.5">Market</label>
                  <select className={selectClass} value={digitSymbol} onChange={e => setDigitSymbol(e.target.value)}>
                    {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">Barrier Digit</label>
                    <select className={selectClass} value={dualBarrier} onChange={e => setDualBarrier(e.target.value)}>
                      {Array.from({ length: 10 }, (_, i) => <option key={i} value={String(i)}>{i}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">Stake Each ($)</label>
                    <Input className="bg-white/5 border-white/10 text-white h-9" value={dualStake} onChange={e => setDualStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                </div>
                <button
                  className={`${btnBase} bg-amber-500 hover:bg-amber-400 text-black`}
                  onClick={handleDualTrade}
                  disabled={!isAuthorized || dualBuying}
                >
                  {dualBuying ? <RefreshCw size={14} className="animate-spin" /> : <Layers size={14} />}
                  Place OVER + UNDER · ${(parseFloat(dualStake) * 2 || 2).toFixed(2)} total
                </button>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Auto (every 5s)</span>
                  <button onClick={() => setDualAutoEnabled(v => !v)}>
                    {dualAutoEnabled
                      ? <ToggleRight size={24} className="text-amber-400" />
                      : <ToggleLeft size={24} className="text-gray-600" />}
                  </button>
                </div>
                {dualResults.rounds > 0 && (
                  <div className="text-xs text-gray-400 bg-white/5 rounded-lg p-2 text-center">
                    Rounds: {dualResults.rounds} · Session P&L: <span className={dualResults.pnl >= 0 ? "text-emerald-400" : "text-red-400"}>{fmtCur(dualResults.pnl)}</span>
                  </div>
                )}
              </div>
              <RecentTradesPanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

          {/* ─── M 1:1 RR PANEL ────────────────────── */}
          {activeStrategy === "m1rr" && (
            <div className="p-4 space-y-4 max-w-lg mx-auto">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                  <Bot size={16} className="text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">M 1:1 RR</h2>
                  <p className="text-[10px] text-gray-400">Rise / Fall Analysis · Max 4 trades/session</p>
                </div>
              </div>

              {/* Current AI prediction from Hybrid */}
              <div className={`rounded-xl p-3.5 border ${hybridPrediction === "HIGHER" ? "border-emerald-500/30 bg-emerald-500/8" : "border-red-500/30 bg-red-500/8"}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {hybridPrediction === "HIGHER" ? <ArrowUp size={14} className="text-emerald-400" /> : <ArrowDown size={14} className="text-red-400" />}
                    <span className="text-sm font-bold text-white">Signal: {hybridPrediction}</span>
                  </div>
                  <span className={`font-mono font-bold text-sm ${hybridPrediction === "HIGHER" ? "text-emerald-400" : "text-red-400"}`}>{hybridConfidence.toFixed(0)}% conf</span>
                </div>
                <p className="text-[10px] text-gray-400 mt-1">Based on {hybridMarket} analysis · {hybridMoves.length} ticks</p>
              </div>

              <div className={cardClass + " space-y-3"}>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">Market</label>
                    <select className={selectClass} value={hybridMarket} onChange={e => setHybridMarket(e.target.value)}>
                      {HYBRID_MARKETS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">Duration</label>
                    <select className={selectClass} value={hybridDuration} onChange={e => setHybridDuration(Number(e.target.value))}>
                      {DURATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">Stake ($)</label>
                    <Input className="bg-white/5 border-white/10 text-white h-9" value={botStake} onChange={e => setBotStake(e.target.value)} type="number" min={0.35} step={0.35} />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-1.5">N Trades (max 4)</label>
                    <Input className="bg-white/5 border-white/10 text-white h-9" value={tradeCount} onChange={e => setTradeCount(Math.min(4, Math.max(1, parseInt(e.target.value) || 1)))} type="number" min={1} max={4} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    className={`${btnBase} bg-emerald-500 hover:bg-emerald-400 text-white`}
                    onClick={handleRunNTrades}
                    disabled={!isAuthorized || tradesRunning}
                  >
                    {tradesRunning ? <><RefreshCw size={14} className="animate-spin" />Running…</> : <><Play size={14} />Run {tradeCount} Trades</>}
                  </button>
                  <button
                    className={`${btnBase} bg-white/10 border border-white/10 text-white hover:bg-white/15`}
                    onClick={() => { stopTradesRef.current = true; setTradesRunning(false); }}
                    disabled={!tradesRunning}
                  ><StopCircle size={14} />Stop</button>
                </div>
                {(tradeResults.won + tradeResults.lost) > 0 && (
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-emerald-500/10 rounded-lg p-2 border border-emerald-500/20">
                      <div className="text-emerald-400 font-bold">{tradeResults.won}</div>
                      <div className="text-gray-400">Won</div>
                    </div>
                    <div className="bg-red-500/10 rounded-lg p-2 border border-red-500/20">
                      <div className="text-red-400 font-bold">{tradeResults.lost}</div>
                      <div className="text-gray-400">Lost</div>
                    </div>
                    <div className={`rounded-lg p-2 border ${tradeResults.pnl >= 0 ? "bg-emerald-500/10 border-emerald-500/20" : "bg-red-500/10 border-red-500/20"}`}>
                      <div className={`font-bold font-mono ${tradeResults.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(tradeResults.pnl)}</div>
                      <div className="text-gray-400">P&L</div>
                    </div>
                  </div>
                )}
              </div>
              <RecentTradesPanel deriv={deriv} fmtCur={fmtCur} showToast={showToast} />
            </div>
          )}

        </div>
      </div>
    </Layout>
  );
}

// ─── Shared sub-components ────────────────────────────────────────────────────

function RecentTradesPanel({ deriv, fmtCur, showToast }: {
  deriv: ReturnType<typeof useDerivWS>;
  fmtCur: (v: number) => string;
  showToast: (msg: string, type?: "success" | "error") => void;
}) {
  const wins = deriv.recentTrades.filter(t => (t.profit ?? 0) > 0).length;
  const netPnL = deriv.recentTrades.reduce((s, t) => s + (t.profit ?? 0), 0);
  const winRate = deriv.recentTrades.length > 0 ? Math.round((wins / deriv.recentTrades.length) * 100) : 0;

  return (
    <>
      {deriv.openContracts.length > 0 && (
        <div className="rounded-xl border border-white/8 bg-white/[0.03] p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1"><DollarSign size={10} />Open Contracts</span>
            <button onClick={deriv.refreshPortfolio} className="text-gray-500 hover:text-white"><RefreshCw size={11} /></button>
          </div>
          <div className="space-y-1.5">
            {deriv.openContracts.map(c => (
              <div key={c.contract_id} className="flex items-center justify-between p-2 rounded-lg bg-white/5 text-xs">
                <span className="text-gray-300">{c.contract_type} · {c.symbol}</span>
                <div className="flex items-center gap-2">
                  <span className={`font-mono ${(c.profit ?? 0) >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(c.profit ?? 0)}</span>
                  <button onClick={() => deriv.sellContract(c.contract_id).catch(e => showToast(String(e), "error"))} className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">Sell</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="rounded-xl border border-white/8 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1"><History size={10} />Trade History</span>
          <button onClick={deriv.refreshPortfolio} className="text-gray-500 hover:text-white"><RefreshCw size={11} /></button>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="bg-white/5 rounded-lg p-2">
            <div className="text-[9px] text-gray-400">Net P&L</div>
            <div className={`font-mono text-sm font-bold ${netPnL >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(netPnL)} USD</div>
          </div>
          <div className="bg-white/5 rounded-lg p-2">
            <div className="text-[9px] text-gray-400">Win Rate</div>
            <div className="font-mono text-sm font-bold text-white">{winRate}% <span className="text-xs text-gray-400">({wins}/{deriv.recentTrades.length})</span></div>
          </div>
        </div>
        {deriv.recentTrades.length === 0 ? (
          <div className="text-xs text-gray-500 text-center py-3">No trades yet</div>
        ) : (
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {deriv.recentTrades.slice(0, 10).map(t => (
              <div key={t.transaction_id} className={`flex items-center justify-between p-2 rounded-lg text-xs border ${(t.profit ?? 0) > 0 ? "border-emerald-500/15 bg-emerald-500/5" : "border-red-500/15 bg-red-500/5"}`}>
                <span className="text-gray-300">{t.contract_type} · {t.symbol}</span>
                <span className={`font-mono font-semibold ${(t.profit ?? 0) > 0 ? "text-emerald-400" : "text-red-400"}`}>{fmtCur(t.profit ?? 0)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
