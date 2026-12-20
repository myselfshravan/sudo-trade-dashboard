const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "/api" : "https://sudo-trade-api.droidvm.dev");
const WS_BASE = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/^http/, "ws")
  : import.meta.env.DEV
    ? `ws://${window.location.hostname}:8008`
    : "wss://sudo-trade-api.droidvm.dev";

export interface AgentState {
  state: "idle" | "running" | "waiting" | "paused" | "error" | "stopped" | "rate_limited";
}

export interface AgentInfo {
  state: string;
  profile: Record<string, unknown>;
}

export interface AgentSession {
  facts: Record<string, unknown>;
  messages: { role: string; content: string }[];
  message_count: number;
}

export interface AgentHistoryEntry {
  type: string;
  timestamp: string;
  agent: string;
  symbol?: string;
  confidence?: number;
  [key: string]: unknown;
}

export type TradingMode = "equity_intraday" | "equity_delivery" | "fno" | "all";

export interface ConfigData {
  TRADING_MODE: TradingMode;
  AGENT_FORCE_ACTIVE: boolean;
  AGENT_AUTO_EXECUTE: boolean;
  AGENT_DEBATE_ROUNDS: number;
  AGENT_DAILY_BUDGET_USD: number;
  AGENT_PER_AGENT_BUDGET_USD: number;
  AGENT_MASTER_BUDGET_USD: number;
  AGENT_MIN_CONFIDENCE: number;
  [key: string]: unknown;
}

export interface WatchlistData {
  symbols: string[];
}

export interface TimelineEvent {
  event: string;
  time: string;
  data: Record<string, unknown>;
}

export interface QuoteData {
  symbol: string;
  price: number;
  volume: number;
  timestamp: string;
  exchange: string;
  extra: Record<string, unknown>;
}

export interface CostData {
  daily_budget: number;
  total_cost_usd: number;
  agents: Record<string, { tokens: number; cost_usd: number; calls: number }>;
}

export interface StatusData {
  master_state: string;
  phase: string;
  market_open: boolean;
  active_debates: string[];
  agents: Record<string, AgentState>;
  cost: CostData;
}

export interface Position {
  qty: number;
  avg_price: number;
}

export interface Trade {
  order_id: string;
  symbol: string;
  action: string;
  quantity: number;
  fill_price: number;
  timestamp: string;
  capital_after: number;
  pnl?: number;
}

export interface PortfolioData {
  capital: number;
  positions: Record<string, Position>;
  positions_value: number;
  total_value: number;
  initial_capital: number;
  realized_pnl: number;
  unrealized_pnl: number;
  total_pnl: number;
  pnl: number;
  pnl_pct: number;
  trades: Trade[];
  total_trades: number;
  total_sells: number;
  win_rate: number;
}

export interface Signal {
  type: string;
  source: string;
  symbol: string;
  value: number;
  confidence: number;
  reasoning: string;
  timestamp: string;
}

export interface DebatePosition {
  agent_name: string;
  stance: "bull" | "bear";
  argument: string;
  confidence: number;
  evidence: string[];
  round: number;
}

export interface ConsensusResult {
  symbol: string;
  verdict: string;
  confidence: number;
  bull_score: number;
  bear_score: number;
  reasoning: string;
  positions: DebatePosition[];
}

export interface PendingSignal {
  action: string;
  symbol: string;
  quantity: number;
  confidence: number;
  reasoning: string;
  style: string;
  signals_used: string[];
  metadata: Record<string, unknown>;
  product?: string;
}

export interface WSEvent {
  event: string;
  data: Record<string, unknown>;
  time: string;
}

async function fetchJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

/**
 * Send a control request (POST/PUT/DELETE) to the engine.
 * Throws on a non-2xx response so a rejected trade approval, failed position
 * close or invalid config surfaces as an error instead of a silent "success".
 */
async function sendJSON<T = unknown>(method: "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  if (!res.ok) throw new Error(`API error: ${res.status} (${method} ${path})`);
  return res.json();
}

const enc = encodeURIComponent;

export const api = {
  getStatus: () => fetchJSON<StatusData>("/status"),
  getPortfolio: () => fetchJSON<PortfolioData>("/portfolio"),
  getSignals: () => fetchJSON<Record<string, Signal[]>>("/signals"),
  getConsensus: (symbol: string) => fetchJSON<ConsensusResult>(`/consensus/${enc(symbol)}`),
  getPending: () => fetchJSON<{ pending: PendingSignal[] }>("/pending"),
  getCost: () => fetchJSON<CostData>("/cost"),
  postTask: (type: string, symbols: string[]) => sendJSON("POST", "/task", { type, symbols }),
  approveTrade: (idx: number) => sendJSON("POST", `/trade/approve/${idx}`),
  rejectTrade: (idx: number) => sendJSON("POST", `/trade/reject/${idx}`),

  // Config
  getConfig: () => fetchJSON<ConfigData>("/config"),
  postConfig: (config: Partial<ConfigData>) => sendJSON("POST", "/config", config),

  // Watchlist
  getWatchlist: () => fetchJSON<WatchlistData>("/watchlist"),
  setWatchlist: (symbols: string[]) => sendJSON("POST", "/watchlist", { symbols }),
  addToWatchlist: (symbol: string) => sendJSON("PUT", `/watchlist/${enc(symbol)}`),
  removeFromWatchlist: (symbol: string) => sendJSON("DELETE", `/watchlist/${enc(symbol)}`),

  // Agents
  getAgents: () => fetchJSON<Record<string, AgentInfo>>("/agents"),
  getAgentProfile: (name: string) => fetchJSON<Record<string, unknown>>(`/agents/${enc(name)}/profile`),
  getAgentHistory: (name: string, params?: { type?: string; symbol?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.type) qs.set("type", params.type);
    if (params?.symbol) qs.set("symbol", params.symbol);
    if (params?.limit) qs.set("limit", String(params.limit));
    const q = qs.toString();
    return fetchJSON<AgentHistoryEntry[]>(`/agents/${enc(name)}/history${q ? `?${q}` : ""}`);
  },
  getAgentSession: (name: string) => fetchJSON<AgentSession>(`/agents/${enc(name)}/session`),
  pauseAgent: (name: string) => sendJSON("POST", `/agents/${enc(name)}/pause`),
  resumeAgent: (name: string) => sendJSON("POST", `/agents/${enc(name)}/resume`),

  // Timeline
  getTimeline: (params?: { type?: string; from?: string; to?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.type) qs.set("type", params.type);
    if (params?.from) qs.set("from", params.from);
    if (params?.to) qs.set("to", params.to);
    if (params?.limit) qs.set("limit", String(params.limit));
    const q = qs.toString();
    return fetchJSON<TimelineEvent[]>(`/timeline${q ? `?${q}` : ""}`);
  },

  // Quotes
  getQuotes: (symbols: string[]) =>
    fetchJSON<QuoteData[]>(`/quotes?symbols=${symbols.map(enc).join(",")}`),

  // Positions
  closePosition: (symbol: string) => sendJSON("POST", `/positions/${enc(symbol)}/close`),

  // Research
  getResearch: () => fetchJSON<Record<string, unknown>>("/research"),

  // Reset
  resetSystem: (capital?: number) => sendJSON("POST", "/reset", { capital: capital ?? 500000 }),
};

export function createWS(onEvent: (event: WSEvent) => void): WebSocket | null {
  try {
    const ws = new WebSocket(`${WS_BASE}/ws`);
    ws.onmessage = (e) => {
      try {
        const event = JSON.parse(e.data) as WSEvent;
        onEvent(event);
      } catch {
        // Ignore malformed frames; one bad event must not kill the live stream.
      }
    };
    return ws;
  } catch {
    return null;
  }
}
