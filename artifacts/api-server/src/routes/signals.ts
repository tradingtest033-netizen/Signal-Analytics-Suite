import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { signalsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/signals", async (req, res) => {
  const { asset_class, limit: limitStr } = req.query;
  const limit = Math.min(parseInt((limitStr as string) || "20"), 100);

  let query = db.select().from(signalsTable).orderBy(desc(signalsTable.created_at)).limit(limit);
  const signals = await query;

  const filtered = asset_class
    ? signals.filter((s) => s.asset_class === asset_class)
    : signals;

  res.json(filtered.map(formatSignal));
});

router.get("/signals/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const signal = await db.select().from(signalsTable).where(eq(signalsTable.id, id)).limit(1);
  if (!signal.length) return res.status(404).json({ error: "Signal not found" });
  res.json(formatSignal(signal[0]));
});

function formatSignal(s: typeof signalsTable.$inferSelect) {
  return {
    id: s.id,
    symbol: s.symbol,
    asset_class: s.asset_class,
    signal_type: s.signal_type,
    strength: s.strength,
    pattern: s.pattern,
    description: s.description,
    price_at_signal: parseFloat(s.price_at_signal),
    target_price: s.target_price ? parseFloat(s.target_price) : null,
    stop_loss: s.stop_loss ? parseFloat(s.stop_loss) : null,
    confidence: parseFloat(s.confidence),
    created_at: s.created_at.toISOString(),
  };
}

export default router;
