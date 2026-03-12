import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const dashboardTable = pgTable("dashboard", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("My Dashboard"),
  watched_symbols: text("watched_symbols").notNull().default("[]"),
  default_interval: text("default_interval").notNull().default("1d"),
  layout: text("layout").notNull().default("grid"),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});

export const insertDashboardSchema = createInsertSchema(dashboardTable).omit({ id: true, updated_at: true });
export type InsertDashboard = z.infer<typeof insertDashboardSchema>;
export type Dashboard = typeof dashboardTable.$inferSelect;
