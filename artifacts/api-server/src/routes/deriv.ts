import { Router, type IRouter } from "express";
import WebSocket from "ws";

const router: IRouter = Router();

function testDerivToken(token: string, appId: number): Promise<{ valid: boolean; loginid?: string; is_virtual?: boolean; error?: string }> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ valid: false, error: "Connection timed out" }), 8000);
    try {
      const ws = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${appId}`);
      ws.on("open", () => {
        ws.send(JSON.stringify({ authorize: token, req_id: 1 }));
      });
      ws.on("message", (data: Buffer) => {
        clearTimeout(timer);
        try {
          const msg = JSON.parse(data.toString());
          if (msg.error) {
            resolve({ valid: false, error: msg.error.message });
          } else if (msg.msg_type === "authorize" && msg.authorize) {
            resolve({
              valid: true,
              loginid: msg.authorize.loginid,
              is_virtual: !!msg.authorize.is_virtual,
            });
          }
        } catch {
          resolve({ valid: false, error: "Parse error" });
        }
        ws.close();
      });
      ws.on("error", (e: Error) => {
        clearTimeout(timer);
        resolve({ valid: false, error: e.message });
        ws.close();
      });
    } catch (e) {
      clearTimeout(timer);
      resolve({ valid: false, error: String(e) });
    }
  });
}

router.get("/deriv/session", (_req, res) => {
  const rawReal = process.env.DERIV_API_TOKEN;
  const rawDemo = process.env.DERIV_DEMO_TOKEN;
  const realToken = rawReal ? rawReal.trim() : null;
  const demoToken = rawDemo ? rawDemo.trim() : null;
  const appId = parseInt(process.env.DERIV_APP_ID || "1089");
  // Use whichever token is available; if both are identical, only expose demo slot
  const token = demoToken || realToken;
  const effectiveReal = realToken && realToken !== demoToken ? realToken : null;
  res.json({
    app_id: appId,
    token,
    real_token: effectiveReal,
    demo_token: demoToken,
    configured: !!token,
    server: "wss://ws.derivws.com/websockets/v3",
  });
});

// Validate both tokens and return their status — useful for debugging
router.get("/deriv/validate", async (_req, res) => {
  const rawReal = process.env.DERIV_API_TOKEN;
  const rawDemo = process.env.DERIV_DEMO_TOKEN;
  const realToken = rawReal ? rawReal.trim() : null;
  const demoToken = rawDemo ? rawDemo.trim() : null;
  const appId = parseInt(process.env.DERIV_APP_ID || "1089");

  const [realResult, demoResult] = await Promise.all([
    realToken ? testDerivToken(realToken, appId) : Promise.resolve({ valid: false, error: "No real token" }),
    demoToken ? testDerivToken(demoToken, appId) : Promise.resolve({ valid: false, error: "No demo token" }),
  ]);

  res.json({
    real: { token_suffix: realToken?.slice(-4) || "none", ...realResult },
    demo: { token_suffix: demoToken?.slice(-4) || "none", ...demoResult },
  });
});

export default router;
