import { Layout } from "@/components/Layout";
import { useGetPerformance, useGetPortfolioHistory } from "@workspace/api-client-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { DollarSign, Percent, TrendingUp, AlertTriangle, Scale, Clock } from "lucide-react";
import { useState } from "react";

export default function Performance() {
  const [period, setPeriod] = useState<"1w" | "1m" | "3m" | "6m" | "1y">("1m");
  
  const { data: metrics, isLoading: isMetricsLoading } = useGetPerformance();
  const { data: history, isLoading: isHistoryLoading } = useGetPortfolioHistory({ period });

  const chartData = history?.map(pt => ({
    date: new Date(pt.date),
    value: pt.value,
    pnl: pt.pnl
  })) || [];

  const MetricCard = ({ title, value, sub, icon: Icon, isGood, delay }: any) => (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, delay }}
      className="glass-card p-6 rounded-3xl relative overflow-hidden"
    >
      <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full blur-[30px] opacity-10 pointer-events-none ${isGood ? 'bg-success' : isGood === false ? 'bg-destructive' : 'bg-primary'}`} />
      <div className="flex justify-between items-start mb-4">
        <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">{title}</p>
        <div className="p-2 bg-secondary/50 rounded-xl border border-white/5">
          <Icon className="w-4 h-4 text-foreground/70" />
        </div>
      </div>
      <div>
        <h3 className={`text-3xl font-mono font-bold tracking-tight ${isGood ? 'text-success' : isGood === false ? 'text-destructive' : 'text-foreground'}`}>
          {value}
        </h3>
        {sub && <p className="text-xs text-muted-foreground mt-2">{sub}</p>}
      </div>
    </motion.div>
  );

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground">Risk & <span className="text-primary">Performance</span></h1>
          <p className="text-muted-foreground mt-2">Comprehensive portfolio analytics and risk metrics.</p>
        </div>

        {/* Top Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isMetricsLoading ? (
            Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-40 rounded-3xl bg-secondary/30" />)
          ) : metrics ? (
            <>
              <MetricCard 
                title="Total PnL" 
                value={`$${metrics.total_pnl.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                sub={`${metrics.total_pnl_pct > 0 ? '+' : ''}${metrics.total_pnl_pct.toFixed(2)}% All Time`}
                icon={DollarSign}
                isGood={metrics.total_pnl >= 0}
                delay={0.1}
              />
              <MetricCard 
                title="Sharpe Ratio" 
                value={metrics.sharpe_ratio.toFixed(2)}
                sub="Risk-adjusted return (>1 is good)"
                icon={Scale}
                isGood={metrics.sharpe_ratio >= 1}
                delay={0.2}
              />
              <MetricCard 
                title="Max Drawdown" 
                value={`${metrics.max_drawdown.toFixed(2)}%`}
                sub="Largest peak-to-trough drop"
                icon={AlertTriangle}
                isGood={metrics.max_drawdown > -20}
                delay={0.3}
              />
              <MetricCard 
                title="Win Rate" 
                value={`${metrics.win_rate.toFixed(1)}%`}
                sub={`Across ${metrics.total_trades} total trades`}
                icon={Percent}
                isGood={metrics.win_rate >= 50}
                delay={0.4}
              />
              <MetricCard 
                title="Profit Factor" 
                value={metrics.profit_factor.toFixed(2)}
                sub="Gross Profit / Gross Loss"
                icon={TrendingUp}
                isGood={metrics.profit_factor > 1}
                delay={0.5}
              />
              <MetricCard 
                title="Avg Trade Duration" 
                value={metrics.avg_trade_duration || "N/A"}
                sub="Time in market per trade"
                icon={Clock}
                delay={0.6}
              />
            </>
          ) : null}
        </div>

        {/* Portfolio Chart */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="glass-panel p-6 rounded-3xl border border-white/5"
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
            <h2 className="text-xl font-display font-bold">Portfolio Equity Curve</h2>
            <div className="flex bg-secondary/50 p-1 rounded-lg border border-white/5">
              {(['1w', '1m', '3m', '6m', '1y'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-4 py-1.5 rounded-md text-xs font-mono font-bold transition-all ${
                    period === p 
                      ? 'bg-primary text-primary-foreground shadow-sm' 
                      : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                  }`}
                >
                  {p.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[400px] w-full relative">
            {isHistoryLoading ? (
              <div className="absolute inset-0 flex items-center justify-center">
                 <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(val) => format(val as Date, period === '1w' ? 'EEE' : 'MMM dd')}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={40}
                  />
                  <YAxis 
                    domain={['auto', 'auto']} 
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickFormatter={(val) => `$${(val/1000).toFixed(1)}k`}
                    orientation="right"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0.75rem', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)' }}
                    itemStyle={{ color: 'hsl(var(--foreground))', fontFamily: 'var(--font-mono)' }}
                    labelFormatter={(val) => format(val as Date, 'MMM dd, yyyy')}
                    formatter={(val: number) => [`$${val.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}`, 'Equity']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorEquity)" 
                    animationDuration={1500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}
