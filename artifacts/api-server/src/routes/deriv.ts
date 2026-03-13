import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/deriv/session", (_req, res) => {
  const rawReal = process.env.DERIV_API_TOKEN;
  const rawDemo = process.env.DERIV_DEMO_TOKEN;
  const realToken = rawReal ? rawReal.trim() : null;
  const demoToken = rawDemo ? rawDemo.trim() : null;
  const appId = parseInt(process.env.DERIV_APP_ID || "1089");
  // Primary token: prefer real, fall back to demo
  const token = realToken || demoToken;
  res.json({
    app_id: appId,
    token,
    real_token: realToken,
    demo_token: demoToken,
    configured: !!token,
    server: "wss://ws.derivws.com/websockets/v3",
  });
});

export default router;
