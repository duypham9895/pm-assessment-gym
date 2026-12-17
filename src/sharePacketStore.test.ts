import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QUESTIONS } from "./questions";
import { buildQuestionReviews, scoreQuestions } from "./scoring";
import { buildShareReviewPacket, getDefaultShareContext } from "./shareReport";
import type { Attempt } from "./types";

const blobMemory = new Map<string, string>();

vi.mock("@vercel/blob", () => ({
  put: vi.fn(async (pathname: string, body: string) => {
    blobMemory.set(pathname, body);
    return {
      url: `https://blob.vercel-storage.test/${pathname}`,
      downloadUrl: `https://blob.vercel-storage.test/${pathname}?download=1`,
      pathname,
      contentType: "application/json",
      contentDisposition: "inline",
    };
  }),
  get: vi.fn(async (pathname: string) => {
    const body = blobMemory.get(pathname);
    if (!body) return null;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(body));
        controller.close();
      },
    });
    return {
      statusCode: 200 as const,
      stream,
      headers: new Headers(),
      blob: {
        url: `https://blob.vercel-storage.test/${pathname}`,
        downloadUrl: `https://blob.vercel-storage.test/${pathname}`,
        pathname,
        contentDisposition: "inline",
        cacheControl: "private, no-store",
        uploadedAt: new Date(),
        etag: '"etag-mock"',
        contentType: "application/json",
        size: body.length,
      },
    };
  }),
  list: vi.fn(async ({ prefix = "" }: { prefix?: string }) => ({
    blobs: [...blobMemory.keys()]
      .filter((key) => key.startsWith(prefix))
      .map((pathname) => ({
        pathname,
        url: `https://blob.vercel-storage.test/${pathname}`,
        downloadUrl: `https://blob.vercel-storage.test/${pathname}`,
        size: 100,
        uploadedAt: new Date(),
        etag: '"etag"',
      })),
    hasMore: false,
  })),
  del: vi.fn(async (urlOrPathname: string) => {
    const prefix = "https://blob.vercel-storage.test/";
    const pathname = urlOrPathname.startsWith(prefix)
      ? urlOrPathname.slice(prefix.length)
      : urlOrPathname;
    blobMemory.delete(pathname);
  }),
}));

vi.mock("@vercel/functions", () => ({
  metric: vi.fn(),
}));

import { DELETE, GET, POST, resetSharePacketSchemaCacheForTests } from "../api/share-packets";
import { SHARE_ID_RE } from "./sharePacketStore";

function buildTestPacket(detailPreset: "safe_summary" | "senior_brief") {
  const qs = QUESTIONS.slice(0, 3);
  const wrongChoice = qs[0].choices.find((c) => c.id !== qs[0].correctChoiceId)!;
  const answers = {
    [qs[0].id]: { choiceId: wrongChoice.id, confidence: 3 as const },
    [qs[1].id]: { choiceId: qs[1].correctChoiceId, confidence: 1 as const },
  };
  const attempt: Attempt = {
    id: "attempt-local-id-never-expose",
    sessionId: "session-local-id-never-expose",
    mode: "full_mock",
    feedbackMode: "exam",
    startedAt: "2026-12-17T01:00:00.000Z",
    submittedAt: "2026-12-17T01:25:00.000Z",
    durationSeconds: 1500,
    questionIds: qs.map((q) => q.id),
    answers,
    score: scoreQuestions(qs, answers),
  };
  const reviews = buildQuestionReviews(qs, answers);
  const packet = buildShareReviewPacket({
    attempt,
    questions: qs,
    reviews,
    context: getDefaultShareContext(attempt, "en"),
    options: { detailPreset },
  });
  return { packet, question0: qs[0] };
}

function makePostRequest(body: unknown): Request {
  return new Request("https://pmbench.duypham.me/api/share-packets", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://pmbench.duypham.me",
      host: "pmbench.duypham.me",
    },
    body: JSON.stringify(body),
  });
}

describe("hosted private share links endpoint (PRD security & consent)", () => {
  beforeEach(() => {
    blobMemory.clear();
    delete process.env.DATABASE_URL;
    delete process.env.POSTGRES_URL;
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_mock_token";
    resetSharePacketSchemaCacheForTests();
  });

  afterEach(() => {
    blobMemory.clear();
    delete process.env.BLOB_READ_WRITE_TOKEN;
    vi.restoreAllMocks();
  });

  it("creates high-entropy links, sets noindex headers, retrieves packet, and revokes cleanly", async () => {
    const { packet } = buildTestPacket("senior_brief");

    const createRes1 = await POST(
      makePostRequest({
        packet,
        consentAccepted: true,
        seniorBriefDetailConsent: true,
        ttlDays: 7,
      })
    );
    expect(createRes1.status).toBe(201);
    expect(createRes1.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
    expect(createRes1.headers.get("cache-control")).toBe("private, no-store");

    const body1 = (await createRes1.json()) as {
      ok: boolean;
      shareId: string;
      deleteToken: string;
      url: string;
    };
    expect(body1.ok).toBe(true);
    expect(body1.shareId).toMatch(SHARE_ID_RE);
    expect(body1.url).toBe(`https://pmbench.duypham.me/shared-review/${body1.shareId}`);

    const createRes2 = await POST(
      makePostRequest({
        packet,
        consentAccepted: true,
        seniorBriefDetailConsent: true,
        ttlDays: 14,
      })
    );
    const body2 = (await createRes2.json()) as { shareId: string };
    expect(body2.shareId).toMatch(SHARE_ID_RE);
    expect(body2.shareId).not.toBe(body1.shareId);

    // Raw delete token must never be stored in plaintext
    const storedBlob = blobMemory.get(`share-packets/${body1.shareId}.json`) ?? "";
    expect(storedBlob).not.toContain(body1.deleteToken);

    const getRes = await GET(
      new Request(`https://pmbench.duypham.me/api/share-packets/${body1.shareId}`)
    );
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
    const fetched = (await getRes.json()) as { ok: boolean; packet: { score: { totalCount: number } } };
    expect(fetched.ok).toBe(true);
    expect(fetched.packet.score.totalCount).toBe(3);

    // Wrong deleteToken fails with uniform 404 packet_unavailable
    const wrongDeleteRes = await DELETE(
      new Request(`https://pmbench.duypham.me/api/share-packets/${body1.shareId}`, {
        method: "DELETE",
        headers: {
          origin: "https://pmbench.duypham.me",
          host: "pmbench.duypham.me",
          authorization: "Bearer wrong-token-0123456789abcdef012345",
        },
      })
    );
    expect(wrongDeleteRes.status).toBe(404);
    await expect(wrongDeleteRes.json()).resolves.toEqual({
      ok: false,
      code: "packet_unavailable",
    });

    const deleteRes = await DELETE(
      new Request(`https://pmbench.duypham.me/api/share-packets/${body1.shareId}`, {
        method: "DELETE",
        headers: {
          origin: "https://pmbench.duypham.me",
          host: "pmbench.duypham.me",
          authorization: `Bearer ${body1.deleteToken}`,
        },
      })
    );
    expect(deleteRes.status).toBe(200);
    await expect(deleteRes.json()).resolves.toEqual({ ok: true, revoked: true });

    const afterRevoke = await GET(
      new Request(`https://pmbench.duypham.me/api/share-packets/${body1.shareId}`)
    );
    expect(afterRevoke.status).toBe(404);
    await expect(afterRevoke.json()).resolves.toEqual({
      ok: false,
      code: "packet_unavailable",
    });
  });

  it("enforces explicit consent gates and server-side strips Safe Summary answer-key details", async () => {
    const { packet: seniorPacket, question0 } = buildTestPacket("senior_brief");

    const noConsent = await POST(
      makePostRequest({
        packet: { ...seniorPacket, detailPreset: "safe_summary" },
        consentAccepted: false,
      })
    );
    expect(noConsent.status).toBe(400);
    await expect(noConsent.json()).resolves.toEqual({
      ok: false,
      code: "consent_required",
    });

    const missingDetailConsent = await POST(
      makePostRequest({
        packet: seniorPacket,
        consentAccepted: true,
        seniorBriefDetailConsent: false,
      })
    );
    expect(missingDetailConsent.status).toBe(400);
    await expect(missingDetailConsent.json()).resolves.toEqual({
      ok: false,
      code: "detail_consent_required",
    });

    // Inject answer details into a Safe Summary payload and verify server strips them
    const spoofedSafePacket = {
      ...seniorPacket,
      detailPreset: "safe_summary" as const,
      attempt: {
        ...seniorPacket.attempt,
        id: "raw-local-attempt-leak",
      },
    };
    const safeRes = await POST(
      makePostRequest({
        packet: spoofedSafePacket,
        consentAccepted: true,
        ttlDays: 14,
      })
    );
    expect(safeRes.status).toBe(201);
    const { shareId } = (await safeRes.json()) as { shareId: string };
    const rawStored = blobMemory.get(`share-packets/${shareId}.json`) ?? "";
    expect(rawStored).not.toContain("raw-local-attempt-leak");
    expect(rawStored).not.toContain(question0.prompt);
    expect(rawStored).not.toContain(question0.explanation);
    expect(rawStored).not.toContain("correctChoiceText");
    expect(rawStored).not.toContain("allChoices");
  });

  it("returns identical non-enumerating 404 for raw attempt IDs, missing IDs, and expired links", async () => {
    const { packet } = buildTestPacket("safe_summary");
    const created = await POST(
      makePostRequest({ packet, consentAccepted: true, ttlDays: 7 })
    );
    const { shareId } = (await created.json()) as { shareId: string };
    const stored = JSON.parse(blobMemory.get(`share-packets/${shareId}.json`)!);
    stored.expiresAt = "2020-01-01T00:00:00.000Z";
    blobMemory.set(`share-packets/${shareId}.json`, JSON.stringify(stored));

    const malformed = await GET(
      new Request("https://pmbench.duypham.me/api/share-packets/attempt-123")
    );
    const missing = await GET(
      new Request("https://pmbench.duypham.me/api/share-packets/AbCdEfGhIjKlMnOpQrStUvWx")
    );
    const expired = await GET(
      new Request(`https://pmbench.duypham.me/api/share-packets/${shareId}`)
    );

    expect(malformed.status).toBe(404);
    expect(missing.status).toBe(404);
    expect(expired.status).toBe(404);

    const p1 = await malformed.json();
    const p2 = await missing.json();
    const p3 = await expired.json();
    expect(p1).toEqual({ ok: false, code: "packet_unavailable" });
    expect(p2).toEqual(p1);
    expect(p3).toEqual(p1);
    expect(blobMemory.has(`share-packets/${shareId}.json`)).toBe(false);
  });
});
