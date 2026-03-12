import { pgTable, serial, text, numeric, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const signalTypeEnum = pgEnum("signal_type", ["buy", "sell", "hold", "alert"]);
export const signalStrengthEnum = pgEnum("signal_strength", ["strong", "moderate", "weak"]);

export const signalsTable = pgTable("signals", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  asset_class: text("asset_class").notNull(),
  signal_type: signalTypeEnum("signal_type").notNull(),
  strength: signalStrengthEnum("strength").notNull(),
  pattern: text("pattern").notNull(),
  description: text("description").notNull(),
  price_at_signal: numeric("price_at_signal", { precision: 20, scale: 8 }).notNull(),
  target_price: numeric("target_price", { precision: 20, scale: 8 }),
  stop_loss: numeric("stop_loss", { precision: 20, scale: 8 }),
  confidence: numeric("confidence", { precision: 5, scale: 2 }).notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const insertSignalSchema = createInsertSchema(signalsTable).omit({ id: true, created_at: true });
export type InsertSignal = z.infer<typeof insertSignalSchema>;
export type Signal = typeof signalsTable.$inferSelect;
