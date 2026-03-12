import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/deriv/session", (_req, res) => {
  const token = process.env.DERIV_API_TOKEN;
  const appId = parseInt(process.env.DERIV_APP_ID || "36544");
  res.json({
    app_id: appId,
    token: token || null,
    configured: !!token,
    server: "wss://ws.derivws.com/websockets/v3",
  });
});

export default router;
