import { useEffect, useRef, useState, useCallback } from "react";

export interface DerivTick {
  symbol: string;
  quote: number;
  epoch: number;
  pip_size: number;
}

export interface DerivBalance {
  balance: number;
  currency: string;
  loginid: string;
  account_type?: string;
  is_virtual?: boolean;
}

export interface DerivAccount {
  loginid: string;
  is_virtual: number;
  currency: string;
  token: string;
}

export interface DerivProposal {
  id: string;
  ask_price: number;
  display_value: string;
  payout: number;
  spot: number;
  spot_time: number;
}

export interface DerivContract {
  contract_id: number;
  contract_type: string;
  symbol: string;
  buy_price: number;
  current_value?: number;
  profit?: number;
  profit_percentage?: number;
  status: string;
  entry_spot?: number;
  current_spot?: number;
  is_sold: boolean;
  date_start: number;
  date_expiry?: number;
  shortcode?: string;
  growth_rate?: number;
  tick_count?: number;
  current_tick?: number;
}

export interface DerivTrade {
  transaction_id: number;
  contract_id: number;
  contract_type: string;
  symbol: string;
  buy_price: number;
  sell_price?: number;
  profit?: number;
  status: string;
  purchase_time: number;
}

type DerivWSStatus = "disconnected" | "connecting" | "connected" | "authorized" | "error";

function getLastDigit(quote: number, pipSize = 5): number {
  const str = quote.toFixed(pipSize);
  return parseInt(str[str.length - 1]);
}

const DERIV_SERVER = "wss://ws.derivws.com/websockets/v3";
const APP_ID = 1089;
const PING_INTERVAL = 25_000;
const RECONNECT_DELAY = 3_000;

export function useDerivWS() {
  const ws = useRef<WebSocket | null>(null);
  const pingTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intentionalClose = useRef(false);

  const [status, setStatus] = useState<DerivWSStatus>("disconnected");
  const [error, setError] = useState<string | null>(null);
  const [balance, setBalance] = useState<DerivBalance | null>(null);
  const [accounts, setAccounts] = useState<DerivAccount[]>([]);
  const [ticks, setTicks] = useState<Record<string, DerivTick>>({});
  const [tickHistory, setTickHistory] = useState<Record<string, number[]>>({});
  const [priceHistory, setPriceHistory] = useState<Record<string, number[]>>({});
  const [openContracts, setOpenContracts] = useState<DerivContract[]>([]);
  const [recentTrades, setRecentTrades] = useState<DerivTrade[]>([]);

  const pendingCallbacks = useRef<Map<string, (msg: Record<string, unknown>) => void>>(new Map());
  const reqId = useRef(1);
  // Track which contract IDs already have an active POC subscription so we
  // never double-subscribe (which causes duplicate settlement messages)
  const pocSubscribedIds = useRef<Set<number>>(new Set());
  // Track which contract IDs have already been recorded in recentTrades so
  // duplicate settlement messages don't create extra history entries
  const settledIds = useRef<Set<number>>(new Set());
  const sessionConfig = useRef<{
    app_id: number;
    token: string;
    real_token: string | null;
    demo_token: string | null;
    server: string;
  } | null>(null);
  const tickSubscriptions = useRef<Set<string>>(new Set());

  const clearPing = () => {
    if (pingTimer.current) { clearInterval(pingTimer.current); pingTimer.current = null; }
  };
  const clearReconnect = () => {
    if (reconnectTimer.current) { clearTimeout(reconnectTimer.current); reconnectTimer.current = null; }
  };

  const send = useCallback((payload: Record<string, unknown>, callback?: (msg: Record<string, unknown>) => void): string => {
    const id = String(reqId.current++);
    const msg = { ...payload, req_id: parseInt(id) };
    if (callback) pendingCallbacks.current.set(id, callback);
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(msg));
    }
    return id;
  }, []);

  const resubscribeAllTicks = useCallback(() => {
    tickSubscriptions.current.forEach(symbol => {
      send({ ticks: symbol, subscribe: 1 });
    });
  }, [send]);

  const handleMessage = useCallback((raw: string) => {
    let msg: Record<string, unknown>;
    try { msg = JSON.parse(raw); } catch { return; }

    const msgType = msg.msg_type as string;
    const reqIdStr = String(msg.req_id);

    if (pendingCallbacks.current.has(reqIdStr)) {
      const cb = pendingCallbacks.current.get(reqIdStr)!;
      pendingCallbacks.current.delete(reqIdStr);
      cb(msg);
    }

    if (msg.error) {
      const err = msg.error as Record<string, unknown>;
      const code = err.code as string;
      if (code !== "AlreadySubscribed") {
        setError(String(err.message || "Unknown Deriv error"));
      }
      return;
    }

    if (msgType === "authorize") {
      const auth = msg.authorize as Record<string, unknown>;
      const isVirtual = !!(auth.is_virtual);
      setStatus("authorized");
      setBalance({
        balance: (auth.balance as number) || 0,
        currency: (auth.currency as string) || "USD",
        loginid: (auth.loginid as string) || "",
        account_type: isVirtual ? "demo" : "real",
        is_virtual: isVirtual,
      });
      setError(null);
      const accountList = (auth.account_list as Record<string, unknown>[]) || [];
      setAccounts(accountList.map(a => ({
        loginid: a.loginid as string,
        is_virtual: a.is_virtual as number,
        currency: a.currency as string,
        token: a.token as string,
      })));
      // Always refresh data + re-subscribe ticks on any authorization (initial or account switch)
      send({ balance: 1, subscribe: 1 });
      send({ portfolio: 1 });
      resubscribeAllTicks();
    }

    if (msgType === "balance") {
      const b = msg.balance as Record<string, unknown>;
      setBalance(prev => prev ? { ...prev, balance: b.balance as number, currency: b.currency as string } : null);
    }

    if (msgType === "tick") {
      const tick = msg.tick as Record<string, unknown>;
      const symbol = tick.symbol as string;
      const quote = tick.quote as number;
      const pipSize = typeof tick.pip_size === "number" ? tick.pip_size : 5;
      const lastDigit = getLastDigit(quote, pipSize);
      setTicks(prev => ({
        ...prev,
        [symbol]: { symbol, quote, epoch: tick.epoch as number, pip_size: tick.pip_size as number },
      }));
      setTickHistory(prev => {
        const existing = prev[symbol] || [];
        return { ...prev, [symbol]: [...existing, lastDigit].slice(-500) };
      });
      setPriceHistory(prev => {
        const existing = prev[symbol] || [];
        return { ...prev, [symbol]: [...existing, quote].slice(-200) };
      });
    }

    if (msgType === "portfolio") {
      const portfolio = msg.portfolio as Record<string, unknown>;
      const contracts = (portfolio.contracts as Record<string, unknown>[]) || [];
      const portfolioIds = new Set(contracts.map(c => c.contract_id as number));

      setOpenContracts(prev => {
        // Remove any contract no longer in the portfolio — it has settled
        const stillOpen = prev.filter(c => portfolioIds.has(c.contract_id));
        // Add new ones we don't already have
        const existingIds = new Set(stillOpen.map(c => c.contract_id));
        const fresh = contracts
          .filter(c => !existingIds.has(c.contract_id as number))
          .map(c => ({
            contract_id: c.contract_id as number,
            contract_type: c.contract_type as string,
            symbol: c.underlying as string,
            buy_price: c.buy_price as number,
            status: "open",
            is_sold: false,
            date_start: c.date_start as number,
          }));
        return [...stillOpen, ...fresh];
      });
      // Subscribe to live settlement only for contracts not already subscribed
      contracts.forEach(c => {
        const cid = c.contract_id as number;
        if (!pocSubscribedIds.current.has(cid)) {
          pocSubscribedIds.current.add(cid);
          send({ proposal_open_contract: 1, contract_id: cid, subscribe: 1 });
        }
      });
    }

    if (msgType === "proposal_open_contract") {
      const poc = msg.proposal_open_contract as Record<string, unknown>;
      if (!poc) return;
      const cid = poc.contract_id as number;
      const pocStatus = poc.status as string;
      // Treat as settled when explicitly sold, expired, or status is final
      const isSettled = !!(poc.is_sold) || !!(poc.is_expired) || pocStatus === "won" || pocStatus === "lost";

      if (isSettled) {
        // Ignore duplicate settlement messages for the same contract
        if (settledIds.current.has(cid)) return;
        settledIds.current.add(cid);
        pocSubscribedIds.current.delete(cid); // allow re-subscription if same contract ID reused

        const profit = poc.profit as number;
        const newTrade: DerivTrade = {
          transaction_id: poc.transaction_ids
            ? (poc.transaction_ids as Record<string, number>).sell || 0
            : 0,
          contract_id: cid,
          contract_type: poc.contract_type as string,
          symbol: poc.underlying as string,
          buy_price: poc.buy_price as number,
          sell_price: poc.sell_price as number,
          profit,
          status: profit >= 0 ? "won" : "lost",
          purchase_time: poc.purchase_time as number,
        };
        setRecentTrades(trades => [newTrade, ...trades].slice(0, 50));
        setOpenContracts(prev => prev.filter(c => c.contract_id !== cid));
        // Refresh balance once per settled contract
        send({ balance: 1 });
      } else {
        setOpenContracts(prev => {
          const filtered = prev.filter(c => c.contract_id !== cid);
          filtered.push({
            contract_id: cid,
            contract_type: poc.contract_type as string,
            symbol: poc.underlying as string,
            buy_price: poc.buy_price as number,
            current_value: poc.bid_price as number,
            profit: poc.profit as number,
            profit_percentage: poc.profit_percentage as number,
            status: (poc.status as string) || "open",
            entry_spot: poc.entry_spot as number,
            current_spot: poc.current_spot as number,
            is_sold: false,
            date_start: poc.date_start as number,
            date_expiry: poc.date_expiry as number,
            shortcode: poc.shortcode as string,
            growth_rate: poc.growth_rate as number,
            tick_count: poc.tick_count as number,
            current_tick: poc.current_tick as number,
          });
          return filtered;
        });
      }
    }

    // profit_table is intentionally not handled — trade history is built
    // exclusively from live proposal_open_contract settlements to keep
    // history session-pure (no historical server data, no $0 entries).
  }, []);

  const openSocket = useCallback((token: string, appId: number, server: string) => {
    clearPing();
    if (ws.current && ws.current.readyState !== WebSocket.CLOSED) {
      ws.current.close();
    }

    setStatus("connecting");
    const socket = new WebSocket(`${server}?app_id=${appId}`);
    ws.current = socket;

    socket.onopen = () => {
      // Start keepalive ping
      pingTimer.current = setInterval(() => {
        if (ws.current?.readyState === WebSocket.OPEN) {
          ws.current.send(JSON.stringify({ ping: 1 }));
        }
      }, PING_INTERVAL);

      const cfg = sessionConfig.current;
      const fallbackToken = cfg && cfg.token !== cfg.demo_token ? cfg.demo_token : null;

      // Authorize — handleMessage will handle subscriptions after success
      send({ authorize: token }, (msg) => {
        if (msg.error) {
          const errMsg = (msg.error as Record<string, unknown>).message as string;
          const isInvalidToken = errMsg?.toLowerCase().includes("invalid") || errMsg?.toLowerCase().includes("token");

          // Auto-fallback: if the real token is expired/invalid and a demo token is available, retry
          if (isInvalidToken && fallbackToken) {
            console.warn("[DerivWS] Primary token invalid, retrying with demo token…");
            if (sessionConfig.current) {
              sessionConfig.current = { ...sessionConfig.current, token: fallbackToken };
            }
            send({ authorize: fallbackToken });
            return;
          }

          clearPing();
          const hint = isInvalidToken
            ? `${errMsg}. Your Deriv API token has expired — please generate a new token at app.deriv.com and update it in Settings.`
            : errMsg;
          setError(hint);
          setStatus("error");
        }
      });
    };

    socket.onmessage = (e) => handleMessage(e.data);

    socket.onerror = () => {
      setStatus("error");
      setError("WebSocket connection failed — check your internet connection");
    };

    socket.onclose = () => {
      clearPing();
      ws.current = null;

      if (!intentionalClose.current) {
        setStatus("connecting");
        clearReconnect();
        reconnectTimer.current = setTimeout(() => {
          const cfg = sessionConfig.current;
          if (cfg) openSocket(cfg.token, cfg.app_id, cfg.server);
        }, RECONNECT_DELAY);
      } else {
        setStatus("disconnected");
      }
    };
  }, [send, handleMessage, resubscribeAllTicks]);

  const connect = useCallback(async () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) return;
    clearReconnect();
    intentionalClose.current = false;

    try {
      const localReal = localStorage.getItem("deriv_real_token")?.trim() || null;
      const localDemo = localStorage.getItem("deriv_demo_token")?.trim() || null;

      let finalReal: string | null;
      let finalDemo: string | null;
      let appId: number;
      let server: string;

      if (localReal || localDemo) {
        finalReal = localReal;
        finalDemo = localDemo;
        appId = APP_ID;
        server = DERIV_SERVER;
      } else {
        const res = await fetch("/api/deriv/session");
        const config = await res.json();
        if (!config.configured) {
          setError("No API token configured. Go to Settings to add your Deriv API token.");
          return;
        }
        finalReal = config.real_token || null;
        finalDemo = config.demo_token || null;
        appId = config.app_id;
        server = config.server;
      }

      const primaryToken = finalReal || finalDemo;
      if (!primaryToken) {
        setError("No API token available. Go to Settings to add your Deriv API token.");
        return;
      }

      sessionConfig.current = {
        app_id: appId,
        token: primaryToken,
        real_token: finalReal,
        demo_token: finalDemo,
        server,
      };

      openSocket(primaryToken, appId, server);
    } catch {
      setError("Failed to fetch session config from server");
      setStatus("error");
    }
  }, [openSocket]);

  const switchAccount = useCallback((token: string) => {
    if (!token) return;
    clearReconnect();
    intentionalClose.current = false;

    setTicks({});
    setTickHistory({});
    setOpenContracts([]);
    setRecentTrades([]);
    setBalance(null);
    setError(null);
    pendingCallbacks.current.clear();
    pocSubscribedIds.current.clear();
    settledIds.current.clear();

    if (sessionConfig.current) {
      sessionConfig.current = { ...sessionConfig.current, token };
    }

    if (ws.current?.readyState === WebSocket.OPEN) {
      send({ authorize: token }, (msg) => {
        if (msg.error) {
          const errMsg = (msg.error as Record<string, unknown>).message as string;
          setError(`Account switch failed: ${errMsg}`);
          setStatus("error");
        }
      });
    } else {
      const cfg = sessionConfig.current;
      if (cfg) openSocket(token, cfg.app_id, cfg.server);
    }
  }, [send, openSocket]);

  const switchToDemo = useCallback(() => {
    const token = sessionConfig.current?.demo_token;
    if (!token) { setError("No demo token configured. Add DERIV_DEMO_TOKEN to your secrets."); return; }
    switchAccount(token);
  }, [switchAccount]);

  const switchToReal = useCallback(() => {
    const token = sessionConfig.current?.real_token;
    if (!token) { setError("No real token configured. Add DERIV_API_TOKEN to your secrets."); return; }
    switchAccount(token);
  }, [switchAccount]);

  const hasDemoToken = useCallback(() => !!sessionConfig.current?.demo_token, []);
  const hasRealToken = useCallback(() => !!sessionConfig.current?.real_token, []);

  const disconnect = useCallback(() => {
    intentionalClose.current = true;
    clearPing();
    clearReconnect();
    ws.current?.close();
    ws.current = null;
    setStatus("disconnected");
    setBalance(null);
    setAccounts([]);
    tickSubscriptions.current.clear();
    pendingCallbacks.current.clear();
  }, []);

  const subscribeTicks = useCallback((symbol: string) => {
    if (tickSubscriptions.current.has(symbol)) return;
    tickSubscriptions.current.add(symbol);
    send({ ticks: symbol, subscribe: 1 });
  }, [send]);

  const getProposal = useCallback((params: Record<string, unknown>): Promise<DerivProposal> => {
    return new Promise((resolve, reject) => {
      send({ proposal: 1, ...params }, (msg) => {
        if (msg.error) return reject((msg.error as Record<string, unknown>).message);
        const p = msg.proposal as Record<string, unknown>;
        resolve({
          id: p.id as string,
          ask_price: p.ask_price as number,
          display_value: p.display_value as string,
          payout: p.payout as number,
          spot: p.spot as number,
          spot_time: p.spot_time as number,
        });
      });
    });
  }, [send]);

  const buyContract = useCallback((params: Record<string, unknown>, price: number): Promise<{ contract_id: number; buy_price: number }> => {
    return new Promise((resolve, reject) => {
      send({ buy: 1, price, parameters: params }, (msg) => {
        if (msg.error) return reject((msg.error as Record<string, unknown>).message);
        const buy = msg.buy as Record<string, unknown>;
        if (!buy) return reject("No buy response from server");
        const contractId = buy.contract_id as number;
        resolve({ contract_id: contractId, buy_price: buy.buy_price as number });
        // Subscribe to live settlement — only once per contract ID
        if (!pocSubscribedIds.current.has(contractId)) {
          pocSubscribedIds.current.add(contractId);
          send({ proposal_open_contract: 1, contract_id: contractId, subscribe: 1 });
        }
        // Aggressive portfolio polls as a fallback safety net — clears any contract
        // that slips through if the proposal_open_contract subscription is missed.
        // Short intervals catch 1-tick contracts that settle in ~1s.
        [1500, 3000, 6000, 12000].forEach(delay => {
          setTimeout(() => {
            send({ portfolio: 1 });
            send({ balance: 1 });
          }, delay);
        });
      });
    });
  }, [send]);

  const clearRecentTrades = useCallback(() => {
    setRecentTrades([]);
  }, []);

  const sellContract = useCallback((contractId: number): Promise<void> => {
    return new Promise((resolve, reject) => {
      send({ sell: contractId, price: 0 }, (msg) => {
        if (msg.error) return reject((msg.error as Record<string, unknown>).message);
        // Immediately refresh balance after early sell
        send({ balance: 1 });
        resolve();
      });
    });
  }, [send]);

  const refreshPortfolio = useCallback(() => {
    send({ portfolio: 1 });
    send({ balance: 1 });
  }, [send]);

  useEffect(() => {
    connect();
    return () => {
      intentionalClose.current = true;
      clearPing();
      clearReconnect();
      ws.current?.close();
    };
  }, []);

  return {
    status,
    error,
    balance,
    accounts,
    ticks,
    tickHistory,
    priceHistory,
    openContracts,
    recentTrades,
    connect,
    disconnect,
    switchAccount,
    switchToDemo,
    switchToReal,
    hasDemoToken,
    hasRealToken,
    subscribeTicks,
    getProposal,
    buyContract,
    sellContract,
    clearRecentTrades,
    refreshPortfolio,
  };
}
