import { useState, useEffect, useCallback, useRef } from "react";
import { Layout } from "@/components/Layout";
import { useDerivWS } from "@/hooks/useDerivWS";
import { useDigitSignal } from "@/hooks/useDigitSignal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wifi, WifiOff, RefreshCw, TrendingUp, DollarSign,
  Play, X, AlertCircle, Clock, Zap,
  Sparkles, FlaskConical, ToggleLeft, ToggleRight, ArrowUp, ArrowDown, Minus,
  Target, ListOrdered, Square, ChevronUp, ChevronDown,
  Bot, Cpu, Layers, Activity, StopCircle, CircleDot,
} from "lucide-react";

const DIGIT_SYMBOLS = [
  { label: "Volatility 10", value: "R_10" },
  { label: "Volatility 25", value: "R_25" },
  { label: "Volatility 50", value: "R_50" },
  { label: "Volatility 75", value: "R_75" },
  { label: "Volatility 100", value: "R_100" },
];

const ACCUMULATOR_SYMBOLS = [
  { label: "Volatility 10 (1s)", value: "1HZ10V" },
  { label: "Volatility 25 (1s)", value: "1HZ25V" },
  { label: "Volatility 50 (1s)", value: "1HZ50V" },
  { label: "Volatility 75 (1s)", value: "1HZ75V" },
  { label: "Volatility 100 (1s)", value: "1HZ100V" },
];

const DIGIT_TYPES = [
  { label: "Matches", value: "DIGITMATCH", desc: "Last digit equals" },
  { label: "Differs", value: "DIGITDIFF", desc: "Last digit ≠" },
  { label: "Over", value: "DIGITOVER", desc: "Last digit >" },
  { label: "Under", value: "DIGITUNDER", desc: "Last digit <" },
  { label: "Even", value: "DIGITEVEN", desc: "Last digit is even" },
  { label: "Odd", value: "DIGITODD", desc: "Last digit is odd" },
];

const GROWTH_RATES = [
  { label: "1%", value: 0.01 },
  { label: "2%", value: 0.02 },
  { label: "3%", value: 0.03 },
  { label: "4%", value: 0.04 },
  { label: "5%", value: 0.05 },
];

const FUSION_THRESHOLDS = [55, 60, 65, 70, 75, 80];

type TradeTab = "digits" | "accumulators";

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    authorized: "bg-emerald-400",
    connected: "bg-yellow-400",
    connecting: "bg-yellow-400 animate-pulse",
    error: "bg-red-400",
    disconnected: "bg-zinc-500",
  };
  return <span className={`inline-block w-2 h-2 rounded-full ${colors[status] || "bg-zinc-500"}`} />;
}

function LastDigitDisplay({ quote }: { quote: number }) {
  const str = quote.toFixed(5);
  const last = str[str.length - 1];
  const rest = str.slice(0, -1);
  return (
    <span className="font-mono text-2xl font-bold">
      <span className="text-foreground">{rest}</span>
      <span className="text-primary text-3xl ml-0.5 tabular-nums">{last}</span>
    </span>
  );
}

function ConfidenceGauge({ value, signal }: { value: number; signal: string }) {
  const color = signal === "EVEN" ? "#22d3ee" : signal === "ODD" ? "#a78bfa" : "#52525b";
  const label = signal === "EVEN" ? "EVEN" : signal === "ODD" ? "ODD" : "HOLD";
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = (value / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="96" height="96" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
        <motion.circle
          cx="48" cy="48" r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${circ}`}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ - dash }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          transform="rotate(-90 48 48)"
          style={{ filter: `drop-shadow(0 0 6px ${color}60)` }}
        />
        <text x="48" y="44" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold" fontFamily="monospace">{value}%</text>
        <text x="48" y="58" textAnchor="middle" fill={color} fontSize="9" fontWeight="bold" fontFamily="monospace">{label}</text>
      </svg>
    </div>
  );
}

function ConfidenceBar({ value, signal }: { value: number; signal: string }) {
  const color = signal === "EVEN"
    ? "bg-cyan-400"
    : signal === "ODD"
    ? "bg-violet-400"
    : "bg-zinc-500";
  return (
    <div className="w-full h-2 bg-secondary/60 rounded-full overflow-hidden">
      <motion.div
        className={`h-full rounded-full ${color}`}
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      />
    </div>
  );
}

function SignalBadge({ signal, confidence }: { signal: string; confidence: number }) {
  if (signal === "NEUTRAL" || confidence < 25) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800/60 border border-zinc-700/40 text-zinc-400 text-xs font-bold">
        <Minus className="w-3.5 h-3.5" /> HOLD
      </span>
    );
  }
  if (signal === "EVEN") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-xs font-bold">
        <ArrowUp className="w-3.5 h-3.5" /> BUY EVEN
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/15 border border-violet-500/30 text-violet-400 text-xs font-bold">
      <ArrowDown className="w-3.5 h-3.5" /> BUY ODD
    </span>
  );
}

export default function DerivPage() {
  const deriv = useDerivWS();
  const [activeTab, setActiveTab] = useState<TradeTab>("digits");

  // Digits state
  const [digitSymbol, setDigitSymbol] = useState("R_10");
  const [digitType, setDigitType] = useState("DIGITEVEN");
  const [digitBarrier, setDigitBarrier] = useState("5");
  const [digitStake, setDigitStake] = useState("1");

  // Accumulators state
  const [accumSymbol, setAccumSymbol] = useState("1HZ10V");
  const [accumGrowth, setAccumGrowth] = useState(0.03);
  const [accumStake, setAccumStake] = useState("10");

  // Fusion mode
  const [fusionEnabled, setFusionEnabled] = useState(false);
  const [fusionThreshold, setFusionThreshold] = useState(65);
  const [fusionBuying, setFusionBuying] = useState(false);
  const [fusionStake, setFusionStake] = useState("1");

  // N-trades runner
  const [tradeCount, setTradeCount] = useState(5);
  const [tradesRunning, setTradesRunning] = useState(false);
  const [tradesCompleted, setTradesCompleted] = useState(0);
  const [tradesTotal, setTradesTotal] = useState(0);
  const [tradeResults, setTradeResults] = useState<{ won: number; lost: number; pnl: number }>({ won: 0, lost: 0, pnl: 0 });
  const stopTradesRef = useRef(false);

  const [proposal, setProposal] = useState<{ ask_price: number; payout: number } | null>(null);
  const [loadingProposal, setLoadingProposal] = useState(false);
  const [buying, setBuying] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  // --- Auto Bot ---
  const [botEnabled, setBotEnabled] = useState(false);
  const [botMinConf, setBotMinConf] = useState(40);
  const [botStake, setBotStake] = useState("1");
  const [botContractMode, setBotContractMode] = useState<"signal" | "DIGITEVEN" | "DIGITODD">("signal");
  const [botMaxTrades, setBotMaxTrades] = useState(20);
  const [botCount, setBotCount] = useState(0);
  type BotLogEntry = { id: number; type: string; time: string; status: "pending" | "placed" | "error" };
  const [botLog, setBotLog] = useState<BotLogEntry[]>([]);
  const botFiringRef = useRef(false);
  const botEnabledRef = useRef(false);

  // --- Dual Trade ---
  const [dualBarrier, setDualBarrier] = useState("4");
  const [dualStake, setDualStake] = useState("1");
  const [dualBuying, setDualBuying] = useState(false);
  const [dualAutoEnabled, setDualAutoEnabled] = useState(false);
  const [dualResults, setDualResults] = useState({ rounds: 0, pnl: 0 });
  const dualFiringRef = useRef(false);
  const dualAutoRef = useRef(false);

  // --- Accumulator Steady Mode ---
  const [steadyEnabled, setSteadyEnabled] = useState(false);
  const [steadyThreshold, setSteadyThreshold] = useState(65);
  const [steadyTakeProfit, setSteadyTakeProfit] = useState(10);
  const [steadiness, setSteadiness] = useState(0);
  const accumQuotesRef = useRef<number[]>([]);
  const steadyFiringRef = useRef(false);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Signal engine
  const history = deriv.tickHistory[digitSymbol] || [];
  const signal = useDigitSignal(history, fusionThreshold);

  // Subscribe ticks
  useEffect(() => {
    if (deriv.status !== "authorized") return;
    deriv.subscribeTicks(digitSymbol);
  }, [deriv.status, digitSymbol]);

  useEffect(() => {
    if (deriv.status !== "authorized") return;
    deriv.subscribeTicks(accumSymbol);
  }, [deriv.status, accumSymbol]);

  // Auto-fetch proposal for digits (debounced 350ms)
  useEffect(() => {
    if (deriv.status !== "authorized" || activeTab !== "digits") return;
    const needsBarrier = ["DIGITMATCH", "DIGITOVER", "DIGITUNDER", "DIGITDIFF"].includes(digitType);
    setLoadingProposal(true);
    setProposal(null);
    const timer = setTimeout(() => {
      const params: Record<string, unknown> = {
        amount: parseFloat(digitStake) || 1,
        basis: "stake",
        contract_type: digitType,
        currency: deriv.balance?.currency || "USD",
        duration: 1,
        duration_unit: "t",
        symbol: digitSymbol,
      };
      if (needsBarrier) params.barrier = digitBarrier;
      deriv.getProposal(params)
        .then(p => setProposal({ ask_price: p.ask_price, payout: p.payout }))
        .catch(() => setProposal(null))
        .finally(() => setLoadingProposal(false));
    }, 350);
    return () => clearTimeout(timer);
  }, [deriv.status, activeTab, digitSymbol, digitType, digitBarrier, digitStake]);

  // Auto-fetch proposal for accumulators (debounced 350ms)
  useEffect(() => {
    if (deriv.status !== "authorized" || activeTab !== "accumulators") return;
    setLoadingProposal(true);
    setProposal(null);
    const timer = setTimeout(() => {
      const params: Record<string, unknown> = {
        amount: parseFloat(accumStake) || 10,
        basis: "stake",
        contract_type: "ACCU",
        currency: deriv.balance?.currency || "USD",
        growth_rate: accumGrowth,
        symbol: accumSymbol,
      };
      deriv.getProposal(params)
        .then(p => setProposal({ ask_price: p.ask_price, payout: p.payout }))
        .catch(() => setProposal(null))
        .finally(() => setLoadingProposal(false));
    }, 350);
    return () => clearTimeout(timer);
  }, [deriv.status, activeTab, accumSymbol, accumGrowth, accumStake]);

  // Auto-recommend digit type based on signal
  useEffect(() => {
    if (signal.signal === "EVEN" && signal.strength !== "none") setDigitType("DIGITEVEN");
    else if (signal.signal === "ODD" && signal.strength !== "none") setDigitType("DIGITODD");
  }, [signal.signal, signal.strength]);

  const handleBuyDigit = async () => {
    setBuying(true);
    const needsBarrier = ["DIGITMATCH", "DIGITOVER", "DIGITUNDER", "DIGITDIFF"].includes(digitType);
    const params: Record<string, unknown> = {
      amount: parseFloat(digitStake) || 1,
      basis: "stake",
      contract_type: digitType,
      currency: deriv.balance?.currency || "USD",
      duration: 1,
      duration_unit: "t",
      symbol: digitSymbol,
    };
    if (needsBarrier) params.barrier = digitBarrier;
    try {
      const result = await deriv.buyContract(params, parseFloat(digitStake) || 1);
      showToast(`Digit contract #${result.contract_id} purchased for $${result.buy_price.toFixed(2)}`);
    } catch (e) {
      showToast(String(e), "error");
    } finally {
      setBuying(false);
    }
  };

  const handleBuyAccum = async () => {
    setBuying(true);
    const params: Record<string, unknown> = {
      amount: parseFloat(accumStake) || 10,
      basis: "stake",
      contract_type: "ACCU",
      currency: deriv.balance?.currency || "USD",
      growth_rate: accumGrowth,
      symbol: accumSymbol,
    };
    try {
      const result = await deriv.buyContract(params, parseFloat(accumStake) || 10);
      showToast(`Accumulator #${result.contract_id} started at $${result.buy_price.toFixed(2)}`);
    } catch (e) {
      showToast(String(e), "error");
    } finally {
      setBuying(false);
    }
  };

  // Fusion: buy both EVEN and ODD simultaneously
  const handleFusionTrade = useCallback(async () => {
    if (!signal.fusionReady || fusionBuying) return;
    setFusionBuying(true);
    const stake = parseFloat(fusionStake) || 1;
    const baseParams = {
      basis: "stake",
      currency: deriv.balance?.currency || "USD",
      duration: 1,
      duration_unit: "t",
      symbol: digitSymbol,
    };
    try {
      const [even, odd] = await Promise.all([
        deriv.buyContract({ ...baseParams, amount: stake, contract_type: "DIGITEVEN" }, stake),
        deriv.buyContract({ ...baseParams, amount: stake, contract_type: "DIGITODD" }, stake),
      ]);
      showToast(`Fusion trade placed — EVEN #${even.contract_id} + ODD #${odd.contract_id}`);
    } catch (e) {
      showToast(`Fusion failed: ${String(e)}`, "error");
    } finally {
      setFusionBuying(false);
    }
  }, [signal.fusionReady, fusionBuying, fusionStake, digitSymbol, deriv]);

  // Run N trades sequentially — each trade waits for its own settlement
  const handleRunNTrades = useCallback(async () => {
    if (tradesRunning) return;
    const n = Math.max(1, Math.min(50, tradeCount));
    const stake = parseFloat(digitStake) || 1;
    const needsBarrier = ["DIGITMATCH", "DIGITOVER", "DIGITUNDER", "DIGITDIFF"].includes(digitType);
    stopTradesRef.current = false;
    setTradesRunning(true);
    setTradesCompleted(0);
    setTradesTotal(n);

    let won = 0, lost = 0, pnl = 0;

    for (let i = 0; i < n; i++) {
      if (stopTradesRef.current) break;
      const params: Record<string, unknown> = {
        amount: stake,
        basis: "stake",
        contract_type: digitType,
        currency: deriv.balance?.currency || "USD",
        duration: 1,
        duration_unit: "t",
        symbol: digitSymbol,
      };
      if (needsBarrier) params.barrier = digitBarrier;
      try {
        await deriv.buyContract(params, stake);
        // Digit contracts settle in 1 tick (~2s on R_10). Wait 3.5s to allow settlement + POC callback.
        await new Promise(res => setTimeout(res, 3500));
      } catch (e) {
        showToast(`Trade ${i + 1} failed: ${String(e)}`, "error");
        await new Promise(res => setTimeout(res, 500));
      }
      setTradesCompleted(i + 1);
    }

    // Read the most recent n trades settled during this session
    setTradeResults(prev => {
      const fresh = deriv.recentTrades.slice(0, n);
      fresh.forEach(t => {
        if (t.status === "won") { won++; pnl += t.profit || 0; }
        else { lost++; pnl += t.profit || 0; }
      });
      void prev;
      return { won, lost, pnl };
    });

    setTradesRunning(false);
    showToast(`Run complete — ${won}W / ${lost}L  P&L: ${pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}`);
  }, [tradesRunning, tradeCount, digitType, digitStake, digitBarrier, digitSymbol, deriv]);

  // Smart Differs — auto-trade DIGITDIFF on the coldest (least frequent) digit
  const handleSmartDiffers = useCallback(async () => {
    if (signal.coldDigit === null || signal.sampleSize < 5) {
      showToast("Not enough tick data yet — wait for more ticks", "error");
      return;
    }
    setBuying(true);
    const stake = parseFloat(digitStake) || 1;
    const coldDigit = String(signal.coldDigit);
    const params: Record<string, unknown> = {
      amount: stake,
      basis: "stake",
      contract_type: "DIGITDIFF",
      currency: deriv.balance?.currency || "USD",
      duration: 1,
      duration_unit: "t",
      symbol: digitSymbol,
      barrier: coldDigit,
    };
    try {
      const result = await deriv.buyContract(params, stake);
      showToast(`Smart Differs placed on digit ${coldDigit} — contract #${result.contract_id}`);
      setDigitType("DIGITDIFF");
      setDigitBarrier(coldDigit);
    } catch (e) {
      showToast(String(e), "error");
    } finally {
      setBuying(false);
    }
  }, [signal.coldDigit, signal.sampleSize, digitStake, digitSymbol, deriv]);

  const handleSell = async (contractId: number) => {
    try {
      await deriv.sellContract(contractId);
      showToast("Contract sold successfully");
    } catch (e) {
      showToast(String(e), "error");
    }
  };

  // ── Auto Bot logic ──────────────────────────────────────────────────
  const botCountRef = useRef(0);
  useEffect(() => { botEnabledRef.current = botEnabled; }, [botEnabled]);
  useEffect(() => { botCountRef.current = botCount; }, [botCount]);

  useEffect(() => {
    if (!botEnabled || botFiringRef.current) return;
    if (deriv.status !== "authorized") return;
    if (signal.confidence < botMinConf || signal.signal === "NEUTRAL") return;
    if (botCountRef.current >= botMaxTrades) {
      setBotEnabled(false);
      showToast(`Bot stopped — reached ${botMaxTrades} trades limit`);
      return;
    }
    const contractType =
      botContractMode === "signal"
        ? signal.signal === "EVEN" ? "DIGITEVEN" : "DIGITODD"
        : botContractMode;
    botFiringRef.current = true;
    const stake = parseFloat(botStake) || 1;
    const entry: BotLogEntry = {
      id: Date.now(),
      type: contractType,
      time: new Date().toLocaleTimeString(),
      status: "pending",
    };
    setBotLog(prev => [entry, ...prev].slice(0, 20));
    deriv.buyContract({
      amount: stake, basis: "stake", contract_type: contractType,
      currency: deriv.balance?.currency || "USD",
      duration: 1, duration_unit: "t", symbol: digitSymbol,
    }, stake)
      .then(r => {
        setBotLog(prev => prev.map(l =>
          l.id === entry.id ? { ...l, status: "placed", type: `${contractType} #${r.contract_id}` } : l
        ));
        setBotCount(c => c + 1);
      })
      .catch(err => {
        setBotLog(prev => prev.map(l =>
          l.id === entry.id ? { ...l, status: "error", type: `Error: ${String(err).slice(0, 30)}` } : l
        ));
      })
      .finally(() => {
        setTimeout(() => { if (botEnabledRef.current) botFiringRef.current = false; }, 3500);
      });
  }, [botEnabled, signal.confidence, signal.signal]);

  // ── Dual Trade handlers ──────────────────────────────────────────────
  const handleDualTrade = useCallback(async () => {
    if (dualBuying) return;
    setDualBuying(true);
    const stake = parseFloat(dualStake) || 1;
    const base = {
      basis: "stake",
      currency: deriv.balance?.currency || "USD",
      duration: 1,
      duration_unit: "t",
      symbol: digitSymbol,
      barrier: dualBarrier,
    };
    try {
      const [over, under] = await Promise.all([
        deriv.buyContract({ ...base, amount: stake, contract_type: "DIGITOVER" }, stake),
        deriv.buyContract({ ...base, amount: stake, contract_type: "DIGITUNDER" }, stake),
      ]);
      showToast(`Dual placed — OVER #${over.contract_id} + UNDER #${under.contract_id}`);
      setDualResults(prev => ({ rounds: prev.rounds + 1, pnl: prev.pnl }));
    } catch (e) {
      showToast(`Dual trade failed: ${String(e)}`, "error");
    } finally {
      setDualBuying(false);
    }
  }, [dualBuying, dualStake, dualBarrier, digitSymbol, deriv]);

  // Dual Auto — fires on a 5-second interval when enabled (not on every tick)
  useEffect(() => { dualAutoRef.current = dualAutoEnabled; }, [dualAutoEnabled]);
  useEffect(() => {
    if (!dualAutoEnabled || deriv.status !== "authorized") return;
    if (signal.sampleSize < 10) return;

    const intervalId = setInterval(() => {
      if (dualFiringRef.current) return;
      dualFiringRef.current = true;
      const stake = parseFloat(dualStake) || 1;
      const base = {
        basis: "stake",
        currency: deriv.balance?.currency || "USD",
        duration: 1, duration_unit: "t",
        symbol: digitSymbol, barrier: dualBarrier,
      };
      Promise.all([
        deriv.buyContract({ ...base, amount: stake, contract_type: "DIGITOVER" }, stake),
        deriv.buyContract({ ...base, amount: stake, contract_type: "DIGITUNDER" }, stake),
      ])
        .then(() => setDualResults(prev => ({ rounds: prev.rounds + 1, pnl: prev.pnl })))
        .catch(e => showToast(`Dual auto error: ${String(e)}`, "error"))
        .finally(() => { setTimeout(() => { dualFiringRef.current = false; }, 1000); });
    }, 5000);

    return () => clearInterval(intervalId);
  }, [dualAutoEnabled, deriv.status, signal.sampleSize, dualStake, dualBarrier, digitSymbol]);

  // ── Accumulator Steadiness ───────────────────────────────────────────
  useEffect(() => {
    const tick = deriv.ticks[accumSymbol];
    if (!tick) return;
    accumQuotesRef.current = [...accumQuotesRef.current, tick.quote].slice(-30);
    const quotes = accumQuotesRef.current;
    if (quotes.length < 5) { setSteadiness(0); return; }
    const changes: number[] = [];
    for (let i = 1; i < quotes.length; i++) {
      changes.push(Math.abs((quotes[i] - quotes[i - 1]) / quotes[i - 1]) * 10000);
    }
    const avg = changes.reduce((a, b) => a + b, 0) / changes.length;
    // avg < 0.5 bps = very steady (100%), avg > 5 bps = volatile (0%)
    const s = Math.max(0, Math.min(100, Math.round((1 - avg / 5) * 100)));
    setSteadiness(s);
  }, [deriv.ticks[accumSymbol]]);

  useEffect(() => {
    if (!steadyEnabled || steadyFiringRef.current || deriv.status !== "authorized") return;
    if (steadiness < steadyThreshold) return;
    steadyFiringRef.current = true;
    const stake = parseFloat(accumStake) || 10;
    deriv.buyContract({
      amount: stake, basis: "stake", contract_type: "ACCU",
      currency: deriv.balance?.currency || "USD",
      growth_rate: accumGrowth, symbol: accumSymbol,
    }, stake)
      .then(r => showToast(`Steady Bot: Accumulator #${r.contract_id} started`))
      .catch(e => showToast(`Steady Bot error: ${String(e)}`, "error"))
      .finally(() => { setTimeout(() => { steadyFiringRef.current = false; }, 8000); });
  }, [steadyEnabled, steadiness, steadyThreshold]);

  // ── Derived values ───────────────────────────────────────────────────
  const currentTick = activeTab === "digits" ? deriv.ticks[digitSymbol] : deriv.ticks[accumSymbol];
  const needsBarrier = ["DIGITMATCH", "DIGITOVER", "DIGITUNDER", "DIGITDIFF"].includes(digitType);

  const demoAccount = deriv.accounts.find(a => a.is_virtual === 1);
  const realAccount = deriv.accounts.find(a => a.is_virtual === 0);
  const isDemo = deriv.balance?.is_virtual;

  const totalPnl = deriv.recentTrades.reduce((sum, t) => sum + (t.profit || 0), 0);
  const winCount = deriv.recentTrades.filter(t => t.status === "won").length;
  const winRate = deriv.recentTrades.length > 0 ? Math.round((winCount / deriv.recentTrades.length) * 100) : 0;

  return (
    <Layout>
      <div className="space-y-5 max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground flex items-center gap-3">
              <Zap className="w-8 h-8 text-primary" />
              Deriv Trading
            </h1>
            <p className="text-muted-foreground mt-0.5">AI-powered Digits &amp; Accumulators</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Demo / Real Toggle */}
            {deriv.status === "authorized" && (
              <div className="flex items-center gap-1 p-1 bg-secondary/40 border border-border/30 rounded-xl">
                <button
                  onClick={deriv.switchToDemo}
                  title={deriv.hasDemoToken() ? "Switch to Demo account" : "Add DERIV_DEMO_TOKEN secret to enable"}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all
                    ${isDemo ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                      : deriv.hasDemoToken() ? "text-muted-foreground hover:text-foreground hover:bg-yellow-500/10"
                      : "text-zinc-600 cursor-not-allowed"}`}
                >
                  DEMO
                </button>
                <button
                  onClick={deriv.switchToReal}
                  title={deriv.hasRealToken() ? "Switch to Real account" : "Add DERIV_API_TOKEN secret to enable"}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all
                    ${!isDemo ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : deriv.hasRealToken() ? "text-muted-foreground hover:text-foreground hover:bg-emerald-500/10"
                      : "text-zinc-600 cursor-not-allowed"}`}
                >
                  REAL
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 px-3 py-2 bg-secondary/50 border border-border/50 rounded-xl text-sm">
              <StatusDot status={deriv.status} />
              <span className="capitalize font-medium">{deriv.status}</span>
              {deriv.balance?.is_virtual && (
                <Badge className="text-[10px] h-4 px-1.5 bg-yellow-500/20 text-yellow-400 border-yellow-500/30">DEMO</Badge>
              )}
            </div>

            {(deriv.status === "disconnected" || deriv.status === "error") ? (
              <Button size="sm" onClick={deriv.connect} variant="outline" className="gap-2 border-white/10">
                <Wifi className="w-4 h-4" /> Connect
              </Button>
            ) : deriv.status === "authorized" ? (
              <Button size="sm" onClick={deriv.disconnect} variant="ghost" className="gap-2 text-muted-foreground">
                <WifiOff className="w-4 h-4" /> Disconnect
              </Button>
            ) : null}
          </div>
        </div>

        {/* Error Banner */}
        {deriv.error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 p-4 bg-destructive/10 border border-destructive/30 rounded-xl text-destructive text-sm"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{deriv.error}</span>
          </motion.div>
        )}

        {/* Stats Row */}
        {deriv.status === "authorized" && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="glass-card p-4 rounded-2xl border border-border/30">
              <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">Balance</p>
              <p className="text-xl font-display font-bold text-foreground">
                {deriv.balance?.currency} {deriv.balance?.balance?.toFixed(2) ?? "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{deriv.balance?.loginid}</p>
            </div>
            <div className="glass-card p-4 rounded-2xl border border-border/30">
              <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">Open</p>
              <p className="text-xl font-display font-bold text-foreground">{deriv.openContracts.length}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Active contracts</p>
            </div>
            <div className="glass-card p-4 rounded-2xl border border-border/30">
              <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">Win Rate</p>
              <p className={`text-xl font-display font-bold ${winRate >= 50 ? "text-emerald-400" : "text-red-400"}`}>{winRate}%</p>
              <p className="text-xs text-muted-foreground mt-0.5">{winCount}/{deriv.recentTrades.length} trades</p>
            </div>
            <div className="glass-card p-4 rounded-2xl border border-border/30">
              <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">Session P&amp;L</p>
              <p className={`text-xl font-display font-bold ${totalPnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {totalPnl >= 0 ? "+" : ""}{totalPnl.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{deriv.balance?.currency}</p>
            </div>
          </div>
        )}

        {/* Not connected */}
        {deriv.status !== "authorized" && !deriv.error && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 border border-primary/20">
              {deriv.status === "connecting"
                ? <RefreshCw className="w-8 h-8 text-primary animate-spin" />
                : <Wifi className="w-8 h-8 text-muted-foreground" />}
            </div>
            <h3 className="text-lg font-display font-bold text-foreground mb-1">
              {deriv.status === "connecting" ? "Connecting to Deriv..." : "Not connected to Deriv"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              {deriv.status === "connecting"
                ? "Establishing WebSocket connection and authorizing..."
                : "Add your DERIV_API_TOKEN secret then click Connect."}
            </p>
          </div>
        )}

        {deriv.status === "authorized" && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

            {/* LEFT: Trade Panel */}
            <div className="xl:col-span-1 space-y-4">

              {/* Tab selector */}
              <div className="flex gap-1 bg-secondary/40 p-1 rounded-xl border border-border/30">
                {(["digits", "accumulators"] as TradeTab[]).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-semibold transition-all capitalize
                      ${activeTab === tab ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Live tick */}
              {currentTick && (
                <div className="glass-card p-4 rounded-2xl border border-border/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground font-mono uppercase">{currentTick.symbol}</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                  <LastDigitDisplay quote={currentTick.quote} />
                  <p className="text-xs text-muted-foreground mt-1">{history.length} ticks collected</p>
                </div>
              )}

              {/* AI Signal Panel — only on digits tab */}
              {activeTab === "digits" && (
                <div className="glass-card p-4 rounded-2xl border border-border/30 space-y-4">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-foreground flex items-center gap-2 text-sm">
                      <Sparkles className="w-4 h-4 text-primary" /> AI Signal
                    </h3>
                    <SignalBadge signal={signal.signal} confidence={signal.confidence} />
                  </div>

                  {/* Confidence Gauge + Even/Odd */}
                  <div className="flex items-center gap-3">
                    <ConfidenceGauge value={signal.confidence} signal={signal.signal} />
                    <div className="flex-1 space-y-2">
                      <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-2.5 text-center">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Even</p>
                        <p className="text-lg font-mono font-bold text-cyan-400">{signal.evenPct.toFixed(1)}%</p>
                        <p className="text-[10px] text-muted-foreground">{signal.evenCount} ticks</p>
                      </div>
                      <div className="bg-violet-500/10 border border-violet-500/20 rounded-xl p-2.5 text-center">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Odd</p>
                        <p className="text-lg font-mono font-bold text-violet-400">{signal.oddPct.toFixed(1)}%</p>
                        <p className="text-[10px] text-muted-foreground">{signal.oddCount} ticks</p>
                      </div>
                    </div>
                  </div>

                  {/* Digit frequency grid */}
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-2">
                      Last-digit distribution ({signal.sampleSize} ticks)
                    </p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {signal.digitFreq.map(df => {
                        const intensity = Math.min(1, df.pct / 20);
                        const isHot = df.digit === signal.hotDigit;
                        const isCold = df.digit === signal.coldDigit;
                        const bg = df.isEven
                          ? `rgba(34,211,238,${0.08 + intensity * 0.22})`
                          : `rgba(167,139,250,${0.08 + intensity * 0.22})`;
                        const border = isHot
                          ? "border-orange-400/60"
                          : isCold
                          ? "border-sky-500/40"
                          : df.isEven
                          ? "border-cyan-500/20"
                          : "border-violet-500/20";
                        return (
                          <div
                            key={df.digit}
                            className={`relative rounded-xl border ${border} flex flex-col items-center justify-center py-2 transition-all`}
                            style={{ background: bg }}
                          >
                            {isHot && (
                              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-orange-400 shadow-[0_0_6px_rgba(251,146,60,0.8)]" />
                            )}
                            {isCold && !isHot && (
                              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-sky-400" />
                            )}
                            <span className={`text-base font-mono font-bold ${df.isEven ? "text-cyan-300" : "text-violet-300"}`}>
                              {df.digit}
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground mt-0.5">
                              {df.pct.toFixed(0)}%
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-orange-400 inline-block" /> Hottest</span>
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-sky-400 inline-block" /> Coldest</span>
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-cyan-400 inline-block" /> Even</span>
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-violet-400 inline-block" /> Odd</span>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground bg-secondary/30 rounded-lg p-2 leading-relaxed">
                    {signal.recommendation}
                  </p>
                </div>
              )}

              {/* Digits form */}
              {activeTab === "digits" && (
                <div className="glass-card p-5 rounded-2xl border border-border/30 space-y-4">
                  <h3 className="font-display font-bold text-foreground">Digits Contract</h3>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Symbol</Label>
                    <select
                      value={digitSymbol}
                      onChange={e => setDigitSymbol(e.target.value)}
                      className="w-full bg-secondary/50 border border-border/50 rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary/40"
                    >
                      {DIGIT_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs text-muted-foreground">Contract Type</Label>
                      {signal.signal !== "NEUTRAL" && signal.confidence >= 25 && (
                        <span className="text-[10px] text-primary font-semibold">AI recommends {signal.signal === "EVEN" ? "DIGITEVEN" : "DIGITODD"}</span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {DIGIT_TYPES.map(dt => {
                        const isRecommended =
                          (signal.signal === "EVEN" && dt.value === "DIGITEVEN" && signal.confidence >= 25) ||
                          (signal.signal === "ODD" && dt.value === "DIGITODD" && signal.confidence >= 25);
                        return (
                          <button
                            key={dt.value}
                            onClick={() => setDigitType(dt.value)}
                            className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all text-center relative
                              ${digitType === dt.value
                                ? "bg-primary/20 border-primary/50 text-primary"
                                : "border-border/30 text-muted-foreground hover:border-border"}
                              ${isRecommended ? "ring-1 ring-primary/40" : ""}`}
                          >
                            {dt.label}
                            {isRecommended && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-primary animate-pulse" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {needsBarrier && (
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Digit ({DIGIT_TYPES.find(d => d.value === digitType)?.desc} this value)
                      </Label>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => {
                          const freq = signal.digitFreq[d];
                          const isHot = d === signal.hotDigit;
                          return (
                            <button
                              key={d}
                              onClick={() => setDigitBarrier(String(d))}
                              className={`py-2 rounded-lg text-sm font-mono font-bold border transition-all relative
                                ${digitBarrier === String(d)
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "border-border/30 text-muted-foreground hover:border-primary/40"}`}
                            >
                              {d}
                              {isHot && <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-orange-400" />}
                              {freq && (
                                <span className="absolute bottom-0.5 left-0 right-0 text-[7px] text-muted-foreground font-normal text-center">
                                  {freq.pct.toFixed(0)}%
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Stake ({deriv.balance?.currency})</Label>
                    <Input
                      type="number"
                      min="0.35"
                      step="0.5"
                      value={digitStake}
                      onChange={e => setDigitStake(e.target.value)}
                      className="bg-secondary/50 border-border/50 focus-visible:ring-primary/30 font-mono"
                    />
                  </div>

                  <div className="bg-secondary/40 rounded-xl p-3 border border-border/20 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Potential payout</span>
                      {loadingProposal ? <Skeleton className="w-16 h-4" /> :
                        <span className="font-mono text-emerald-400 font-bold">
                          {proposal ? `${deriv.balance?.currency} ${proposal.payout.toFixed(2)}` : "—"}
                        </span>}
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Ask price</span>
                      {loadingProposal ? <Skeleton className="w-12 h-4" /> :
                        <span className="font-mono text-foreground">
                          {proposal ? `${deriv.balance?.currency} ${proposal.ask_price.toFixed(2)}` : "—"}
                        </span>}
                    </div>
                  </div>

                  <Button
                    onClick={handleBuyDigit}
                    disabled={buying || loadingProposal || !proposal}
                    className="w-full h-11 font-bold text-sm bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
                  >
                    {buying ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                    {buying ? "Placing..." : `Place ${digitType.replace("DIGIT", "")} Trade`}
                  </Button>

                  {/* Smart Differs */}
                  <div className="pt-1 border-t border-border/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-muted-foreground font-medium">Smart Differs</span>
                      {signal.coldDigit !== null && signal.sampleSize >= 5 && (
                        <span className="text-[10px] font-mono text-orange-400 bg-orange-500/10 border border-orange-500/20 px-1.5 py-0.5 rounded">
                          coldest: {signal.coldDigit} ({signal.digitFreq[signal.coldDigit]?.pct.toFixed(0)}%)
                        </span>
                      )}
                    </div>
                    <Button
                      onClick={handleSmartDiffers}
                      disabled={buying || signal.coldDigit === null || signal.sampleSize < 5}
                      variant="outline"
                      className="w-full h-10 font-bold text-xs gap-2 border-orange-500/30 text-orange-400 hover:bg-orange-500/10 hover:border-orange-500/50 disabled:opacity-40"
                    >
                      <Target className="w-4 h-4" />
                      {signal.coldDigit !== null && signal.sampleSize >= 5
                        ? `Auto Differs — avoid digit ${signal.coldDigit}`
                        : "Collecting data..."}
                    </Button>
                    <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
                      Trades DIFFERS on the least-frequent last digit
                    </p>
                  </div>
                </div>
              )}

              {/* N-Trades Runner */}
              {activeTab === "digits" && (
                <div className="glass-card p-4 rounded-2xl border border-border/30 space-y-3">
                  <div className="flex items-center gap-2">
                    <ListOrdered className="w-4 h-4 text-primary" />
                    <h3 className="font-display font-bold text-foreground text-sm">Run N Trades</h3>
                    {tradesRunning && (
                      <Badge className="text-[10px] h-4 px-1.5 bg-primary/20 text-primary border-primary/30 animate-pulse">
                        RUNNING
                      </Badge>
                    )}
                  </div>

                  {/* Trade count selector */}
                  <div className="flex items-center gap-2">
                    <Label className="text-xs text-muted-foreground w-16 flex-shrink-0">Trades</Label>
                    <div className="flex items-center gap-1 bg-secondary/50 border border-border/50 rounded-lg overflow-hidden">
                      <button
                        onClick={() => setTradeCount(v => Math.max(1, v - 1))}
                        disabled={tradesRunning}
                        className="px-2 py-2 hover:bg-white/5 text-muted-foreground disabled:opacity-40"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center font-mono font-bold text-foreground text-sm">{tradeCount}</span>
                      <button
                        onClick={() => setTradeCount(v => Math.min(50, v + 1))}
                        disabled={tradesRunning}
                        className="px-2 py-2 hover:bg-white/5 text-muted-foreground disabled:opacity-40"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex gap-1 ml-auto">
                      {[3, 5, 10, 20].map(n => (
                        <button
                          key={n}
                          onClick={() => setTradeCount(n)}
                          disabled={tradesRunning}
                          className={`px-2 py-1 rounded text-xs font-bold border transition-all disabled:opacity-40
                            ${tradeCount === n ? "bg-primary/20 border-primary/40 text-primary" : "border-border/30 text-muted-foreground hover:border-border"}`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Progress bar */}
                  {(tradesRunning || tradesCompleted > 0) && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{tradesRunning ? "Running..." : "Completed"}</span>
                        <span className="font-mono font-bold text-foreground">{tradesCompleted} / {tradesTotal}</span>
                      </div>
                      <div className="w-full h-2 bg-secondary/60 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-primary rounded-full"
                          animate={{ width: tradesTotal > 0 ? `${(tradesCompleted / tradesTotal) * 100}%` : "0%" }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                      {!tradesRunning && tradesCompleted > 0 && (
                        <div className="flex gap-3 text-xs pt-1">
                          <span className="text-emerald-400 font-bold">{tradeResults.won}W</span>
                          <span className="text-red-400 font-bold">{tradeResults.lost}L</span>
                          <span className={`font-mono font-bold ml-auto ${tradeResults.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                            {tradeResults.pnl >= 0 ? "+" : ""}{tradeResults.pnl.toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      onClick={handleRunNTrades}
                      disabled={tradesRunning || buying}
                      className="flex-1 h-10 font-bold text-sm gap-2 bg-primary/90 hover:bg-primary text-primary-foreground"
                    >
                      {tradesRunning
                        ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Running {tradesCompleted}/{tradesTotal}</>
                        : <><Play className="w-3.5 h-3.5" /> Run {tradeCount} Trades</>}
                    </Button>
                    {tradesRunning && (
                      <Button
                        onClick={() => { stopTradesRef.current = true; }}
                        variant="outline"
                        className="h-10 px-3 border-red-500/30 text-red-400 hover:bg-red-500/10"
                      >
                        <Square className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground text-center">
                    Runs the selected contract type {tradeCount} times sequentially · uses stake above
                  </p>
                </div>
              )}

              {/* ─── AUTO BOT ─────────────────────────────────────── */}
              {activeTab === "digits" && (
                <div className={`rounded-2xl border p-4 space-y-3 transition-all ${botEnabled ? "bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 border-emerald-500/30" : "glass-card border-border/30"}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bot className={`w-4 h-4 ${botEnabled ? "text-emerald-400" : "text-muted-foreground"}`} />
                      <h3 className={`font-display font-bold text-sm ${botEnabled ? "text-emerald-300" : "text-foreground"}`}>Auto Bot</h3>
                      {botEnabled && (
                        <Badge className="text-[10px] h-4 px-1.5 bg-emerald-500/20 text-emerald-400 border-emerald-500/30 animate-pulse">LIVE</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {botEnabled && <span className="text-xs font-mono text-muted-foreground">{botCount}/{botMaxTrades}</span>}
                      <button
                        onClick={() => { setBotEnabled(v => !v); if (!botEnabled) { setBotCount(0); setBotLog([]); botFiringRef.current = false; } }}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {botEnabled ? <ToggleRight className="w-7 h-7 text-emerald-400" /> : <ToggleLeft className="w-7 h-7" />}
                      </button>
                    </div>
                  </div>

                  {!botEnabled ? (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Automatically places trades when the AI signal confidence exceeds your threshold. Follows the signal direction or a fixed contract type.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {/* Signal status */}
                      <div className={`rounded-xl p-3 border text-xs space-y-1 ${signal.confidence >= botMinConf && signal.signal !== "NEUTRAL" ? "bg-emerald-500/10 border-emerald-500/30" : "bg-secondary/30 border-border/20"}`}>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Confidence</span>
                          <span className={`font-mono font-bold ${signal.confidence >= botMinConf ? "text-emerald-400" : "text-zinc-500"}`}>
                            {signal.confidence}% / {botMinConf}% min
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Next trade</span>
                          <span className={`font-bold ${signal.confidence >= botMinConf && signal.signal !== "NEUTRAL" ? "text-emerald-400" : "text-zinc-500"}`}>
                            {signal.confidence >= botMinConf && signal.signal !== "NEUTRAL" ? "READY" : "WAITING FOR SIGNAL"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Contract</span>
                          <span className="font-mono text-foreground">
                            {botContractMode === "signal" ? `AI → ${signal.signal}` : botContractMode.replace("DIGIT", "")}
                          </span>
                        </div>
                      </div>

                      {/* Activity log */}
                      {botLog.length > 0 && (
                        <div className="space-y-1 max-h-28 overflow-y-auto">
                          {botLog.map(entry => (
                            <div key={entry.id} className="flex items-center justify-between text-[10px] px-2 py-1 rounded-lg bg-secondary/30">
                              <span className="font-mono text-muted-foreground">{entry.time}</span>
                              <span className="font-bold text-foreground">{entry.type.replace("DIGIT", "")}</span>
                              <span className={entry.status === "placed" ? "text-emerald-400" : entry.status === "error" ? "text-red-400" : "text-yellow-400"}>
                                {entry.status === "placed" ? "✓ Placed" : entry.status === "error" ? "✗ Error" : "…"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Config (always visible) */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Min Confidence</Label>
                      <div className="flex items-center gap-1 bg-secondary/50 border border-border/50 rounded-lg overflow-hidden">
                        <button onClick={() => setBotMinConf(v => Math.max(25, v - 5))} disabled={botEnabled} className="px-2 py-2 hover:bg-white/5 disabled:opacity-40 text-muted-foreground"><ChevronDown className="w-3 h-3" /></button>
                        <span className="flex-1 text-center font-mono font-bold text-sm text-foreground">{botMinConf}%</span>
                        <button onClick={() => setBotMinConf(v => Math.min(90, v + 5))} disabled={botEnabled} className="px-2 py-2 hover:bg-white/5 disabled:opacity-40 text-muted-foreground"><ChevronUp className="w-3 h-3" /></button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Max Trades</Label>
                      <div className="flex items-center gap-1 bg-secondary/50 border border-border/50 rounded-lg overflow-hidden">
                        <button onClick={() => setBotMaxTrades(v => Math.max(1, v - 5))} disabled={botEnabled} className="px-2 py-2 hover:bg-white/5 disabled:opacity-40 text-muted-foreground"><ChevronDown className="w-3 h-3" /></button>
                        <span className="flex-1 text-center font-mono font-bold text-sm text-foreground">{botMaxTrades}</span>
                        <button onClick={() => setBotMaxTrades(v => Math.min(100, v + 5))} disabled={botEnabled} className="px-2 py-2 hover:bg-white/5 disabled:opacity-40 text-muted-foreground"><ChevronUp className="w-3 h-3" /></button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Stake ({deriv.balance?.currency})</Label>
                      <Input type="number" min="0.35" step="0.5" value={botStake} onChange={e => setBotStake(e.target.value)} disabled={botEnabled}
                        className="bg-secondary/50 border-border/50 focus-visible:ring-primary/30 font-mono h-9 text-sm" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Contract Mode</Label>
                      <select value={botContractMode} onChange={e => setBotContractMode(e.target.value as typeof botContractMode)} disabled={botEnabled}
                        className="w-full bg-secondary/50 border border-border/50 rounded-lg px-2 py-2 text-xs text-foreground outline-none h-9 disabled:opacity-50">
                        <option value="signal">Follow AI Signal</option>
                        <option value="DIGITEVEN">Always EVEN</option>
                        <option value="DIGITODD">Always ODD</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* ─── DUAL TRADE ───────────────────────────────────── */}
              {activeTab === "digits" && (
                <div className={`rounded-2xl border p-4 space-y-3 transition-all ${dualAutoEnabled ? "bg-gradient-to-br from-sky-500/10 to-indigo-500/10 border-sky-500/30" : "glass-card border-border/30"}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers className={`w-4 h-4 ${dualAutoEnabled ? "text-sky-400" : "text-muted-foreground"}`} />
                      <h3 className={`font-display font-bold text-sm ${dualAutoEnabled ? "text-sky-300" : "text-foreground"}`}>Dual Trade</h3>
                      {dualAutoEnabled && <Badge className="text-[10px] h-4 px-1.5 bg-sky-500/20 text-sky-400 border-sky-500/30 animate-pulse">AUTO</Badge>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground">Auto</span>
                      <button onClick={() => { setDualAutoEnabled(v => !v); dualFiringRef.current = false; }}>
                        {dualAutoEnabled ? <ToggleRight className="w-7 h-7 text-sky-400" /> : <ToggleLeft className="w-7 h-7 text-muted-foreground" />}
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Places <span className="text-sky-300 font-semibold">OVER</span> and <span className="text-indigo-300 font-semibold">UNDER</span> simultaneously on the same barrier. One side wins on every outcome except an exact digit match — hedges direction risk.
                  </p>

                  {/* Stats row */}
                  {dualResults.rounds > 0 && (
                    <div className="flex gap-3 text-xs bg-secondary/30 rounded-lg px-3 py-2 border border-border/20">
                      <span className="text-muted-foreground">Rounds:</span>
                      <span className="font-mono font-bold text-foreground">{dualResults.rounds}</span>
                      <span className="text-muted-foreground ml-auto">Total stakes:</span>
                      <span className="font-mono font-bold text-foreground">{(dualResults.rounds * parseFloat(dualStake || "1") * 2).toFixed(2)}</span>
                    </div>
                  )}

                  {/* Barrier selector */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs text-muted-foreground">Barrier Digit</Label>
                      <span className="text-[10px] text-muted-foreground">OVER {'>'} {dualBarrier} &amp; UNDER {'<'} {dualBarrier}</span>
                    </div>
                    <div className="grid grid-cols-10 gap-1">
                      {[0,1,2,3,4,5,6,7,8,9].map(d => {
                        const df = signal.digitFreq[d];
                        return (
                          <button key={d} onClick={() => setDualBarrier(String(d))}
                            className={`py-2.5 rounded-lg text-xs font-mono font-bold border transition-all relative
                              ${dualBarrier === String(d) ? "bg-sky-500/30 border-sky-500/60 text-sky-300" : "border-border/30 text-muted-foreground hover:border-sky-500/30"}`}>
                            {d}
                            {df && <span className="absolute bottom-0.5 left-0 right-0 text-[7px] text-muted-foreground text-center font-normal">{df.pct.toFixed(0)}%</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Stake per side ({deriv.balance?.currency})</Label>
                    <Input type="number" min="0.35" step="0.5" value={dualStake} onChange={e => setDualStake(e.target.value)}
                      className="bg-secondary/50 border-border/50 focus-visible:ring-primary/30 font-mono" />
                    <p className="text-[10px] text-muted-foreground">Total cost per round: <span className="font-mono text-foreground">{((parseFloat(dualStake)||1)*2).toFixed(2)} {deriv.balance?.currency}</span></p>
                  </div>

                  <Button onClick={handleDualTrade} disabled={dualBuying}
                    className="w-full h-11 font-bold text-sm gap-2 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white shadow-lg shadow-sky-500/20">
                    {dualBuying
                      ? <><RefreshCw className="w-4 h-4 animate-spin" /> Placing Dual...</>
                      : <><Layers className="w-4 h-4" /> Place Dual Trade</>}
                  </Button>
                </div>
              )}

              {/* Accumulators form */}
              {activeTab === "accumulators" && (
                <div className="glass-card p-5 rounded-2xl border border-border/30 space-y-4">
                  <h3 className="font-display font-bold text-foreground">Accumulator Contract</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Accumulates a fixed % profit per tick while the price stays within a boundary. Sell anytime.
                  </p>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Symbol</Label>
                    <select
                      value={accumSymbol}
                      onChange={e => setAccumSymbol(e.target.value)}
                      className="w-full bg-secondary/50 border border-border/50 rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary/40"
                    >
                      {ACCUMULATOR_SYMBOLS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Growth Rate per Tick</Label>
                    <div className="flex gap-2">
                      {GROWTH_RATES.map(g => (
                        <button
                          key={g.value}
                          onClick={() => setAccumGrowth(g.value)}
                          className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all
                            ${accumGrowth === g.value
                              ? "bg-primary/20 border-primary/50 text-primary"
                              : "border-border/30 text-muted-foreground hover:border-border"}`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Stake ({deriv.balance?.currency})</Label>
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      value={accumStake}
                      onChange={e => setAccumStake(e.target.value)}
                      className="bg-secondary/50 border-border/50 focus-visible:ring-primary/30 font-mono"
                    />
                  </div>
                  <div className="bg-secondary/40 rounded-xl p-3 border border-border/20 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Initial value</span>
                      {loadingProposal ? <Skeleton className="w-16 h-4" /> :
                        <span className="font-mono text-foreground">
                          {proposal ? `${deriv.balance?.currency} ${proposal.ask_price.toFixed(2)}` : "—"}
                        </span>}
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Growth per tick</span>
                      <span className="font-mono text-emerald-400 font-bold">{(accumGrowth * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                  <Button
                    onClick={handleBuyAccum}
                    disabled={buying || loadingProposal}
                    className="w-full h-11 font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-500 gap-2"
                  >
                    {buying ? <RefreshCw className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
                    {buying ? "Placing..." : "Start Accumulator"}
                  </Button>

                  {/* ── Steady Mode ── */}
                  <div className={`mt-1 pt-3 border-t border-border/20 rounded-b-2xl space-y-3 transition-all ${steadyEnabled ? "opacity-100" : ""}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Activity className={`w-4 h-4 ${steadyEnabled ? "text-teal-400" : "text-muted-foreground"}`} />
                        <span className={`text-sm font-bold ${steadyEnabled ? "text-teal-300" : "text-foreground"}`}>Steady Mode</span>
                        {steadyEnabled && <Badge className="text-[10px] h-4 px-1.5 bg-teal-500/20 text-teal-400 border-teal-500/30 animate-pulse">WATCHING</Badge>}
                      </div>
                      <button onClick={() => { setSteadyEnabled(v => !v); steadyFiringRef.current = false; }}>
                        {steadyEnabled ? <ToggleRight className="w-7 h-7 text-teal-400" /> : <ToggleLeft className="w-7 h-7 text-muted-foreground" />}
                      </button>
                    </div>

                    {!steadyEnabled
                      ? <p className="text-xs text-muted-foreground leading-relaxed">Auto-enters accumulator only when the market is sideways and steady — low volatility confirmed by tick analysis.</p>
                      : null}

                    {/* Steadiness meter */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Market Steadiness</span>
                        <span className={`font-mono font-bold ${steadiness >= steadyThreshold ? "text-teal-400" : steadiness >= 40 ? "text-yellow-400" : "text-red-400"}`}>
                          {steadiness}% {steadiness >= steadyThreshold ? "✓ STEADY" : steadiness >= 40 ? "MODERATE" : "VOLATILE"}
                        </span>
                      </div>
                      <div className="w-full h-3 bg-secondary/60 rounded-full overflow-hidden">
                        <motion.div
                          className={`h-full rounded-full transition-colors ${steadiness >= steadyThreshold ? "bg-teal-400" : steadiness >= 40 ? "bg-yellow-400" : "bg-red-400"}`}
                          animate={{ width: `${steadiness}%` }}
                          transition={{ duration: 0.4 }}
                        />
                      </div>
                      {/* Threshold marker */}
                      <div className="relative h-1">
                        <div className="absolute top-0 w-0.5 h-2 bg-white/40 -mt-0.5" style={{ left: `${steadyThreshold}%` }} />
                        <span className="absolute text-[9px] text-muted-foreground -translate-x-1/2 mt-1 font-mono" style={{ left: `${steadyThreshold}%` }}>{steadyThreshold}%</span>
                      </div>
                    </div>

                    {/* Threshold config */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Enter Threshold</Label>
                        <div className="flex items-center gap-1 bg-secondary/50 border border-border/50 rounded-lg overflow-hidden">
                          <button onClick={() => setSteadyThreshold(v => Math.max(20, v - 5))} className="px-2 py-2 hover:bg-white/5 text-muted-foreground"><ChevronDown className="w-3 h-3" /></button>
                          <span className="flex-1 text-center font-mono font-bold text-sm text-foreground">{steadyThreshold}%</span>
                          <button onClick={() => setSteadyThreshold(v => Math.min(95, v + 5))} className="px-2 py-2 hover:bg-white/5 text-muted-foreground"><ChevronUp className="w-3 h-3" /></button>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Take Profit (%)</Label>
                        <div className="flex items-center gap-1 bg-secondary/50 border border-border/50 rounded-lg overflow-hidden">
                          <button onClick={() => setSteadyTakeProfit(v => Math.max(1, v - 1))} className="px-2 py-2 hover:bg-white/5 text-muted-foreground"><ChevronDown className="w-3 h-3" /></button>
                          <span className="flex-1 text-center font-mono font-bold text-sm text-foreground">{steadyTakeProfit}%</span>
                          <button onClick={() => setSteadyTakeProfit(v => Math.min(50, v + 1))} className="px-2 py-2 hover:bg-white/5 text-muted-foreground"><ChevronUp className="w-3 h-3" /></button>
                        </div>
                      </div>
                    </div>

                    {steadyEnabled && (
                      <div className={`rounded-xl p-2.5 border text-xs ${steadiness >= steadyThreshold ? "bg-teal-500/10 border-teal-500/30" : "bg-secondary/30 border-border/20"}`}>
                        <span className="text-muted-foreground">Bot will auto-enter when steadiness ≥ {steadyThreshold}% &amp; sell target: +{steadyTakeProfit}%</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Fusion Mode — digits only */}
              {activeTab === "digits" && (
                <div className={`rounded-2xl border p-4 space-y-3 transition-all ${fusionEnabled ? "bg-gradient-to-br from-violet-500/10 to-cyan-500/10 border-violet-500/30" : "glass-card border-border/30"}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FlaskConical className={`w-4 h-4 ${fusionEnabled ? "text-violet-400" : "text-muted-foreground"}`} />
                      <h3 className={`font-display font-bold text-sm ${fusionEnabled ? "text-violet-300" : "text-foreground"}`}>
                        Fusion Mode
                      </h3>
                      {fusionEnabled && (
                        <Badge className="text-[10px] h-4 px-1.5 bg-violet-500/20 text-violet-400 border-violet-500/30">ACTIVE</Badge>
                      )}
                    </div>
                    <button onClick={() => setFusionEnabled(v => !v)} className="text-muted-foreground hover:text-foreground transition-colors">
                      {fusionEnabled
                        ? <ToggleRight className="w-6 h-6 text-violet-400" />
                        : <ToggleLeft className="w-6 h-6" />}
                    </button>
                  </div>

                  {!fusionEnabled ? (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Trades both EVEN and ODD simultaneously at peak confidence. One side always wins — minimises variance at high-confidence moments.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs text-violet-300/80 leading-relaxed">
                        Fires automatically when confidence ≥ threshold on <span className="font-bold">{digitSymbol}</span>. Each side costs the stake below.
                      </p>

                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Min Confidence Threshold</Label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {FUSION_THRESHOLDS.map(t => (
                            <button
                              key={t}
                              onClick={() => setFusionThreshold(t)}
                              className={`py-1.5 rounded-lg text-xs font-bold border transition-all
                                ${fusionThreshold === t
                                  ? "bg-violet-500/30 border-violet-500/50 text-violet-300"
                                  : "border-border/30 text-muted-foreground hover:border-violet-500/30"}`}
                            >
                              {t}%
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Stake per side ({deriv.balance?.currency})</Label>
                        <Input
                          type="number"
                          min="0.35"
                          step="0.5"
                          value={fusionStake}
                          onChange={e => setFusionStake(e.target.value)}
                          className="bg-secondary/50 border-violet-500/20 focus-visible:ring-violet-500/30 font-mono"
                        />
                      </div>

                      {/* Fusion status */}
                      <div className={`rounded-xl p-3 border text-xs space-y-1 ${signal.fusionReady ? "bg-violet-500/10 border-violet-500/30" : "bg-secondary/30 border-border/20"}`}>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Current confidence</span>
                          <span className={`font-mono font-bold ${signal.fusionReady ? "text-violet-300" : "text-muted-foreground"}`}>
                            {signal.confidence}% / {fusionThreshold}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Status</span>
                          <span className={`font-bold ${signal.fusionReady ? "text-emerald-400" : "text-zinc-500"}`}>
                            {signal.fusionReady ? "READY TO FIRE" : "WAITING FOR SIGNAL"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total cost per round</span>
                          <span className="font-mono text-foreground">{deriv.balance?.currency} {(parseFloat(fusionStake || "1") * 2).toFixed(2)}</span>
                        </div>
                      </div>

                      <Button
                        onClick={handleFusionTrade}
                        disabled={!signal.fusionReady || fusionBuying}
                        className={`w-full h-11 font-bold text-sm gap-2 transition-all ${signal.fusionReady
                          ? "bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white shadow-lg shadow-violet-500/20"
                          : "bg-secondary/50 text-muted-foreground cursor-not-allowed"}`}
                      >
                        {fusionBuying
                          ? <><RefreshCw className="w-4 h-4 animate-spin" /> Placing Fusion...</>
                          : <><Zap className="w-4 h-4" /> {signal.fusionReady ? "Fire Fusion Trade" : `Waiting (${signal.confidence}% / ${fusionThreshold}%)`}</>}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT: Open Contracts + History */}
            <div className="xl:col-span-2 space-y-5">

              {/* Open Contracts */}
              <div className="glass-card rounded-2xl border border-border/30 overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/20">
                  <h3 className="font-display font-bold text-foreground flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" /> Open Contracts
                  </h3>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="font-mono">{deriv.openContracts.length}</Badge>
                    <button
                      onClick={deriv.refreshPortfolio}
                      title="Refresh portfolio"
                      className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-white/5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-border/10">
                  {deriv.openContracts.length === 0 ? (
                    <p className="text-center text-muted-foreground text-sm py-8">No open contracts</p>
                  ) : (
                    <AnimatePresence>
                      {deriv.openContracts.map(c => {
                        const profitVal = c.profit || 0;
                        const isProfit = profitVal >= 0;
                        const canSell = c.contract_type === "ACCU" || c.contract_type.startsWith("DIGIT");
                        return (
                          <motion.div
                            key={c.contract_id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className="flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] group"
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold
                                ${isProfit ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
                                {c.contract_type === "ACCU" ? "AC" : c.contract_type.replace("DIGIT", "").slice(0, 2)}
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-foreground">
                                  {c.symbol}
                                  <span className="ml-2 text-[10px] font-mono text-muted-foreground">#{c.contract_id}</span>
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {c.contract_type === "ACCU"
                                    ? `Accumulator · ${((c.growth_rate || 0) * 100).toFixed(0)}% growth`
                                    : c.contract_type.replace("DIGIT", "Digit ")}
                                  {c.current_tick && c.tick_count
                                    ? ` · Tick ${c.current_tick}/${c.tick_count}`
                                    : ""}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                <p className="text-sm font-mono font-bold text-foreground">
                                  {deriv.balance?.currency} {(c.current_value || c.buy_price).toFixed(2)}
                                </p>
                                {c.profit !== undefined && (
                                  <p className={`text-xs font-mono font-bold ${isProfit ? "text-emerald-400" : "text-red-400"}`}>
                                    {isProfit ? "+" : ""}{c.profit.toFixed(2)}
                                    {c.profit_percentage !== undefined
                                      ? ` (${c.profit_percentage.toFixed(1)}%)`
                                      : ""}
                                  </p>
                                )}
                              </div>
                              {canSell && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleSell(c.contract_id)}
                                  className="h-8 text-xs border-red-500/30 text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-3 h-3 mr-1" /> Sell
                                </Button>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  )}
                </div>
              </div>

              {/* Trade History */}
              <div className="glass-card rounded-2xl border border-border/30 overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/20">
                  <div className="flex items-center gap-3">
                    <h3 className="font-display font-bold text-foreground flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-primary" /> Trade History
                    </h3>
                    <Badge variant="secondary" className="font-mono">{deriv.recentTrades.length}</Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    {/* Win/loss summary */}
                    {deriv.recentTrades.length > 0 && (
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className="text-emerald-400 font-bold">{winCount}W</span>
                        <span className="text-red-400 font-bold">{deriv.recentTrades.length - winCount}L</span>
                        <span className={`font-bold ${totalPnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                          {totalPnl >= 0 ? "+" : ""}{totalPnl.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <button
                      onClick={deriv.refreshPortfolio}
                      title="Refresh trade history"
                      className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-white/5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  {deriv.recentTrades.length === 0 ? (
                    <p className="text-center text-muted-foreground text-sm py-8">No recent trades</p>
                  ) : (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border/10">
                          <th className="text-left px-5 py-3 text-xs text-muted-foreground font-medium">Contract</th>
                          <th className="text-left px-4 py-3 text-xs text-muted-foreground font-medium">Symbol</th>
                          <th className="text-right px-4 py-3 text-xs text-muted-foreground font-medium">Stake</th>
                          <th className="text-right px-4 py-3 text-xs text-muted-foreground font-medium">Payout</th>
                          <th className="text-right px-5 py-3 text-xs text-muted-foreground font-medium">P&amp;L</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/10">
                        <AnimatePresence>
                          {deriv.recentTrades.map((t, i) => {
                            const won = t.status === "won";
                            return (
                              <motion.tr
                                key={`${t.contract_id}-${i}`}
                                initial={{ opacity: 0, backgroundColor: won ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)" }}
                                animate={{ opacity: 1, backgroundColor: "transparent" }}
                                transition={{ duration: 1 }}
                                className="hover:bg-white/[0.02]"
                              >
                                <td className="px-5 py-3">
                                  <div className="flex items-center gap-2">
                                    {won
                                      ? <CircleDot className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                                      : <X className="w-4 h-4 text-red-400 flex-shrink-0" />}
                                    <span className="font-medium text-foreground">
                                      {t.contract_type === "ACCU" ? "Accumulator" : t.contract_type.replace("DIGIT", "Digit ")}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{t.symbol}</td>
                                <td className="px-4 py-3 text-right font-mono text-foreground">
                                  {deriv.balance?.currency} {t.buy_price?.toFixed(2)}
                                </td>
                                <td className="px-4 py-3 text-right font-mono text-foreground">
                                  {t.sell_price != null ? `${deriv.balance?.currency} ${t.sell_price.toFixed(2)}` : "—"}
                                </td>
                                <td className={`px-5 py-3 text-right font-mono font-bold ${won ? "text-emerald-400" : "text-red-400"}`}>
                                  {t.profit != null ? `${won ? "+" : ""}${t.profit.toFixed(2)}` : "—"}
                                </td>
                              </motion.tr>
                            );
                          })}
                        </AnimatePresence>
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-medium border
              ${toast.type === "error"
                ? "bg-destructive/90 text-destructive-foreground border-destructive"
                : "bg-emerald-900/90 text-emerald-100 border-emerald-700/50 backdrop-blur"}`}
          >
            {toast.type === "error"
              ? <AlertCircle className="w-4 h-4 flex-shrink-0" />
              : <CircleDot className="w-4 h-4 flex-shrink-0" />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
