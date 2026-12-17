import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearSavedSprintPassCode,
  loadSavedSprintPassCode,
  resolveCheckoutUrl,
  saveSprintPassCode,
} from "./sprintPassClient";
import {
  issueSignedSprintPassToken,
  verifySprintPassCredential,
} from "./sprintPassServer";

const { mockGenerateText } = vi.hoisted(() => ({
  mockGenerateText: vi.fn(),
}));

let mockEvalRateCount = 0;
let mockQuotaUsageCount = 0;

vi.mock("ai", () => ({
  generateText: mockGenerateText,
  Output: {
    object: vi.fn(({ schema }) => ({ schema })),
  },
}));

vi.mock("@vercel/functions", () => ({
  metric: vi.fn(),
}));

vi.mock("@neondatabase/serverless", () => ({
  neon: vi.fn(),
}));

vi.mock("@vercel/blob", () => ({
  list: vi.fn(async ({ prefix = "" }: { prefix?: string }) => {
    const count = prefix.startsWith("sprint-pass-usage/")
      ? mockQuotaUsageCount
      : mockEvalRateCount;
    return {
      blobs: Array.from({ length: count }, (_, idx) => ({
        pathname: `${prefix}${idx}.json`,
        url: `https://blob.vercel-storage.test/${prefix}${idx}.json`,
        downloadUrl: `https://blob.vercel-storage.test/${prefix}${idx}.json`,
        size: 1,
        uploadedAt: new Date(),
        etag: `"etag-${idx}"`,
      })),
      hasMore: false,
    };
  }),
  put: vi.fn(async (pathname: string) => ({
    url: `https://blob.vercel-storage.test/${pathname}`,
    downloadUrl: `https://blob.vercel-storage.test/${pathname}`,
    pathname,
    contentType: "application/json",
    contentDisposition: "inline",
  })),
}));

import { POST } from "../api/case-evaluate";

function makeRequest(body: Record<string, unknown>): Request {
  return new Request("https://pmbench.duypham.me/api/case-evaluate", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://pmbench.duypham.me",
      host: "pmbench.duypham.me",
    },
    body: JSON.stringify(body),
  });
}

describe("Interview Sprint Pass verification, quota enforcement, and browser helpers", () => {
  const signingSecret = "unit-test-signing-key-value-only";

  beforeEach(() => {
    mockEvalRateCount = 0;
    mockQuotaUsageCount = 0;
    mockGenerateText.mockReset();
    delete process.env.PM_BENCH_AI_EVAL_ENABLED;
    delete process.env.AI_GATEWAY_API_KEY;
    delete process.env.PM_BENCH_SPRINT_PASS_SECRET;
    delete process.env.PM_BENCH_SPRINT_PASS_CODES;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    delete process.env.DATABASE_URL;
    window.sessionStorage.clear();
  });

  afterEach(() => {
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("issues and verifies signed 14-day sp1 tokens while rejecting tampered and expired passes", () => {
    const nowMs = Date.UTC(2026, 11, 17, 12, 0, 0);
    const issued = issueSignedSprintPassToken({
      secret: signingSecret,
      ttlDays: 14,
      maxEvals: 40,
      cohort: "pilot-dec",
      nowMs,
    });

    expect(issued.token.startsWith("sp1.")).toBe(true);
    expect(issued.maxEvals).toBe(40);

    const valid = verifySprintPassCredential({
      passCode: issued.token,
      signingSecret,
      nowMs: nowMs + 60_000,
    });
    expect(valid).toMatchObject({
      ok: true,
      mode: "signed",
      maxEvals: 40,
      cohort: "pilot-dec",
    });

    const tampered = `${issued.token.slice(0, -1)}${issued.token.endsWith("A") ? "B" : "A"}`;
    expect(
      verifySprintPassCredential({
        passCode: tampered,
        signingSecret,
        nowMs: nowMs + 60_000,
      })
    ).toEqual({ ok: false, code: "pass_required" });

    expect(
      verifySprintPassCredential({
        passCode: issued.token,
        signingSecret,
        nowMs: nowMs + 15 * 86_400_000,
      })
    ).toEqual({ ok: false, code: "pass_expired" });

    expect(
      verifySprintPassCredential({
        passCode: "STATIC-PILOT",
        signingSecret,
        staticCodesCsv: "STATIC-PILOT, SECOND",
        nowMs,
      })
    ).toMatchObject({ ok: true, mode: "static", maxEvals: 40 });
  });

  it("returns 401 pass_expired and 429 pass_quota_exhausted when signed passes hit bounds", async () => {
    process.env.PM_BENCH_AI_EVAL_ENABLED = "true";
    process.env.AI_GATEWAY_API_KEY = "test-gateway-placeholder";
    process.env.PM_BENCH_SPRINT_PASS_SECRET = signingSecret;
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_test";

    const expiredIssued = issueSignedSprintPassToken({
      secret: signingSecret,
      ttlDays: 1,
      maxEvals: 40,
      nowMs: Date.now() - 2 * 86_400_000,
    });
    const expiredRes = await POST(
      makeRequest({
        caseId: "checkout-mix",
        initial: "Saved card stayed 95%.",
        revision: "Check eligible share.",
        passCode: expiredIssued.token,
      })
    );
    expect(expiredRes.status).toBe(401);
    await expect(expiredRes.json()).resolves.toEqual({ ok: false, code: "pass_expired" });

    const validIssued = issueSignedSprintPassToken({
      secret: signingSecret,
      ttlDays: 14,
      maxEvals: 40,
    });
    mockQuotaUsageCount = 40;
    const exhaustedRes = await POST(
      makeRequest({
        caseId: "checkout-mix",
        initial: "Saved card stayed 95%.",
        revision: "Check eligible share.",
        passCode: validIssued.token,
      })
    );
    expect(exhaustedRes.status).toBe(429);
    await expect(exhaustedRes.json()).resolves.toEqual({
      ok: false,
      code: "pass_quota_exhausted",
    });
    expect(mockGenerateText).not.toHaveBeenCalled();
  });

  it("persists pass code in sessionStorage and only allows https checkout URLs", () => {
    expect(loadSavedSprintPassCode()).toBe("");
    saveSprintPassCode("  sp1.demo.code  ");
    expect(loadSavedSprintPassCode()).toBe("sp1.demo.code");
    clearSavedSprintPassCode();
    expect(loadSavedSprintPassCode()).toBe("");

    expect(resolveCheckoutUrl("https://buy.stripe.com/test_123")).toBe(
      "https://buy.stripe.com/test_123"
    );
    expect(resolveCheckoutUrl("javascript:alert(1)")).toBeNull();
    expect(resolveCheckoutUrl("http://insecure.example/pay")).toBeNull();
    expect(resolveCheckoutUrl("")).toBeNull();
  });
});
