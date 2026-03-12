import { pgTable, serial, text, boolean, numeric, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const assetClassEnum = pgEnum("asset_class", ["stocks", "crypto", "forex", "commodities"]);

export const assetsTable = pgTable("assets", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull().unique(),
  name: text("name").notNull(),
  asset_class: assetClassEnum("asset_class").notNull(),
  is_watched: boolean("is_watched").default(false).notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const insertAssetSchema = createInsertSchema(assetsTable).omit({ id: true, created_at: true });
export type InsertAsset = z.infer<typeof insertAssetSchema>;
export type Asset = typeof assetsTable.$inferSelect;
