import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion, AnimatePresence } from "framer-motion";
import {
  Settings2, Eye, EyeOff, CheckCircle2, AlertCircle, Save, Wifi,
  KeyRound, Trash2, RefreshCw, ShieldCheck, Info,
} from "lucide-react";

const LS_REAL = "deriv_real_token";
const LS_DEMO = "deriv_demo_token";

type TokenStatus = "idle" | "testing" | "valid" | "invalid";

interface TokenState {
  value: string;
  show: boolean;
  status: TokenStatus;
  loginid?: string;
  isVirtual?: boolean;
  error?: string;
}

async function validateToken(token: string): Promise<{ valid: boolean; loginid?: string; is_virtual?: boolean; error?: string }> {
  return new Promise(resolve => {
    const APP_ID = 1089;
    const ws = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${APP_ID}`);
    const timer = setTimeout(() => { ws.close(); resolve({ valid: false, error: "Connection timed out" }); }, 8000);
    ws.onopen = () => ws.send(JSON.stringify({ authorize: token.trim(), req_id: 1 }));
    ws.onmessage = (e) => {
      clearTimeout(timer);
      try {
        const msg = JSON.parse(e.data);
        if (msg.error) resolve({ valid: false, error: msg.error.message });
        else if (msg.authorize) resolve({ valid: true, loginid: msg.authorize.loginid, is_virtual: !!msg.authorize.is_virtual });
        else resolve({ valid: false, error: "Unexpected response" });
      } catch { resolve({ valid: false, error: "Parse error" }); }
      ws.close();
    };
    ws.onerror = () => { clearTimeout(timer); resolve({ valid: false, error: "WebSocket error" }); };
  });
}

function TokenField({
  label, description, tokenState, onChange, onToggleShow, onTest, onClear, placeholder
}: {
  label: string;
  description: string;
  tokenState: TokenState;
  onChange: (v: string) => void;
  onToggleShow: () => void;
  onTest: () => void;
  onClear: () => void;
  placeholder: string;
}) {
  const statusColors: Record<TokenStatus, string> = {
    idle: "border-border/50",
    testing: "border-yellow-500/50",
    valid: "border-emerald-500/50",
    invalid: "border-red-500/50",
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-semibold text-foreground">{label}</Label>
        {tokenState.status === "valid" && (
          <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {tokenState.loginid} {tokenState.isVirtual ? "(Demo)" : "(Real)"}
          </span>
        )}
        {tokenState.status === "invalid" && (
          <span className="text-xs text-red-400 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            {tokenState.error || "Invalid token"}
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{description}</p>
      <div className="flex gap-2">
        <div className={`relative flex-1 rounded-xl border ${statusColors[tokenState.status]} transition-colors bg-secondary/30`}>
          <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type={tokenState.show ? "text" : "password"}
            value={tokenState.value}
            onChange={e => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full bg-transparent pl-10 pr-10 py-2.5 text-sm font-mono text-foreground outline-none placeholder:text-muted-foreground/40"
          />
          <button
            type="button"
            onClick={onToggleShow}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            {tokenState.show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onTest}
          disabled={!tokenState.value.trim() || tokenState.status === "testing"}
          className="border-border/50 hover:border-primary/40 hover:bg-primary/5 gap-1.5 px-3"
        >
          {tokenState.status === "testing"
            ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            : <Wifi className="w-3.5 h-3.5" />}
          Test
        </Button>
        {tokenState.value && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="text-muted-foreground hover:text-red-400 px-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [saved, setSaved] = useState(false);
  const [realToken, setRealToken] = useState<TokenState>({ value: "", show: false, status: "idle" });
  const [demoToken, setDemoToken] = useState<TokenState>({ value: "", show: false, status: "idle" });

  useEffect(() => {
    const r = localStorage.getItem(LS_REAL) || "";
    const d = localStorage.getItem(LS_DEMO) || "";
    if (r) setRealToken(prev => ({ ...prev, value: r }));
    if (d) setDemoToken(prev => ({ ...prev, value: d }));
  }, []);

  const testToken = async (which: "real" | "demo") => {
    const token = which === "real" ? realToken.value.trim() : demoToken.value.trim();
    if (!token) return;
    const setter = which === "real" ? setRealToken : setDemoToken;
    setter(prev => ({ ...prev, status: "testing" }));
    const result = await validateToken(token);
    setter(prev => ({
      ...prev,
      status: result.valid ? "valid" : "invalid",
      loginid: result.loginid,
      isVirtual: result.is_virtual,
      error: result.error,
    }));
  };

  const handleSave = () => {
    if (realToken.value.trim()) localStorage.setItem(LS_REAL, realToken.value.trim());
    else localStorage.removeItem(LS_REAL);
    if (demoToken.value.trim()) localStorage.setItem(LS_DEMO, demoToken.value.trim());
    else localStorage.removeItem(LS_DEMO);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleClear = (which: "real" | "demo") => {
    const key = which === "real" ? LS_REAL : LS_DEMO;
    localStorage.removeItem(key);
    const setter = which === "real" ? setRealToken : setDemoToken;
    setter({ value: "", show: false, status: "idle" });
  };

  const hasChanges = (realToken.value.trim() !== (localStorage.getItem(LS_REAL) || "")) ||
                     (demoToken.value.trim() !== (localStorage.getItem(LS_DEMO) || ""));

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Header */}
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground flex items-center gap-3">
            <Settings2 className="w-8 h-8 text-primary" />
            Settings
          </h1>
          <p className="text-muted-foreground mt-1">Configure your Deriv API tokens to connect to your account</p>
        </div>

        {/* Info banner */}
        <div className="flex gap-3 p-4 bg-primary/5 border border-primary/20 rounded-2xl">
          <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="text-sm text-muted-foreground space-y-1">
            <p className="text-foreground font-medium">How to get your API tokens</p>
            <ol className="list-decimal list-inside space-y-0.5 text-xs">
              <li>Log into <strong className="text-foreground">app.deriv.com</strong></li>
              <li>Go to <strong className="text-foreground">Account Settings → API Token</strong></li>
              <li>Create a token with <strong className="text-foreground">Read</strong> + <strong className="text-foreground">Trade</strong> permissions</li>
              <li>For Demo, first switch to your Virtual account, then create a separate token</li>
            </ol>
            <p className="mt-1.5 text-xs">Tokens are saved locally in your browser and never sent to any server.</p>
          </div>
        </div>

        {/* Token config card */}
        <div className="glass-card p-6 rounded-2xl border border-border/30 space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <h2 className="font-display font-bold text-foreground">API Tokens</h2>
          </div>

          <TokenField
            label="Real Account Token"
            description="Token for your live trading account. Use with caution — real money."
            tokenState={realToken}
            onChange={v => setRealToken(prev => ({ ...prev, value: v, status: "idle" }))}
            onToggleShow={() => setRealToken(prev => ({ ...prev, show: !prev.show }))}
            onTest={() => testToken("real")}
            onClear={() => handleClear("real")}
            placeholder="Enter your real account API token"
          />

          <div className="border-t border-border/20" />

          <TokenField
            label="Demo Account Token"
            description="Token for your virtual/demo account. Safe for testing strategies."
            tokenState={demoToken}
            onChange={v => setDemoToken(prev => ({ ...prev, value: v, status: "idle" }))}
            onToggleShow={() => setDemoToken(prev => ({ ...prev, show: !prev.show }))}
            onTest={() => testToken("demo")}
            onClear={() => handleClear("demo")}
            placeholder="Enter your demo account API token"
          />

          <div className="flex items-center gap-3 pt-2">
            <Button
              onClick={handleSave}
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-6"
            >
              <Save className="w-4 h-4" />
              Save Tokens
            </Button>
            <AnimatePresence>
              {saved && (
                <motion.span
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-sm text-emerald-400 flex items-center gap-1.5 font-medium"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Tokens saved — refresh the Deriv Trading page to reconnect
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Priority note */}
        <div className="p-4 bg-secondary/30 border border-border/20 rounded-2xl text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-foreground text-sm">Token Priority</p>
          <p>Tokens you save here take priority over any server-configured tokens. This lets anyone with access to this app use their own Deriv account credentials securely.</p>
          <p className="mt-1">To reset and use the server defaults, clear both tokens above and save.</p>
        </div>

      </div>
    </Layout>
  );
}
