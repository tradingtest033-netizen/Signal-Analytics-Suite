import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useRunBacktest, useGetBacktests, BacktestRequestStrategy, BacktestResult } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Play, RotateCcw, AlertCircle, CheckCircle2, FlaskConical } from "lucide-react";
import { format } from "date-fns";

export default function Backtest() {
  const [symbol, setSymbol] = useState("BTC/USD");
  const [strategy, setStrategy] = useState<BacktestRequestStrategy>("sma_crossover");
  const [startDate, setStartDate] = useState("2023-01-01");
  const [endDate, setEndDate] = useState("2024-01-01");
  const [capital, setCapital] = useState("10000");

  const [activeResult, setActiveResult] = useState<BacktestResult | null>(null);

  const { data: history, refetch: refetchHistory } = useGetBacktests();
  
  const runMutation = useRunBacktest({
    mutation: {
      onSuccess: (data) => {
        setActiveResult(data);
        refetchHistory();
      }
    }
  });

  const handleRun = (e: React.FormEvent) => {
    e.preventDefault();
    runMutation.mutate({
      data: {
        symbol,
        strategy,
        start_date: startDate,
        end_date: endDate,
        initial_capital: Number(capital),
        params: {}
      }
    });
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground">Strategy <span className="text-primary">Backtesting</span></h1>
          <p className="text-muted-foreground mt-2">Test algorithmic strategies against historical price data.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Configuration Form */}
          <div className="lg:col-span-1">
            <div className="glass-panel p-6 rounded-3xl border-t border-l border-white/10 relative overflow-hidden">
              <div className="absolute -top-20 -left-20 w-40 h-40 bg-primary/20 blur-[50px] rounded-full pointer-events-none" />
              
              <h2 className="text-xl font-display font-bold mb-6 relative z-10 flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-primary" /> Configuration
              </h2>
              
              <form onSubmit={handleRun} className="space-y-5 relative z-10">
                <div className="space-y-2">
                  <Label htmlFor="symbol" className="text-xs text-muted-foreground uppercase tracking-wider">Asset Symbol</Label>
                  <Input 
                    id="symbol" 
                    value={symbol} 
                    onChange={e => setSymbol(e.target.value)} 
                    className="bg-background/50 border-white/10 font-mono focus-visible:ring-primary/30 h-12 rounded-xl"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider">Strategy Engine</Label>
                  <select 
                    value={strategy}
                    onChange={e => setStrategy(e.target.value as BacktestRequestStrategy)}
                    className="flex h-12 w-full items-center justify-between rounded-xl border border-white/10 bg-background/50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono appearance-none"
                  >
                    <option value="sma_crossover">SMA Crossover (Fast/Slow)</option>
                    <option value="rsi_reversal">RSI Mean Reversal</option>
                    <option value="macd_momentum">MACD Momentum</option>
                    <option value="bollinger_breakout">Bollinger Breakout</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wider">Start Date</Label>
                    <Input 
                      type="date" 
                      value={startDate} 
                      onChange={e => setStartDate(e.target.value)}
                      className="bg-background/50 border-white/10 font-mono h-12 rounded-xl text-sm [color-scheme:dark]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wider">End Date</Label>
                    <Input 
                      type="date" 
                      value={endDate} 
                      onChange={e => setEndDate(e.target.value)}
                      className="bg-background/50 border-white/10 font-mono h-12 rounded-xl text-sm [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="capital" className="text-xs text-muted-foreground uppercase tracking-wider">Initial Capital ($)</Label>
                  <Input 
                    id="capital" 
                    type="number"
                    value={capital} 
                    onChange={e => setCapital(e.target.value)} 
                    className="bg-background/50 border-white/10 font-mono focus-visible:ring-primary/30 h-12 rounded-xl"
                  />
                </div>

                <Button 
                  type="submit" 
                  disabled={runMutation.isPending}
                  className="w-full h-14 rounded-xl bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-primary-foreground font-bold shadow-[0_0_20px_rgba(0,229,255,0.3)] transition-all mt-4 text-base"
                >
                  {runMutation.isPending ? 'Simulating...' : (
                    <><Play className="w-5 h-5 mr-2 fill-current" /> Run Backtest</>
                  )}
                </Button>

                {runMutation.isError && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-xl flex items-start gap-2 text-destructive text-sm mt-4">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>Simulation failed. Please check parameters and try again.</span>
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* Results Area */}
          <div className="lg:col-span-2 space-y-6">
            {activeResult ? (
              <div className="glass-panel p-6 rounded-3xl border border-white/5 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex justify-between items-center mb-8 pb-6 border-b border-white/5">
                  <div>
                    <h3 className="text-2xl font-display font-bold text-foreground">Simulation Results</h3>
                    <p className="text-muted-foreground text-sm mt-1">{activeResult.symbol} • {activeResult.strategy.replace('_', ' ').toUpperCase()} • {activeResult.start_date} to {activeResult.end_date}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground mb-1 uppercase tracking-widest font-bold">Net Return</p>
                    <p className={`text-3xl font-mono font-bold ${activeResult.total_return_pct >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {activeResult.total_return_pct >= 0 ? '+' : ''}{activeResult.total_return_pct.toFixed(2)}%
                    </p>
                  </div>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                  {[
                    { label: "Final Capital", value: `$${activeResult.final_value.toLocaleString(undefined, { maximumFractionDigits: 2 })}` },
                    { label: "Win Rate", value: `${activeResult.win_rate.toFixed(1)}%` },
                    { label: "Max Drawdown", value: `${activeResult.max_drawdown.toFixed(2)}%`, isNegative: true },
                    { label: "Total Trades", value: activeResult.total_trades.toString() },
                  ].map(stat => (
                    <div key={stat.label} className="bg-background/40 p-4 rounded-2xl border border-white/5">
                      <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
                      <p className={`text-lg font-mono font-bold ${stat.isNegative ? 'text-destructive' : 'text-foreground'}`}>
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Equity Curve Chart */}
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={activeResult.equity_curve} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => format(new Date(val), 'MMM yyyy')}
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={50}
                      />
                      <YAxis 
                        domain={['dataMin', 'dataMax']} 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickFormatter={(val) => `$${(val/1000).toFixed(0)}k`}
                        orientation="right"
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '0.5rem' }}
                        labelFormatter={(val) => format(new Date(val as string), 'MMM dd, yyyy')}
                        formatter={(val: number) => [`$${val.toFixed(2)}`, 'Equity']}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={3} 
                        dot={false}
                        activeDot={{ r: 6, fill: "hsl(var(--primary))", stroke: "hsl(var(--background))", strokeWidth: 2 }}
                        animationDuration={1500}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[400px] glass-panel rounded-3xl border border-white/5 flex flex-col items-center justify-center text-center p-8">
                <div className="w-20 h-20 bg-secondary/50 rounded-full flex items-center justify-center mb-4 border border-white/10">
                  <FlaskConical className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-display font-bold text-foreground mb-2">No active simulation</h3>
                <p className="text-muted-foreground max-w-sm">Configure parameters on the left and run a backtest to visualize strategy performance over historical data.</p>
              </div>
            )}

            {/* History Table */}
            {history && history.length > 0 && (
              <div className="glass-panel p-6 rounded-3xl border border-white/5 mt-6">
                <h3 className="font-display font-bold text-lg mb-4">Previous Simulations</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-secondary/30">
                      <tr>
                        <th className="px-4 py-3 rounded-tl-xl">Asset</th>
                        <th className="px-4 py-3">Strategy</th>
                        <th className="px-4 py-3">Return</th>
                        <th className="px-4 py-3">Win Rate</th>
                        <th className="px-4 py-3 rounded-tr-xl">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {history.slice(0, 5).map((h) => (
                        <tr key={h.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-4 py-4 font-mono font-bold text-foreground">{h.symbol}</td>
                          <td className="px-4 py-4 text-muted-foreground capitalize">{h.strategy.replace('_', ' ')}</td>
                          <td className={`px-4 py-4 font-mono font-bold ${h.total_return_pct >= 0 ? 'text-success' : 'text-destructive'}`}>
                            {h.total_return_pct >= 0 ? '+' : ''}{h.total_return_pct.toFixed(2)}%
                          </td>
                          <td className="px-4 py-4 text-muted-foreground font-mono">{h.win_rate.toFixed(1)}%</td>
                          <td className="px-4 py-4">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => setActiveResult(h)}
                              className="text-xs h-8 px-3 border border-white/10 hover:border-primary/50 hover:text-primary"
                            >
                              Load Result
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
