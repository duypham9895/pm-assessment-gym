import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sqlCalls: Array<{ strings: readonly string[]; values: unknown[] }> = [];
const blobPutCalls: Array<{ pathname: string; body: string; options: Record<string, unknown> }> = [];
let mockRateCount = 0;
let mockBlobListCount = 0;

vi.mock("@vercel/blob", () => ({
  put: vi.fn(async (pathname: string, body: string, options: Record<string, unknown>) => {
    blobPutCalls.push({ pathname, body, options });
    return {
      url: `https://blob.vercel-storage.test/${pathname}`,
      downloadUrl: `https://blob.vercel-storage.test/${pathname}?download=1`,
      pathname,
      contentType: "application/json",
      contentDisposition: "inline",
    };
  }),
  list: vi.fn(async () => ({
    blobs: Array.from({ length: mockBlobListCount }, (_, idx) => ({
      pathname: `telemetry/events/mock-${idx}.json`,
      url: `https://blob.vercel-storage.test/mock-${idx}.json`,
      downloadUrl: `https://blob.vercel-storage.test/mock-${idx}.json`,
      size: 100,
      uploadedAt: new Date(),
      etag: `"etag-${idx}"`,
    })),
    hasMore: false,
  })),
}));

vi.mock("@neondatabase/serverless", () => ({
  neon: vi.fn(() => {
    return async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const joined = strings.join(" ");
      sqlCalls.push({ strings: [...strings], values });
      if (joined.includes("COUNT(*)")) {
        return [{ cnt: mockRateCount }];
      }
      return [];
    };
  }),
}));

vi.mock("@vercel/functions", () => ({
  metric: vi.fn(),
}));

import { POST, resetTelemetrySchemaCacheForTests } from "../api/telemetry";
import { getOrCreateAnonSessionId, submitTelemetrySignal } from "./telemetry";

function makeRequest(
  body: unknown,
  headers: Record<string, string> = {}
): Request {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return new Request("https://pmbench.duypham.me/api/telemetry", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://pmbench.duypham.me",
      host: "pmbench.duypham.me",
      ...headers,
    },
    body: raw,
  });
}

describe("first-party telemetry endpoint and client helper", () => {
  beforeEach(() => {
    sqlCalls.length = 0;
    blobPutCalls.length = 0;
    mockRateCount = 0;
    mockBlobListCount = 0;
    delete process.env.DATABASE_URL;
    delete process.env.POSTGRES_URL;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    resetTelemetrySchemaCacheForTests();
  });

  afterEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.POSTGRES_URL;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("returns 202 when DATABASE_URL is absent so local/unconnected environments do not fail", async () => {
    const res = await POST(
      makeRequest({
        eventName: "session_start",
        surface: "mcq",
        locale: "en",
        anonSessionId: "pmb-test-1234",
        properties: { mode: "full_mock", questionCount: 21 },
      })
    );
    expect(res.status).toBe(202);
    await expect(res.json()).resolves.toEqual({ ok: true, stored: false });
    expect(sqlCalls).toHaveLength(0);
  });

  it("bootstraps schema once, redacts email PII, and stores valid events when DB is configured", async () => {
    process.env.DATABASE_URL = "postgres://example.invalid/pmbench";

    const res = await POST(
      makeRequest({
        eventName: "discovery_response",
        surface: "results",
        locale: "vi",
        anonSessionId: "pmb-test-5678",
        properties: {
          targetRole: "ai_pm",
          painPoint: "ai_evals_cogs",
          note: "Contact me at candidate@example.com for eval tips",
        },
      })
    );
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true, stored: true });

    const insertCall = sqlCalls.find((call) =>
      call.strings.join(" ").includes("INSERT INTO pm_bench_events")
    );
    expect(insertCall).toBeDefined();
    const jsonPayload = String(insertCall?.values[5] ?? "");
    expect(jsonPayload).not.toContain("candidate@example.com");
    expect(jsonPayload).toContain("[redacted]");
  });

  it("rejects foreign origins, oversized payloads, invalid events, and rate-limited bursts", async () => {
    const crossOrigin = await POST(
      makeRequest(
        {
          eventName: "session_start",
          surface: "mcq",
          locale: "en",
          anonSessionId: "pmb-test-1234",
        },
        { origin: "https://evil.example" }
      )
    );
    expect(crossOrigin.status).toBe(403);

    const oversized = await POST(
      makeRequest({
        eventName: "discovery_response",
        surface: "results",
        locale: "en",
        anonSessionId: "pmb-test-1234",
        properties: { note: "x".repeat(4500) },
      })
    );
    expect(oversized.status).toBe(413);

    const invalidEvent = await POST(
      makeRequest({
        eventName: "arbitrary_sql_drop",
        surface: "results",
        locale: "en",
        anonSessionId: "pmb-test-1234",
      })
    );
    expect(invalidEvent.status).toBe(400);

    process.env.DATABASE_URL = "postgres://example.invalid/pmbench";
    mockRateCount = 60;
    const rateLimited = await POST(
      makeRequest({
        eventName: "sprint_pass_interest",
        surface: "case",
        locale: "en",
        anonSessionId: "pmb-test-1234",
      })
    );
    expect(rateLimited.status).toBe(429);
  });

  it("maintains a valid tab-scoped anonSessionId and posts discovery signals when fetch is mocked", async () => {
    const id1 = getOrCreateAnonSessionId();
    const id2 = getOrCreateAnonSessionId();
    expect(id1).toBe(id2);
    expect(id1).toMatch(/^[a-zA-Z0-9_-]{8,48}$/);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const result = await submitTelemetrySignal(
      {
        eventName: "sprint_pass_interest",
        surface: "case",
        locale: "en",
        properties: { caseId: "discovery-signal-trap" },
      },
      { forceInTest: true }
    );
    expect(result.ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/telemetry",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("writes redacted events to Private Vercel Blob when BLOB_READ_WRITE_TOKEN is set and enforces 10-min rate limit", async () => {
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_test_only";

    const res = await POST(
      makeRequest({
        eventName: "discovery_response",
        surface: "results",
        locale: "en",
        anonSessionId: "pmb-blob-1234",
        properties: {
          targetRole: "ai_pm",
          note: "Reach me at hidden@example.com about evals",
        },
      })
    );

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true, stored: true });
    expect(blobPutCalls).toHaveLength(1);
    expect(blobPutCalls[0].options.access).toBe("private");
    expect(blobPutCalls[0].body).not.toContain("hidden@example.com");
    expect(blobPutCalls[0].body).toContain("[redacted]");

    mockBlobListCount = 60;
    const limited = await POST(
      makeRequest({
        eventName: "session_start",
        surface: "mcq",
        locale: "en",
        anonSessionId: "pmb-blob-1234",
      })
    );
    expect(limited.status).toBe(429);
    await expect(limited.json()).resolves.toEqual({ ok: false, error: "rate_limited" });
  });
});
