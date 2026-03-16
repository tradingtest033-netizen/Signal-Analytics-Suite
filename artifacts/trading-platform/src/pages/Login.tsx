import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  KeyRound, Eye, EyeOff, Wifi, CheckCircle2, AlertCircle,
  RefreshCw, ArrowRight, Info, Shield,
} from "lucide-react";

const LS_REAL = "deriv_real_token";
const LS_DEMO = "deriv_demo_token";

type Status = "idle" | "testing" | "valid" | "invalid";

async function validateToken(token: string): Promise<{ valid: boolean; loginid?: string; is_virtual?: boolean; error?: string }> {
  return new Promise(resolve => {
    const ws = new WebSocket("wss://ws.derivws.com/websockets/v3?app_id=1089");
    const timer = setTimeout(() => { ws.close(); resolve({ valid: false, error: "Connection timed out" }); }, 9000);
    ws.onopen = () => ws.send(JSON.stringify({ authorize: token.trim(), req_id: 1 }));
    ws.onmessage = (e) => {
      clearTimeout(timer);
      try {
        const msg = JSON.parse(e.data);
        if (msg.error)       resolve({ valid: false, error: msg.error.message });
        else if (msg.authorize) resolve({ valid: true, loginid: msg.authorize.loginid, is_virtual: !!msg.authorize.is_virtual });
        else                 resolve({ valid: false, error: "Unexpected response" });
      } catch { resolve({ valid: false, error: "Parse error" }); }
      ws.close();
    };
    ws.onerror = () => { clearTimeout(timer); resolve({ valid: false, error: "WebSocket error" }); };
  });
}

interface FieldState { value: string; show: boolean; status: Status; loginid?: string; is_virtual?: boolean; error?: string }
const INIT: FieldState = { value: "", show: false, status: "idle" };

export default function LoginPage() {
  const [, navigate] = useLocation();
  const [real, setReal]         = useState<FieldState>(INIT);
  const [demo, setDemo]         = useState<FieldState>(INIT);
  const [launching, setLaunching] = useState(false);
  const [showInfo, setShowInfo]  = useState(false);
  const [globalError, setGlobalError] = useState("");

  useEffect(() => {
    const r = localStorage.getItem(LS_REAL) || "";
    const d = localStorage.getItem(LS_DEMO) || "";
    if (r) setReal(prev => ({ ...prev, value: r }));
    if (d) setDemo(prev => ({ ...prev, value: d }));
  }, []);

  const testField = async (which: "real" | "demo") => {
    const token = (which === "real" ? real.value : demo.value).trim();
    if (!token) return;
    const set = which === "real" ? setReal : setDemo;
    set(prev => ({ ...prev, status: "testing" }));
    const res = await validateToken(token);
    set(prev => ({ ...prev, status: res.valid ? "valid" : "invalid", loginid: res.loginid, is_virtual: res.is_virtual, error: res.error }));
  };

  const handleLaunch = async () => {
    setGlobalError("");
    const r = real.value.trim();
    const d = demo.value.trim();
    if (!r && !d) { setGlobalError("Please enter at least one API token to continue."); return; }

    setLaunching(true);

    if (r) {
      if (real.status !== "valid") {
        const res = await validateToken(r);
        setReal(prev => ({ ...prev, status: res.valid ? "valid" : "invalid", loginid: res.loginid, is_virtual: res.is_virtual, error: res.error }));
        if (!res.valid) { setGlobalError("Real account token is invalid: " + (res.error || "Unknown error")); setLaunching(false); return; }
      }
      localStorage.setItem(LS_REAL, r);
    } else {
      localStorage.removeItem(LS_REAL);
    }

    if (d) {
      if (demo.status !== "valid") {
        const res = await validateToken(d);
        setDemo(prev => ({ ...prev, status: res.valid ? "valid" : "invalid", loginid: res.loginid, is_virtual: res.is_virtual, error: res.error }));
        if (!res.valid) { setGlobalError("Demo account token is invalid: " + (res.error || "Unknown error")); setLaunching(false); return; }
      }
      localStorage.setItem(LS_DEMO, d);
    } else {
      localStorage.removeItem(LS_DEMO);
    }

    navigate("/");
  };

  const statusBorder: Record<Status, string> = {
    idle: "border-white/10", testing: "border-amber-500/60",
    valid: "border-emerald-500/60", invalid: "border-red-500/60",
  };
  const statusGlow: Record<Status, string> = {
    idle: "", testing: "shadow-[0_0_0_1px_rgba(245,158,11,0.2)]",
    valid: "shadow-[0_0_0_1px_rgba(16,185,129,0.2)]", invalid: "shadow-[0_0_0_1px_rgba(239,68,68,0.2)]",
  };

  const canLaunch = (real.value.trim() || demo.value.trim()) !== "" && !launching;

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#04060f] relative overflow-hidden">

      {/* Ambient glows */}
      <div className="absolute top-[-10%] left-[20%] w-[600px] h-[600px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[10%] w-[500px] h-[500px] bg-amber-500/8 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute inset-0 opacity-[0.025] pointer-events-none"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.15'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md mx-4"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-amber-500 flex items-center justify-center shadow-xl shadow-violet-500/25">
              <svg viewBox="0 0 20 20" fill="none" className="w-6 h-6">
                <path d="M3 10L10 3l7 7-7 7-7-7z" fill="white" fillOpacity={0.95} />
              </svg>
            </div>
            <div className="text-left">
              <h1 className="font-bold text-2xl text-white leading-tight">
                Code<span className="text-violet-400">6ixai</span>
              </h1>
              <p className="text-[10px] text-gray-500 uppercase tracking-[0.18em] font-mono">Pro Suite · 3.0</p>
            </div>
          </div>
          <p className="text-gray-400 text-sm">Connect your Deriv account to begin trading</p>
        </div>

        {/* Card */}
        <div className="bg-white/[0.03] border border-white/[0.08] rounded-3xl p-7 backdrop-blur-xl shadow-2xl shadow-black/40 space-y-5">

          {/* Real token */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Real Account Token</label>
              {real.status === "valid" && (
                <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />{real.loginid} · Live
                </span>
              )}
              {real.status === "invalid" && (
                <span className="text-[10px] text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />{real.error}
                </span>
              )}
            </div>
            <div className={`flex gap-2 rounded-2xl border ${statusBorder[real.status]} ${statusGlow[real.status]} bg-white/[0.04] transition-all duration-200 px-3.5 py-2.5`}>
              <KeyRound className="w-4 h-4 text-gray-500 shrink-0 self-center" />
              <input
                type={real.show ? "text" : "password"}
                value={real.value}
                onChange={e => setReal(prev => ({ ...prev, value: e.target.value, status: "idle" }))}
                onKeyDown={e => e.key === "Enter" && handleLaunch()}
                placeholder="Enter your real account API token"
                className="flex-1 bg-transparent text-sm font-mono text-white placeholder:text-gray-600 outline-none min-w-0"
                autoComplete="off"
                spellCheck={false}
              />
              <button onClick={() => setReal(prev => ({ ...prev, show: !prev.show }))} className="text-gray-500 hover:text-gray-300 transition-colors shrink-0">
                {real.show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              {real.value.trim() && (
                <button onClick={() => testField("real")} disabled={real.status === "testing"} className="text-gray-500 hover:text-amber-400 transition-colors shrink-0">
                  {real.status === "testing" ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Wifi className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>

          {/* Demo token */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Demo Account Token <span className="text-gray-600 font-normal normal-case">(optional)</span>
              </label>
              {demo.status === "valid" && (
                <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />{demo.loginid} · Demo
                </span>
              )}
              {demo.status === "invalid" && (
                <span className="text-[10px] text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />{demo.error}
                </span>
              )}
            </div>
            <div className={`flex gap-2 rounded-2xl border ${statusBorder[demo.status]} ${statusGlow[demo.status]} bg-white/[0.04] transition-all duration-200 px-3.5 py-2.5`}>
              <KeyRound className="w-4 h-4 text-gray-500 shrink-0 self-center" />
              <input
                type={demo.show ? "text" : "password"}
                value={demo.value}
                onChange={e => setDemo(prev => ({ ...prev, value: e.target.value, status: "idle" }))}
                onKeyDown={e => e.key === "Enter" && handleLaunch()}
                placeholder="Enter your demo account API token"
                className="flex-1 bg-transparent text-sm font-mono text-white placeholder:text-gray-600 outline-none min-w-0"
                autoComplete="off"
                spellCheck={false}
              />
              <button onClick={() => setDemo(prev => ({ ...prev, show: !prev.show }))} className="text-gray-500 hover:text-gray-300 transition-colors shrink-0">
                {demo.show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              {demo.value.trim() && (
                <button onClick={() => testField("demo")} disabled={demo.status === "testing"} className="text-gray-500 hover:text-amber-400 transition-colors shrink-0">
                  {demo.status === "testing" ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Wifi className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>

          {/* Error */}
          <AnimatePresence>
            {globalError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="flex items-start gap-2 text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl p-3"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />{globalError}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Launch button */}
          <button
            onClick={handleLaunch}
            disabled={!canLaunch}
            className={`w-full flex items-center justify-center gap-2.5 font-semibold text-sm py-3 rounded-2xl transition-all duration-200 ${
              canLaunch
                ? "bg-gradient-to-r from-violet-600 to-violet-500 hover:from-violet-500 hover:to-violet-400 text-white shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 hover:scale-[1.01] active:scale-[0.99]"
                : "bg-white/[0.05] text-gray-600 cursor-not-allowed"
            }`}
          >
            {launching ? (
              <><RefreshCw className="w-4 h-4 animate-spin" />Verifying & connecting…</>
            ) : (
              <><ArrowRight className="w-4 h-4" />Connect & Launch Platform</>
            )}
          </button>

          {/* Info toggle */}
          <button
            onClick={() => setShowInfo(v => !v)}
            className="w-full flex items-center justify-center gap-1.5 text-[11px] text-gray-500 hover:text-gray-300 transition-colors pt-1"
          >
            <Info className="w-3 h-3" />How to get your API token
          </button>

          <AnimatePresence>
            {showInfo && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-violet-500/[0.07] border border-violet-500/15 rounded-2xl p-4 text-xs text-gray-400 space-y-2">
                  <p className="text-violet-300 font-semibold flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" />Getting your Deriv API Token</p>
                  <ol className="space-y-1.5 list-decimal list-inside">
                    <li>Log in to <span className="text-white font-medium">app.deriv.com</span></li>
                    <li>Go to <span className="text-white font-medium">Account Settings → API Token</span></li>
                    <li>Create a token with <span className="text-white font-medium">Read</span> + <span className="text-white font-medium">Trade</span> permissions</li>
                    <li>For Demo, switch to your <span className="text-white font-medium">Virtual account</span> first, then create a separate token</li>
                  </ol>
                  <p className="text-gray-600 mt-2 pt-2 border-t border-white/5">Tokens are stored only in your browser's local storage and are never transmitted to any server.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer note */}
        <p className="text-center text-[10px] text-gray-700 mt-5 font-mono">
          CODE6IXAI PRO SUITE 3.0 · SECURE LOCAL AUTH
        </p>
      </motion.div>
    </div>
  );
}
