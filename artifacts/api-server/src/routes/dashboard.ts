import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { dashboardTable } from "@workspace/db/schema";

const router: IRouter = Router();

router.get("/dashboard", async (_req, res) => {
  let dashboards = await db.select().from(dashboardTable).limit(1);
  if (!dashboards.length) {
    const created = await db
      .insert(dashboardTable)
      .values({
        name: "My Dashboard",
        watched_symbols: JSON.stringify(["BTC", "ETH", "AAPL", "MSFT", "GOLD"]),
        default_interval: "1d",
        layout: "grid",
      })
      .returning();
    dashboards = created;
  }
  const d = dashboards[0];
  res.json({
    id: d.id,
    name: d.name,
    watched_symbols: JSON.parse(d.watched_symbols),
    default_interval: d.default_interval,
    layout: d.layout,
  });
});

router.put("/dashboard", async (req, res) => {
  const { name, watched_symbols, default_interval, layout } = req.body;
  let existing = await db.select().from(dashboardTable).limit(1);

  const updates: Partial<typeof dashboardTable.$inferInsert> = {};
  if (name !== undefined) updates.name = name;
  if (watched_symbols !== undefined) updates.watched_symbols = JSON.stringify(watched_symbols);
  if (default_interval !== undefined) updates.default_interval = default_interval;
  if (layout !== undefined) updates.layout = layout;

  let result;
  if (!existing.length) {
    result = await db.insert(dashboardTable).values({
      name: name || "My Dashboard",
      watched_symbols: JSON.stringify(watched_symbols || []),
      default_interval: default_interval || "1d",
      layout: layout || "grid",
    }).returning();
  } else {
    result = await db.update(dashboardTable).set(updates).returning();
  }

  const d = result[0];
  res.json({
    id: d.id,
    name: d.name,
    watched_symbols: JSON.parse(d.watched_symbols),
    default_interval: d.default_interval,
    layout: d.layout,
  });
});

export default router;
