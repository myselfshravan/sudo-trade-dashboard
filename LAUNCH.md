# Launch post — sudo-trade dashboard

## X / Twitter

I built a trading floor where the traders are AI agents.

6 autonomous agents scan news, screen NSE stocks, then a bull agent and a bear agent **debate every trade** before a judge agent signs off and the executor fires.

This is the command center: every argument, verdict, fill and rupee of P&L, streaming live over WebSocket.

10 trading days through the India–Pakistan volatility spike: ₹10L paper capital → ₹23.6L.

React + TS + Tailwind + Framer Motion on top of a from-scratch Python asyncio engine with per-agent LLM budgets.

github.com/myselfshravan/sudo-trade-dashboard

## LinkedIn

**My trading desk has six employees. None of them are human.**

sudo-trade is an autonomous multi-agent trading system for Indian markets. A Researcher scans news and filings. A Screener picks candidates. Then two agents go head to head: a **Bull** argues the long case, a **Bear** tears it apart, and a Consensus Judge scores both sides with evidence before an Analyst and Executor commit capital.

The part I'm sharing today is the command center that makes all of that visible:

- **Debate arena** — live bull vs bear arguments, round by round, with confidence and a final verdict
- **Portfolio** — capital, positions, per-trade P&L, one-click close
- **Agents** — live state, token spend and USD cost per agent, pause/resume
- **Timeline** — every research hit, debate, phase change and fill, replayable
- **Manual or autopilot** — approve each trade, or let the agents run the session

Stress-tested across 10 of the most volatile sessions of March 2026: ₹10,00,000 of paper capital grew to ₹23,66,000+. Forcing the system to argue both sides before every trade is what kept it disciplined while the market panicked.

Stack: React 18, TypeScript, Tailwind, shadcn/ui, Framer Motion, TanStack Query, native WebSocket — on a ~7,000-line Python asyncio engine with MCP control, Groww + Kite brokers and per-agent LLM budgets.

Repo and screenshots: https://github.com/myselfshravan/sudo-trade-dashboard

#AI #AgenticAI #AlgoTrading #LLM #React #BuildInPublic
