import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useGetMarkets, useGetAssetHistory, useGetAssetPrice } from "@workspace/api-client-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function Markets() {
  const [activeTab, setActiveTab] = useState("stocks");
  const [selectedAsset, setSelectedAsset] = useState<string | null>(null);
  const [interval, setInterval] = useState<"1h" | "4h" | "1d" | "1w">("1d");

  const { data: markets, isLoading: isMarketsLoading } = useGetMarkets();
  
  const filteredMarkets = markets?.filter(m => m.asset_class === activeTab) || [];
  
  // Set default selection when tab changes
  if (!selectedAsset && filteredMarkets.length > 0) {
    setSelectedAsset(filteredMarkets[0].symbol);
  }

  const { data: history, isLoading: isHistoryLoading } = useGetAssetHistory(
    selectedAsset || "", 
    { interval, limit: 90 }, 
    { query: { enabled: !!selectedAsset } }
  );

  const { data: currentPrice } = useGetAssetPrice(
    selectedAsset || "",
    { query: { enabled: !!selectedAsset, refetchInterval: 10000 } }
  );

  const isPositive = currentPrice ? currentPrice.change_pct_24h >= 0 : true;

  const chartData = history?.map(candle => ({
    date: new Date(candle.timestamp),
    price: candle.close,
    open: candle.open,
    high: candle.high,
    low: candle.low,
  })) || [];

  return (
    <Layout>
      <div className="max-w-7xl mx-auto flex flex-col h-[calc(100vh-8rem)]">
        <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Market <span className="text-primary">Analysis</span></h1>
            <p className="text-muted-foreground">Multi-asset visualized analytics</p>
          </div>
          
          <div className="flex bg-secondary/50 p-1 rounded-xl backdrop-blur-md border border-border/50">
            {['stocks', 'crypto', 'forex', 'commodities'].map(tab => (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                  setSelectedAsset(null);
                }}
                className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all duration-200 ${
                  activeTab === tab 
                    ? 'bg-background shadow-md text-foreground' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
          
          {/* Asset List Sidebar */}
          <div className="w-full lg:w-80 glass-panel rounded-2xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-white/5 bg-white/[0.02]">
              <input 
                type="text" 
                placeholder="Filter assets..." 
                className="w-full bg-background/50 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {isMarketsLoading ? (
                Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl bg-secondary/30" />)
              ) : (
                filteredMarkets.map(asset => (
                  <button
                    key={asset.symbol}
                    onClick={() => setSelectedAsset(asset.symbol)}
                    className={`w-full text-left p-3 rounded-xl transition-all duration-200 flex justify-between items-center ${
                      selectedAsset === asset.symbol 
                        ? 'bg-primary/10 border border-primary/30 text-primary-foreground' 
                        : 'hover:bg-white/5 border border-transparent text-foreground'
                    }`}
                  >
                    <div>
                      <div className="font-bold font-mono">{asset.symbol}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[150px]">{asset.name}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Chart Area */}
          <div className="flex-1 glass-panel rounded-2xl flex flex-col overflow-hidden">
            {/* Chart Header */}
            <div className="p-6 border-b border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-b from-white/[0.02] to-transparent">
              <div>
                {currentPrice ? (
                  <>
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-display font-bold">{selectedAsset}</h2>
                      <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">
                        {activeTab.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="flex items-baseline gap-3 mt-2">
                      <span className="text-3xl font-mono font-bold">${currentPrice.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      <span className={`text-sm font-semibold ${isPositive ? 'text-success' : 'text-destructive'}`}>
                        {isPositive ? '+' : ''}{currentPrice.change_pct_24h.toFixed(2)}%
                      </span>
                    </div>
                  </>
                ) : (
                  <Skeleton className="h-16 w-48 bg-secondary/30" />
                )}
              </div>

              <div className="flex gap-2 bg-background/50 p-1 rounded-lg border border-white/5">
                {(['1h', '4h', '1d', '1w'] as const).map(inv => (
                  <button
                    key={inv}
                    onClick={() => setInterval(inv)}
                    className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition-colors ${
                      interval === inv ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                    }`}
                  >
                    {inv.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Chart */}
            <div className="flex-1 p-6 relative min-h-[300px]">
              {isHistoryLoading ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={`hsl(var(--${isPositive ? 'success' : 'destructive'}))`} stopOpacity={0.3}/>
                        <stop offset="95%" stopColor={`hsl(var(--${isPositive ? 'success' : 'destructive'}))`} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(tick) => format(tick, interval === '1h' ? 'HH:mm' : 'MMM dd')}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickMargin={10}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={30}
                    />
                    <YAxis 
                      domain={['auto', 'auto']} 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickFormatter={(val) => `$${val.toLocaleString()}`}
                      orientation="right"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={10}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--popover))', 
                        borderColor: 'hsl(var(--border))',
                        borderRadius: '0.75rem',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
                      }}
                      itemStyle={{ color: 'hsl(var(--foreground))', fontFamily: 'var(--font-mono)' }}
                      labelFormatter={(label) => format(label as Date, 'MMM dd, yyyy HH:mm')}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="price" 
                      stroke={`hsl(var(--${isPositive ? 'success' : 'destructive'}))`} 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorPrice)" 
                      animationDuration={1500}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
            
            {/* Stats Footer */}
            {currentPrice && (
              <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-white/5 border-t border-white/5 bg-white/[0.01]">
                {[
                  { label: "24h High", value: `$${currentPrice.high_24h.toLocaleString()}` },
                  { label: "24h Low", value: `$${currentPrice.low_24h.toLocaleString()}` },
                  { label: "24h Volume", value: `$${(currentPrice.volume_24h / 1000000).toFixed(2)}M` },
                  { label: "Market Cap", value: currentPrice.market_cap ? `$${(currentPrice.market_cap / 1000000000).toFixed(2)}B` : 'N/A' },
                ].map(stat => (
                  <div key={stat.label} className="p-4 text-center">
                    <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">{stat.label}</p>
                    <p className="text-sm font-mono font-bold text-foreground">{stat.value}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
