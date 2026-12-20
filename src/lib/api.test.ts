import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";

function mockFetch(status: number, body: unknown = {}) {
  const fn = vi.fn().mockImplementation(async () =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }),
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api reads", () => {
  it("hits the dev proxy and returns parsed JSON", async () => {
    const fetchFn = mockFetch(200, { master_state: "idle", phase: "morning" });
    const status = await api.getStatus();
    expect(fetchFn).toHaveBeenCalledWith("/api/status");
    expect(status.phase).toBe("morning");
  });

  it("throws on a non-2xx read", async () => {
    mockFetch(503);
    await expect(api.getPortfolio()).rejects.toThrow("API error: 503");
  });

  it("URL-encodes NSE symbols with special characters (M&M)", async () => {
    const fetchFn = mockFetch(200, {});
    await api.getConsensus("M&M");
    expect(fetchFn).toHaveBeenCalledWith("/api/consensus/M%26M");
  });

  it("builds timeline query strings only from provided params", async () => {
    const fetchFn = mockFetch(200, []);
    await api.getTimeline({ type: "trade", limit: 50 });
    expect(fetchFn).toHaveBeenCalledWith("/api/timeline?type=trade&limit=50");
    await api.getTimeline();
    expect(fetchFn).toHaveBeenLastCalledWith("/api/timeline");
  });
});

describe("api control actions", () => {
  it("sends JSON bodies with the right method", async () => {
    const fetchFn = mockFetch(200, { ok: true });
    await api.postTask("debate", ["RELIANCE", "TCS"]);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe("/api/task");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ type: "debate", symbols: ["RELIANCE", "TCS"] });
  });

  it("rejects a failed trade approval instead of reporting success", async () => {
    mockFetch(409, { error: "signal expired" });
    await expect(api.approveTrade(0)).rejects.toThrow("API error: 409 (POST /trade/approve/0)");
  });

  it("rejects a failed position close", async () => {
    mockFetch(500);
    await expect(api.closePosition("INFY")).rejects.toThrow(/500/);
  });

  it("defaults reset capital to 5 lakh", async () => {
    const fetchFn = mockFetch(200, {});
    await api.resetSystem();
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({ capital: 500000 });
  });
});
