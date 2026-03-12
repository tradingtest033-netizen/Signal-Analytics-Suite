import { pgTable, serial, text, numeric, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const backtestsTable = pgTable("backtests", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  strategy: text("strategy").notNull(),
  start_date: text("start_date").notNull(),
  end_date: text("end_date").notNull(),
  initial_capital: numeric("initial_capital", { precision: 20, scale: 2 }).notNull(),
  final_value: numeric("final_value", { precision: 20, scale: 2 }).notNull(),
  total_return_pct: numeric("total_return_pct", { precision: 10, scale: 4 }).notNull(),
  total_trades: integer("total_trades").notNull(),
  winning_trades: integer("winning_trades").notNull(),
  losing_trades: integer("losing_trades").notNull(),
  win_rate: numeric("win_rate", { precision: 5, scale: 2 }).notNull(),
  sharpe_ratio: numeric("sharpe_ratio", { precision: 8, scale: 4 }).notNull(),
  max_drawdown: numeric("max_drawdown", { precision: 5, scale: 2 }).notNull(),
  equity_curve: jsonb("equity_curve").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const insertBacktestSchema = createInsertSchema(backtestsTable).omit({ id: true, created_at: true });
export type InsertBacktest = z.infer<typeof insertBacktestSchema>;
export type Backtest = typeof backtestsTable.$inferSelect;
