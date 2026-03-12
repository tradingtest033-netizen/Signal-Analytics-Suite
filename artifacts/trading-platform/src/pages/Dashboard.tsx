import { useGetDashboard, useGetMarkets, useGetAssetPrice, useGetSignals } from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, ArrowDownRight, Activity, Zap, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { Link } from "wouter";

// Isolated component to fetch individual price without breaking hooks rules
function WatchlistCard({ symbol }: { symbol: string }) {
  const { data, isLoading } = useGetAssetPrice(symbol);

  if (isLoading) return <Skeleton className="h-24 w-full rounded-2xl bg-secondary/30" />;
  if (!data) return null;

  const isPositive = data.change_pct_24h >= 0;

  return (
    <div className="glass-card p-5 rounded-2xl relative overflow-hidden group cursor-pointer">
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isPositive ? 'from-success/10' : 'from-destructive/10'} to-transparent rounded-bl-full opacity-50 pointer-events-none group-hover:scale-110 transition-transform duration-500`} />
      
      <div className="flex justify-between items-start mb-2 relative z-10">
        <div>
          <h3 className="font-display font-bold text-lg text-foreground">{data.symbol}</h3>
          <p className="text-xs text-muted-foreground font-mono">24H VOL: ${(data.volume_24h / 1000000).toFixed(1)}M</p>
        </div>
        <div className={`p-2 rounded-lg ${isPositive ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
          {isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
        </div>
      </div>
      
      <div className="flex items-end gap-3 mt-4 relative z-10">
        <span className="text-2xl font-mono font-bold tracking-tight">${data.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        <span className={`text-sm font-medium mb-1 ${isPositive ? 'text-success' : 'text-destructive'}`}>
          {isPositive ? '+' : ''}{data.change_pct_24h.toFixed(2)}%
        </span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: dashboard, isLoading: isDashLoading } = useGetDashboard();
  const { data: signals, isLoading: isSignalsLoading } = useGetSignals({ limit: 4 });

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
            <p className="text-muted-foreground mt-2 font-medium">Here's your market overview for today.</p>
          </motion.div>
          <div className="flex gap-3">
            <Link href="/markets" className="px-4 py-2 bg-secondary/50 hover:bg-secondary border border-white/5 rounded-xl text-sm font-medium transition-colors backdrop-blur-md">
              Explore Markets
            </Link>
            <Link href="/backtest" className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_15px_rgba(0,229,255,0.3)] rounded-xl text-sm font-semibold transition-all">
              New Strategy
            </Link>
          </div>
        </div>

        {/* Portfolio Mini-Widget */}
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
                <span className="font-medium text-sm tracking-wide uppercase">Total Portfolio Value</span>
              </div>
              <div className="text-4xl md:text-5xl font-mono font-bold text-foreground tracking-tighter">
                $124,592.80
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span className="flex items-center text-success bg-success/10 px-2 py-1 rounded-md text-sm font-bold">
                  <ArrowUpRight className="w-4 h-4 mr-1" /> +$4,205.40 (3.5%)
                </span>
                <span className="text-muted-foreground text-sm font-medium">Past 24 hours</span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-background/50 border border-white/5 p-4 rounded-2xl backdrop-blur-sm min-w-[140px]">
                <p className="text-xs text-muted-foreground mb-1">Win Rate</p>
                <p className="text-xl font-bold font-mono text-foreground">68.4%</p>
              </div>
              <div className="bg-background/50 border border-white/5 p-4 rounded-2xl backdrop-blur-sm min-w-[140px]">
                <p className="text-xs text-muted-foreground mb-1">Open Positions</p>
                <p className="text-xl font-bold font-mono text-foreground">12</p>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Watchlist */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" /> Active Watchlist
              </h2>
              <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground">View All</Button>
            </div>
            
            {isDashLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[1,2,3,4].map(i => <Skeleton key={i} className="h-24 rounded-2xl bg-secondary/30" />)}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {dashboard?.watched_symbols.map((symbol, idx) => (
                  <motion.div 
                    key={symbol}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.05 }}
                  >
                    <WatchlistCard symbol={symbol} />
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Top Signals */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold flex items-center gap-2">
                <Zap className="w-5 h-5 text-accent" /> Latest AI Signals
              </h2>
            </div>
            
            <div className="glass-panel rounded-2xl p-2 divide-y divide-border/30">
              {isSignalsLoading ? (
                Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-16 w-full m-2 bg-secondary/30" />)
              ) : signals?.map((signal) => (
                <div key={signal.id} className="p-4 hover:bg-white/[0.02] transition-colors rounded-xl flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-10 rounded-full ${
                      signal.signal_type === 'buy' ? 'bg-success' : 
                      signal.signal_type === 'sell' ? 'bg-destructive' : 'bg-warning'
                    }`} />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground">{signal.symbol}</span>
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                           signal.signal_type === 'buy' ? 'bg-success/20 text-success' : 
                           signal.signal_type === 'sell' ? 'bg-destructive/20 text-destructive' : 'bg-warning/20 text-warning'
                        }`}>
                          {signal.signal_type}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground mt-1 truncate max-w-[120px] block">{signal.pattern}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-mono font-semibold block text-foreground">{signal.confidence}%</span>
                    <span className="text-[10px] text-muted-foreground uppercase">Confidence</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
}
