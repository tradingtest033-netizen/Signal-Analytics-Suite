import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { useDerivWS } from "@/hooks/useDerivWS";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wifi, WifiOff, RefreshCw, TrendingUp, TrendingDown, DollarSign,
  Play, X, ChevronDown, AlertCircle, CheckCircle2, Clock, Zap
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

export default function DerivPage() {
  const deriv = useDerivWS();
  const [activeTab, setActiveTab] = useState<TradeTab>("digits");

  // Digits state
  const [digitSymbol, setDigitSymbol] = useState("R_10");
  const [digitType, setDigitType] = useState("DIGITMATCH");
  const [digitBarrier, setDigitBarrier] = useState("5");
  const [digitStake, setDigitStake] = useState("1");

  // Accumulators state
  const [accumSymbol, setAccumSymbol] = useState("1HZ10V");
  const [accumGrowth, setAccumGrowth] = useState(0.03);
  const [accumStake, setAccumStake] = useState("10");

  const [proposal, setProposal] = useState<{ ask_price: number; payout: number } | null>(null);
  const [loadingProposal, setLoadingProposal] = useState(false);
  const [buying, setBuying] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Subscribe ticks for selected symbols
  useEffect(() => {
    if (deriv.status !== "authorized") return;
    deriv.subscribeTicks(digitSymbol);
  }, [deriv.status, digitSymbol]);

  useEffect(() => {
    if (deriv.status !== "authorized") return;
    deriv.subscribeTicks(accumSymbol);
  }, [deriv.status, accumSymbol]);

  // Auto-fetch proposal
  useEffect(() => {
    if (deriv.status !== "authorized" || activeTab !== "digits") return;
    const needsBarrier = ["DIGITMATCH", "DIGITOVER", "DIGITUNDER", "DIGITDIFF"].includes(digitType);
    setLoadingProposal(true);
    setProposal(null);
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
  }, [deriv.status, activeTab, digitSymbol, digitType, digitBarrier, digitStake]);

  useEffect(() => {
    if (deriv.status !== "authorized" || activeTab !== "accumulators") return;
    setLoadingProposal(true);
    setProposal(null);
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
  }, [deriv.status, activeTab, accumSymbol, accumGrowth, accumStake]);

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

  const handleSell = async (contractId: number) => {
    try {
      await deriv.sellContract(contractId);
      showToast("Contract sold successfully");
    } catch (e) {
      showToast(String(e), "error");
    }
  };

  const currentTick = activeTab === "digits" ? deriv.ticks[digitSymbol] : deriv.ticks[accumSymbol];
  const needsBarrier = ["DIGITMATCH", "DIGITOVER", "DIGITUNDER", "DIGITDIFF"].includes(digitType);

  return (
    <Layout>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground flex items-center gap-3">
              <Zap className="w-8 h-8 text-primary" />
              Deriv Trading
            </h1>
            <p className="text-muted-foreground mt-1">Live signals on Digits &amp; Accumulators</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 bg-secondary/50 border border-border/50 rounded-xl text-sm">
              <StatusDot status={deriv.status} />
              <span className="capitalize font-medium">{deriv.status}</span>
            </div>
            {deriv.status === "disconnected" || deriv.status === "error" ? (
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

        {/* Balance + Ticker Row */}
        {deriv.status === "authorized" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card p-5 rounded-2xl border border-border/30">
              <p className="text-xs text-muted-foreground mb-1 font-mono uppercase tracking-wider">Balance</p>
              <div className="flex items-end gap-2">
                <span className="text-2xl font-display font-bold text-foreground">
                  {deriv.balance?.currency} {deriv.balance?.balance?.toFixed(2) ?? "—"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{deriv.balance?.loginid}</p>
            </div>
            <div className="glass-card p-5 rounded-2xl border border-border/30">
              <p className="text-xs text-muted-foreground mb-1 font-mono uppercase tracking-wider">Open Contracts</p>
              <span className="text-2xl font-display font-bold text-foreground">{deriv.openContracts.length}</span>
              <p className="text-xs text-muted-foreground mt-1">Active positions</p>
            </div>
            <div className="glass-card p-5 rounded-2xl border border-border/30">
              <p className="text-xs text-muted-foreground mb-1 font-mono uppercase tracking-wider">Recent Trades</p>
              <span className="text-2xl font-display font-bold text-foreground">{deriv.recentTrades.length}</span>
              <p className="text-xs text-muted-foreground mt-1">In history</p>
            </div>
          </div>
        )}

        {deriv.status !== "authorized" && !deriv.error && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 border border-primary/20">
              {deriv.status === "connecting" ? (
                <RefreshCw className="w-8 h-8 text-primary animate-spin" />
              ) : (
                <Wifi className="w-8 h-8 text-muted-foreground" />
              )}
            </div>
            <h3 className="text-lg font-display font-bold text-foreground mb-1">
              {deriv.status === "connecting" ? "Connecting to Deriv..." : "Not connected to Deriv"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              {deriv.status === "connecting"
                ? "Establishing WebSocket connection and authorizing..."
                : "Add your DERIV_API_TOKEN secret to connect. Get your token from deriv.com → Account → API Token."}
            </p>
          </div>
        )}

        {deriv.status === "authorized" && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Trade Panel */}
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

              {/* Current tick display */}
              {currentTick && (
                <div className="glass-card p-4 rounded-2xl border border-border/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground font-mono uppercase">{currentTick.symbol}</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                  <LastDigitDisplay quote={currentTick.quote} />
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
                    <Label className="text-xs text-muted-foreground">Contract Type</Label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {DIGIT_TYPES.map(dt => (
                        <button
                          key={dt.value}
                          onClick={() => setDigitType(dt.value)}
                          className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all text-center
                            ${digitType === dt.value
                              ? "bg-primary/20 border-primary/50 text-primary"
                              : "border-border/30 text-muted-foreground hover:border-border"}`}
                        >
                          {dt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {needsBarrier && (
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Digit ({DIGIT_TYPES.find(d => d.value === digitType)?.desc} this value)
                      </Label>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[0,1,2,3,4,5,6,7,8,9].map(d => (
                          <button
                            key={d}
                            onClick={() => setDigitBarrier(String(d))}
                            className={`py-2 rounded-lg text-sm font-mono font-bold border transition-all
                              ${digitBarrier === String(d)
                                ? "bg-primary text-primary-foreground border-primary"
                                : "border-border/30 text-muted-foreground hover:border-primary/40"}`}
                          >
                            {d}
                          </button>
                        ))}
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

                  {/* Proposal Preview */}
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
                    {buying ? "Placing..." : "Place Digit Trade"}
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
                </div>
              )}
            </div>

            {/* Open Contracts + Trade History */}
            <div className="xl:col-span-2 space-y-6">
              {/* Open Contracts */}
              <div className="glass-card rounded-2xl border border-border/30 overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/20">
                  <h3 className="font-display font-bold text-foreground flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" /> Open Contracts
                  </h3>
                  <Badge variant="secondary" className="font-mono">{deriv.openContracts.length}</Badge>
                </div>
                <div className="divide-y divide-border/10">
                  {deriv.openContracts.length === 0 ? (
                    <p className="text-center text-muted-foreground text-sm py-8">No open contracts</p>
                  ) : (
                    <AnimatePresence>
                      {deriv.openContracts.map(c => {
                        const isProfit = (c.profit || 0) >= 0;
                        return (
                          <motion.div
                            key={c.contract_id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className="flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] group"
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold ${isProfit ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
                                {c.contract_type === "ACCU" ? "AC" : c.contract_type.replace("DIGIT", "").slice(0, 2)}
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-foreground">{c.symbol}</p>
                                <p className="text-xs text-muted-foreground">
                                  {c.contract_type === "ACCU"
                                    ? `Accumulator · ${((c.growth_rate || 0) * 100).toFixed(0)}% growth`
                                    : c.contract_type.replace("DIGIT", "Digit ")}
                                  {c.current_tick && c.tick_count ? ` · Tick ${c.current_tick}/${c.tick_count}` : ""}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <p className="text-sm font-mono font-bold text-foreground">
                                  ${(c.current_value || c.buy_price).toFixed(2)}
                                </p>
                                {c.profit !== undefined && (
                                  <p className={`text-xs font-mono font-bold ${isProfit ? "text-emerald-400" : "text-red-400"}`}>
                                    {isProfit ? "+" : ""}{c.profit?.toFixed(2)}
                                    {c.profit_percentage !== undefined && ` (${c.profit_percentage?.toFixed(1)}%)`}
                                  </p>
                                )}
                              </div>
                              {c.contract_type === "ACCU" && (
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

              {/* Recent Trades */}
              <div className="glass-card rounded-2xl border border-border/30 overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/20">
                  <h3 className="font-display font-bold text-foreground flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-primary" /> Trade History
                  </h3>
                  <Badge variant="secondary" className="font-mono">{deriv.recentTrades.length}</Badge>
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
                        {deriv.recentTrades.map((t, i) => {
                          const won = t.status === "won";
                          return (
                            <tr key={i} className="hover:bg-white/[0.02]">
                              <td className="px-5 py-3">
                                <div className="flex items-center gap-2">
                                  {won
                                    ? <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                                    : <X className="w-4 h-4 text-red-400 flex-shrink-0" />}
                                  <span className="font-medium text-foreground">{t.contract_type.replace("DIGIT", "Digit ")}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-muted-foreground font-mono">{t.symbol}</td>
                              <td className="px-4 py-3 text-right font-mono text-foreground">${t.buy_price?.toFixed(2)}</td>
                              <td className="px-4 py-3 text-right font-mono text-foreground">{t.sell_price != null ? `$${t.sell_price.toFixed(2)}` : "—"}</td>
                              <td className={`px-5 py-3 text-right font-mono font-bold ${won ? "text-emerald-400" : "text-red-400"}`}>
                                {t.profit != null ? `${won ? "+" : ""}$${t.profit.toFixed(2)}` : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className={`fixed bottom-6 right-6 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-medium z-50 border
                ${toast.type === "success"
                  ? "bg-emerald-950 border-emerald-500/30 text-emerald-200"
                  : "bg-red-950 border-red-500/30 text-red-200"}`}
            >
              {toast.type === "success"
                ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                : <AlertCircle className="w-4 h-4 text-red-400" />}
              {toast.msg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
