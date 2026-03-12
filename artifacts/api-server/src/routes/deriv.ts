import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/deriv/session", (_req, res) => {
  const raw = process.env.DERIV_API_TOKEN;
  // Trim any accidental whitespace that would fail Deriv's token validation
  const token = raw ? raw.trim() : null;
  // Use app_id 1089 (Deriv's official demo app id) as fallback — works for all account types
  const appId = parseInt(process.env.DERIV_APP_ID || "1089");
  res.json({
    app_id: appId,
    token: token || null,
    configured: !!token,
    server: "wss://ws.derivws.com/websockets/v3",
  });
});

export default router;
