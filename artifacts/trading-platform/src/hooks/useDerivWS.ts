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

function getLastDigit(quote: number): number {
  const str = quote.toFixed(5);
  return parseInt(str[str.length - 1]);
}

export function useDerivWS() {
  const ws = useRef<WebSocket | null>(null);
  const [status, setStatus] = useState<DerivWSStatus>("disconnected");
  const [error, setError] = useState<string | null>(null);
  const [balance, setBalance] = useState<DerivBalance | null>(null);
  const [accounts, setAccounts] = useState<DerivAccount[]>([]);
  const [ticks, setTicks] = useState<Record<string, DerivTick>>({});
  const [tickHistory, setTickHistory] = useState<Record<string, number[]>>({});
  const [openContracts, setOpenContracts] = useState<DerivContract[]>([]);
  const [recentTrades, setRecentTrades] = useState<DerivTrade[]>([]);
  const pendingCallbacks = useRef<Map<string, (msg: Record<string, unknown>) => void>>(new Map());
  const reqId = useRef(1);
  const sessionConfig = useRef<{ app_id: number; token: string; real_token: string | null; demo_token: string | null; server: string } | null>(null);
  const tickSubscriptions = useRef<Set<string>>(new Set());

  const send = useCallback((payload: Record<string, unknown>, callback?: (msg: Record<string, unknown>) => void): string => {
    const id = String(reqId.current++);
    const msg = { ...payload, req_id: parseInt(id) };
    if (callback) pendingCallbacks.current.set(id, callback);
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(msg));
    }
    return id;
  }, []);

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
      setError(String(err.message || "Unknown Deriv error"));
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
    }

    if (msgType === "balance") {
      const b = msg.balance as Record<string, unknown>;
      setBalance(prev => prev ? { ...prev, balance: b.balance as number, currency: b.currency as string } : null);
    }

    if (msgType === "tick") {
      const tick = msg.tick as Record<string, unknown>;
      const symbol = tick.symbol as string;
      const quote = tick.quote as number;
      const lastDigit = getLastDigit(quote);
      setTicks(prev => ({
        ...prev,
        [symbol]: {
          symbol,
          quote,
          epoch: tick.epoch as number,
          pip_size: tick.pip_size as number,
        },
      }));
      setTickHistory(prev => {
        const existing = prev[symbol] || [];
        return { ...prev, [symbol]: [...existing, lastDigit].slice(-100) };
      });
    }

    if (msgType === "portfolio") {
      const portfolio = msg.portfolio as Record<string, unknown>;
      const contracts = (portfolio.contracts as Record<string, unknown>[]) || [];
      setOpenContracts(contracts.map(c => ({
        contract_id: c.contract_id as number,
        contract_type: c.contract_type as string,
        symbol: c.underlying as string,
        buy_price: c.buy_price as number,
        status: "open",
        is_sold: false,
        date_start: c.date_start as number,
      })));
    }

    if (msgType === "proposal_open_contract") {
      const poc = msg.proposal_open_contract as Record<string, unknown>;
      if (!poc) return;
      setOpenContracts(prev => {
        const cid = poc.contract_id as number;
        const updated = prev.filter(c => c.contract_id !== cid);
        const isSold = !!(poc.is_sold);
        if (!isSold) {
          updated.push({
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
        } else {
          const profit = poc.profit as number;
          setRecentTrades(trades => {
            const newTrade: DerivTrade = {
              transaction_id: poc.transaction_ids ? (poc.transaction_ids as Record<string, number>).sell || 0 : 0,
              contract_id: cid,
              contract_type: poc.contract_type as string,
              symbol: poc.underlying as string,
              buy_price: poc.buy_price as number,
              sell_price: poc.sell_price as number,
              profit,
              status: profit >= 0 ? "won" : "lost",
              purchase_time: poc.purchase_time as number,
            };
            return [newTrade, ...trades].slice(0, 20);
          });
        }
        return updated;
      });
    }

    if (msgType === "profit_table") {
      const table = msg.profit_table as Record<string, unknown>;
      const transactions = (table.transactions as Record<string, unknown>[]) || [];
      setRecentTrades(transactions.map(t => ({
        transaction_id: t.transaction_id as number,
        contract_id: t.contract_id as number,
        contract_type: t.contract_type as string,
        symbol: t.underlying_symbol as string,
        buy_price: t.buy_price as number,
        sell_price: t.sell_price as number,
        profit: t.profit as number,
        status: (t.profit as number) >= 0 ? "won" : "lost",
        purchase_time: t.purchase_time as number,
      })));
    }
  }, []);

  const connect = useCallback(async () => {
    if (ws.current && ws.current.readyState !== WebSocket.CLOSED) return;
    try {
      // Check localStorage first (user-provided tokens take priority)
      const localReal = localStorage.getItem("deriv_real_token")?.trim() || null;
      const localDemo = localStorage.getItem("deriv_demo_token")?.trim() || null;

      let finalReal: string | null;
      let finalDemo: string | null;
      let appId: number;
      let server: string;

      if (localReal || localDemo) {
        // Use tokens from Settings page
        finalReal = localReal;
        finalDemo = localDemo;
        appId = 1089;
        server = "wss://ws.derivws.com/websockets/v3";
      } else {
        // Fall back to server-configured tokens
        const res = await fetch("/api/deriv/session");
        const config = await res.json();
        if (!config.configured) {
          setError("No API token configured. Go to Settings to add your Deriv API token, or ask the admin to configure one.");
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
      setStatus("connecting");

      const socket = new WebSocket(`${server}?app_id=${appId}`);
      ws.current = socket;

      socket.onopen = () => {
        send({ authorize: primaryToken }, (msg) => {
          if (msg.error) {
            const errMsg = (msg.error as Record<string, unknown>).message as string;
            const hint = errMsg?.includes("validation") || errMsg?.includes("authorize")
              ? `${errMsg}. Please check your token in Settings — it needs Read + Trade permissions.`
              : errMsg;
            setError(hint);
            setStatus("error");
          }
        });
      };

      socket.onmessage = (e) => handleMessage(e.data);
      socket.onerror = () => { setStatus("error"); setError("WebSocket connection failed"); };
      socket.onclose = () => {
        setStatus("disconnected");
        ws.current = null;
        tickSubscriptions.current.clear();
      };
    } catch {
      setError("Failed to fetch session config");
      setStatus("error");
    }
  }, [send, handleMessage]);

  const switchAccount = useCallback((token: string) => {
    if (!token) return;
    tickSubscriptions.current.clear();
    setTicks({});
    setTickHistory({});
    setOpenContracts([]);
    setRecentTrades([]);
    setBalance(null);
    setError(null);
    send({ authorize: token }, (msg) => {
      if (msg.error) {
        const errMsg = (msg.error as Record<string, unknown>).message as string;
        setError(`Account switch failed: ${errMsg}`);
        setStatus("error");
      }
    });
  }, [send]);

  const switchToDemo = useCallback(() => {
    const token = sessionConfig.current?.demo_token;
    if (!token) {
      setError("No demo token configured. Add DERIV_DEMO_TOKEN to your secrets.");
      return;
    }
    switchAccount(token);
  }, [switchAccount]);

  const switchToReal = useCallback(() => {
    const token = sessionConfig.current?.real_token;
    if (!token) {
      setError("No real token configured. Add DERIV_API_TOKEN to your secrets.");
      return;
    }
    switchAccount(token);
  }, [switchAccount]);

  const hasDemoToken = useCallback(() => !!sessionConfig.current?.demo_token, []);
  const hasRealToken = useCallback(() => !!sessionConfig.current?.real_token, []);

  const disconnect = useCallback(() => {
    ws.current?.close();
    ws.current = null;
    setStatus("disconnected");
    setBalance(null);
    setAccounts([]);
    tickSubscriptions.current.clear();
  }, []);

  const subscribeTicks = useCallback((symbol: string) => {
    if (tickSubscriptions.current.has(symbol)) return;
    tickSubscriptions.current.add(symbol);
    send({ ticks: symbol, subscribe: 1 });
  }, [send]);

  const subscribeBalance = useCallback(() => {
    send({ balance: 1, subscribe: 1 });
  }, [send]);

  const loadPortfolio = useCallback(() => {
    send({ portfolio: 1 });
  }, [send]);

  const loadProfitTable = useCallback(() => {
    send({ profit_table: 1, limit: 20, description: 1 });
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
      send({ buy: "1", price, parameters: params }, (msg) => {
        if (msg.error) return reject((msg.error as Record<string, unknown>).message);
        const buy = msg.buy as Record<string, unknown>;
        resolve({ contract_id: buy.contract_id as number, buy_price: buy.buy_price as number });
        send({ proposal_open_contract: 1, contract_id: buy.contract_id, subscribe: 1 });
      });
    });
  }, [send]);

  const sellContract = useCallback((contractId: number): Promise<void> => {
    return new Promise((resolve, reject) => {
      send({ sell: contractId, price: 0 }, (msg) => {
        if (msg.error) return reject((msg.error as Record<string, unknown>).message);
        resolve();
      });
    });
  }, [send]);

  useEffect(() => {
    connect();
    return () => { ws.current?.close(); };
  }, [connect]);

  useEffect(() => {
    if (status === "authorized") {
      subscribeBalance();
      loadPortfolio();
      loadProfitTable();
    }
  }, [status, subscribeBalance, loadPortfolio, loadProfitTable]);

  return {
    status,
    error,
    balance,
    accounts,
    ticks,
    tickHistory,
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
  };
}
