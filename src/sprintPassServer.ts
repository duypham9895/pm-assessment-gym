import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const COHORT_RE = /^[a-z0-9_-]{2,24}$/;

export type IssueSprintPassOptions = {
  secret: string;
  ttlDays?: number;
  maxEvals?: number;
  cohort?: string;
  nowMs?: number;
};

export type VerifySprintPassResult =
  | {
      ok: true;
      mode: "open" | "signed" | "static";
      passHash: string;
      maxEvals: number;
      cohort: string;
      expiresAt?: string;
    }
  | {
      ok: false;
      code: "pass_required" | "pass_expired";
    };

function hashShortHex(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 20);
}

function constantTimeEquals(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function issueSignedSprintPassToken(options: IssueSprintPassOptions): {
  token: string;
  expiresAt: string;
  maxEvals: number;
  cohort: string;
} {
  const secret = options.secret.trim();
  if (!secret) {
    throw new Error("Signing secret is required.");
  }
  const ttlDays =
    typeof options.ttlDays === "number" && Number.isFinite(options.ttlDays) && options.ttlDays > 0
      ? Math.min(90, Math.floor(options.ttlDays))
      : 14;
  const maxEvals =
    typeof options.maxEvals === "number" &&
    Number.isFinite(options.maxEvals) &&
    options.maxEvals >= 1 &&
    options.maxEvals <= 200
      ? Math.floor(options.maxEvals)
      : 40;
  const cohort = (options.cohort ?? "pilot").trim().toLowerCase();
  if (!COHORT_RE.test(cohort)) {
    throw new Error("Cohort must match /^[a-z0-9_-]{2,24}$/.");
  }

  const nowMs = options.nowMs ?? Date.now();
  const expiresEpochSec = Math.floor(nowMs / 1000) + ttlDays * 86_400;
  const payload = `sp1.${expiresEpochSec}.${maxEvals}.${cohort}`;
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");

  return {
    token: `${payload}.${sig}`,
    expiresAt: new Date(expiresEpochSec * 1000).toISOString(),
    maxEvals,
    cohort,
  };
}

export function verifySprintPassCredential(params: {
  passCode: string;
  signingSecret?: string;
  staticCodesCsv?: string;
  nowMs?: number;
}): VerifySprintPassResult {
  const signingSecret = (params.signingSecret ?? "").trim();
  const staticCodes = (params.staticCodesCsv ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  if (!signingSecret && staticCodes.length === 0) {
    return {
      ok: true,
      mode: "open",
      passHash: "open",
      maxEvals: 40,
      cohort: "open",
    };
  }

  const trimmed = params.passCode.trim();
  if (!trimmed) {
    return { ok: false, code: "pass_required" };
  }

  const nowMs = params.nowMs ?? Date.now();

  if (signingSecret && trimmed.startsWith("sp1.")) {
    const parts = trimmed.split(".");
    if (parts.length === 5 && parts[0] === "sp1") {
      const expiresEpochSec = Number(parts[1]);
      const maxEvals = Number(parts[2]);
      const cohort = parts[3];
      const sigB64 = parts[4];

      if (
        Number.isInteger(expiresEpochSec) &&
        expiresEpochSec > 0 &&
        Number.isInteger(maxEvals) &&
        maxEvals >= 1 &&
        maxEvals <= 200 &&
        COHORT_RE.test(cohort) &&
        /^[A-Za-z0-9_-]{40,50}$/.test(sigB64)
      ) {
        const payload = `sp1.${expiresEpochSec}.${maxEvals}.${cohort}`;
        const expectedBuf = createHmac("sha256", signingSecret).update(payload).digest();
        const providedBuf = Buffer.from(sigB64, "base64url");
        if (
          providedBuf.length === expectedBuf.length &&
          providedBuf.toString("base64url") === sigB64 &&
          timingSafeEqual(providedBuf, expectedBuf)
        ) {
          if (expiresEpochSec * 1000 <= nowMs) {
            return { ok: false, code: "pass_expired" };
          }
          return {
            ok: true,
            mode: "signed",
            passHash: hashShortHex(trimmed),
            maxEvals,
            cohort,
            expiresAt: new Date(expiresEpochSec * 1000).toISOString(),
          };
        }
      }
    }
  }

  if (staticCodes.some((code) => constantTimeEquals(trimmed, code))) {
    return {
      ok: true,
      mode: "static",
      passHash: hashShortHex(trimmed),
      maxEvals: 40,
      cohort: "static",
    };
  }

  return { ok: false, code: "pass_required" };
}
