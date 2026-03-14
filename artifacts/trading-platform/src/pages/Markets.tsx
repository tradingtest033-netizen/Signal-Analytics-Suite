import { useState, useEffect, useCallback } from "react";
import { Layout } from "@/components/Layout";
import { useDerivWS } from "@/hooks/useDerivWS";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

const VOLATILITY_MARKETS = [
  { symbol: "R_10",    name: "Volatility 10 Index",  class: "volatility" },
  { symbol: "R_25",    name: "Volatility 25 Index",  class: "volatility" },
  { symbol: "R_50",    name: "Volatility 50 Index",  class: "volatility" },
  { symbol: "R_75",    name: "Volatility 75 Index",  class: "volatility" },
  { symbol: "R_100",   name: "Volatility 100 Index", class: "volatility" },
  { symbol: "1HZ10V",  name: "Volatility 10 (1s)",   class: "volatility" },
  { symbol: "1HZ25V",  name: "Volatility 25 (1s)",   class: "volatility" },
  { symbol: "1HZ50V",  name: "Volatility 50 (1s)",   class: "volatility" },
  { symbol: "1HZ75V",  name: "Volatility 75 (1s)",   class: "volatility" },
  { symbol: "1HZ100V", name: "Volatility 100 (1s)",  class: "volatility" },
];

const STATIC_MARKETS = [
  { tab: "crypto",      symbol: "BTC",    name: "Bitcoin" },
  { tab: "crypto",      symbol: "ETH",    name: "Ethereum" },
  { tab: "crypto",      symbol: "SOL",    name: "Solana" },
  { tab: "crypto",      symbol: "BNB",    name: "BNB" },
  { tab: "crypto",      symbol: "XRP",    name: "Ripple" },
  { tab: "stocks",      symbol: "AAPL",   name: "Apple Inc." },
  { tab: "stocks",      symbol: "MSFT",   name: "Microsoft" },
  { tab: "stocks",      symbol: "GOOGL",  name: "Alphabet" },
  { tab: "stocks",      symbol: "TSLA",   name: "Tesla" },
  { tab: "stocks",      symbol: "NVDA",   name: "NVIDIA" },
  { tab: "forex",       symbol: "EURUSD", name: "Euro / USD" },
  { tab: "forex",       symbol: "GBPUSD", name: "GBP / USD" },
  { tab: "forex",       symbol: "USDJPY", name: "USD / JPY" },
  { tab: "forex",       symbol: "AUDUSD", name: "AUD / USD" },
  { tab: "commodities", symbol: "GOLD",   name: "Gold" },
  { tab: "commodities", symbol: "OIL",    name: "Crude Oil" },
  { tab: "commodities", symbol: "SILVER", name: "Silver" },
];

type PriceData = {
  symbol: string; price: number; change_pct_24h: number;
  high_24h: number; low_24h: number; volume_24h: number; market_cap?: number;
};
type Candle = { timestamp: string; open: number; high: number; low: number; close: number; volume: number };

export default function Markets() {
  const deriv = useDerivWS();
  const [activeTab, setActiveTab]       = useState("volatility");
  const [selectedSymbol, setSelectedSym] = useState<string>("R_100");
  const [timeInterval, setTimeInterval] = useState<"1h" | "4h" | "1d" | "1w">("1d");
  const [priceData, setPriceData]       = useState<PriceData | null>(null);
  const [history, setHistory]           = useState<Candle[]>([]);
  const [histLoading, setHistLoading]   = useState(false);
  const [filter, setFilter]             = useState("");

  const isVolatility = activeTab === "volatility";

  // Subscribe all volatility markets on auth
  useEffect(() => {
    if (deriv.status !== "authorized") return;
    VOLATILITY_MARKETS.forEach(m => deriv.subscribeTicks(m.symbol));
  }, [deriv.status]);

  // Fetch price data for static markets
  const fetchPrice = useCallback(async (symbol: string) => {
    if (isVolatility) return;
    try {
      const res = await fetch(`/api/markets/${symbol}/price`);
      if (res.ok) setPriceData(await res.json());
    } catch { /* silent */ }
  }, [isVolatility]);

  // Fetch history for static markets
  const fetchHistory = useCallback(async (symbol: string, inv: string) => {
    if (isVolatility) return;
    setHistLoading(true);
    try {
      const res = await fetch(`/api/markets/${symbol}/history?interval=${inv}&limit=90`);
      if (res.ok) setHistory(await res.json());
    } catch { /* silent */ }
    finally { setHistLoading(false); }
  }, [isVolatility]);

  useEffect(() => {
    if (!isVolatility && selectedSymbol) {
      fetchPrice(selectedSymbol);
      fetchHistory(selectedSymbol, timeInterval);
      const id = setInterval(() => fetchPrice(selectedSymbol), 10000);
      return () => clearInterval(id);
    }
    return undefined;
  }, [selectedSymbol, timeInterval, isVolatility, fetchPrice, fetchHistory]);

  // When switching tabs, reset selection
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setFilter("");
    if (tab === "volatility") {
      setSelectedSym("R_100");
    } else {
      const first = STATIC_MARKETS.find(m => m.tab === tab);
      if (first) { setSelectedSym(first.symbol); setPriceData(null); setHistory([]); }
    }
  };

  // Volatility data from live ticks
  const volPrices     = deriv.priceHistory[selectedSymbol] || [];
  const volCurrentTick = deriv.ticks[selectedSymbol] ?? null;
  const volChartData  = volPrices.slice(-100).map((price, i) => ({
    date: new Date(Date.now() - (volPrices.slice(-100).length - 1 - i) * 1000),
    price,
  }));

  const filteredStatic = STATIC_MARKETS.filter(m => m.tab === activeTab && (m.symbol.toLowerCase().includes(filter.toLowerCase()) || m.name.toLowerCase().includes(filter.toLowerCase())));
  const filteredVol    = VOLATILITY_MARKETS.filter(m => m.symbol.toLowerCase().includes(filter.toLowerCase()) || m.name.toLowerCase().includes(filter.toLowerCase()));
  const filteredList   = isVolatility ? filteredVol : filteredStatic;

  // Price display values
  const displayPrice       = isVolatility ? (volCurrentTick?.quote ?? null) : priceData?.price ?? null;
  const displayPricePrev   = isVolatility ? (volPrices[volPrices.length - 2] ?? null) : null;
  const isPositive         = isVolatility
    ? (displayPrice !== null && displayPricePrev !== null ? displayPrice >= displayPricePrev : true)
    : (priceData ? priceData.change_pct_24h >= 0 : true);
  const changePct          = isVolatility
    ? (displayPrice && displayPricePrev && displayPricePrev !== 0 ? ((displayPrice - displayPricePrev) / displayPricePrev) * 100 : 0)
    : (priceData?.change_pct_24h ?? 0);

  const chartData = isVolatility ? volChartData : history.map(c => ({ date: new Date(c.timestamp), price: c.close }));
  const isLoading = isVolatility ? false : histLoading;

  return (
    <Layout>
      <div className="max-w-7xl mx-auto flex flex-col h-[calc(100vh-8rem)]">
        <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Market <span className="text-primary">Analysis</span></h1>
            <p className="text-muted-foreground">Live multi-asset analytics</p>
          </div>
          <div className="flex bg-secondary/50 p-1 rounded-xl backdrop-blur-md border border-border/50">
            {["volatility", "crypto", "stocks", "forex", "commodities"].map(tab => (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                className={`px-3 py-2 rounded-lg text-xs font-medium capitalize transition-all duration-200 ${activeTab === tab ? "bg-background shadow-md text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-white/5"}`}
              >
                {tab === "volatility" ? "⚡ Volatility" : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">

          {/* Asset List Sidebar */}
          <div className="w-full lg:w-72 glass-panel rounded-2xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-white/5 bg-white/[0.02]">
              <input
                type="text"
                placeholder="Filter markets…"
                value={filter}
                onChange={e => setFilter(e.target.value)}
                className="w-full bg-background/50 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {filteredList.map(asset => {
                const liveTick = isVolatility ? (deriv.ticks[asset.symbol]?.quote ?? null) : null;
                const prevTick = isVolatility ? (deriv.priceHistory[asset.symbol]?.slice(-2)[0] ?? null) : null;
                const up       = liveTick !== null && prevTick !== null ? liveTick >= prevTick : true;
                return (
                  <button
                    key={asset.symbol}
                    onClick={() => setSelectedSym(asset.symbol)}
                    className={`w-full text-left p-3 rounded-xl transition-all duration-200 flex justify-between items-center ${selectedSymbol === asset.symbol ? "bg-primary/10 border border-primary/30 text-primary-foreground" : "hover:bg-white/5 border border-transparent text-foreground"}`}
                  >
                    <div>
                      <div className="font-bold font-mono text-sm">{asset.symbol}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[130px]">{asset.name}</div>
                    </div>
                    {isVolatility && liveTick !== null && (
                      <div className={`text-xs font-mono font-bold ${up ? "text-success" : "text-destructive"}`}>
                        {liveTick.toFixed(2)}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chart Area */}
          <div className="flex-1 glass-panel rounded-2xl flex flex-col overflow-hidden">
            {/* Chart Header */}
            <div className="p-6 border-b border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-b from-white/[0.02] to-transparent">
              <div>
                {displayPrice !== null ? (
                  <>
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-display font-bold">{selectedSymbol}</h2>
                      <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">
                        {activeTab.toUpperCase()}
                      </Badge>
                      {isVolatility && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-400/8 border border-emerald-400/20 px-2 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />LIVE
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-3 mt-2">
                      <span className="text-3xl font-mono font-bold">
                        {displayPrice.toFixed(isVolatility ? 3 : 2)}
                      </span>
                      <span className={`text-sm font-semibold ${isPositive ? "text-success" : "text-destructive"}`}>
                        {isPositive ? "+" : ""}{changePct.toFixed(isVolatility ? 4 : 2)}%
                      </span>
                    </div>
                  </>
                ) : (
                  <Skeleton className="h-16 w-48 bg-secondary/30" />
                )}
              </div>

              {!isVolatility && (
                <div className="flex gap-2 bg-background/50 p-1 rounded-lg border border-white/5">
                  {(["1h", "4h", "1d", "1w"] as const).map(inv => (
                    <button
                      key={inv}
                      onClick={() => setTimeInterval(inv)}
                      className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition-colors ${timeInterval === inv ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"}`}
                    >
                      {inv.toUpperCase()}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Main Chart */}
            <div className="flex-1 p-6 relative min-h-[300px]">
              {isLoading ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
                </div>
              ) : chartData.length < 2 ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                  <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  <span className="text-sm">{isVolatility ? "Waiting for live ticks…" : "Loading chart data…"}</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorPriceMarkets" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={isPositive ? "hsl(var(--success))" : "hsl(var(--destructive))"} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={isPositive ? "hsl(var(--success))" : "hsl(var(--destructive))"} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(tick) => isVolatility ? format(tick, "HH:mm:ss") : format(tick, timeInterval === "1h" ? "HH:mm" : "MMM dd")}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={11}
                      tickMargin={10}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={40}
                    />
                    <YAxis
                      domain={["auto", "auto"]}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={11}
                      tickFormatter={(val) => val.toFixed(isVolatility ? 2 : 2)}
                      orientation="right"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={10}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--popover))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "0.75rem",
                        boxShadow: "0 10px 25px -5px rgba(0,0,0,0.5)",
                      }}
                      itemStyle={{ color: "hsl(var(--foreground))", fontFamily: "var(--font-mono)" }}
                      labelFormatter={(label) => format(label as Date, "MMM dd HH:mm:ss")}
                    />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke={isPositive ? "hsl(var(--success))" : "hsl(var(--destructive))"}
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorPriceMarkets)"
                      animationDuration={400}
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Stats Footer */}
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-white/5 border-t border-white/5 bg-white/[0.01]">
              {[0, 1, 2, 3].map(i => {
                const stats = isVolatility ? [
                  { label: "Symbol",   value: selectedSymbol },
                  { label: "Ticks",    value: `${volPrices.length}` },
                  { label: "High",     value: volPrices.length ? Math.max(...volPrices.slice(-50)).toFixed(3) : "—" },
                  { label: "Low",      value: volPrices.length ? Math.min(...volPrices.slice(-50)).toFixed(3) : "—" },
                ] : priceData ? [
                  { label: "24h High",   value: `$${priceData.high_24h.toLocaleString()}` },
                  { label: "24h Low",    value: `$${priceData.low_24h.toLocaleString()}` },
                  { label: "24h Volume", value: `$${(priceData.volume_24h / 1_000_000).toFixed(2)}M` },
                  { label: "Market Cap", value: priceData.market_cap ? `$${(priceData.market_cap / 1_000_000_000).toFixed(2)}B` : "N/A" },
                ] : [
                  { label: "24h High", value: "—" }, { label: "24h Low", value: "—" },
                  { label: "24h Volume", value: "—" }, { label: "Market Cap", value: "—" },
                ];
                return (
                  <div key={i} className="p-4 text-center">
                    <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">{stats[i]?.label}</p>
                    <p className="text-sm font-mono font-bold text-foreground">{stats[i]?.value}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
