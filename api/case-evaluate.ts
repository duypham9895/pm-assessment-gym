import { createHash } from "node:crypto";
import { list, put } from "@vercel/blob";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { metric } from "@vercel/functions";
import { generateText, Output } from "ai";
import { z } from "zod";
import {
  buildCaseEvaluationPrompts,
  DEFAULT_EVAL_MODEL,
  estimateEvalCostUsd,
  verifyAndNormalizeModelSuggestions,
} from "../src/cases/aiEvaluator.js";
import { getCaseSpec } from "../src/cases/catalog.js";
import { verifySprintPassCredential } from "../src/sprintPassServer.js";

const MAX_BODY_BYTES = 12288;
const MAX_DRAFT_CHARS = 2400;
const RATE_LIMIT_PER_10_MIN = 15;

const CriterionSchema = z.object({
  level: z.enum(["independent", "after_prompt", "not_yet"]),
  source: z.enum(["initial", "revision"]).optional(),
  quote: z.string().max(500).optional(),
  missing: z.string().max(240).optional(),
});

const EvaluationOutputSchema = z.object({
  measurement: CriterionSchema,
  inference: CriterionSchema,
  decision: CriterionSchema,
});

function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const requestHost =
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      new URL(request.url).host;
    return Boolean(requestHost) && originUrl.host === requestHost;
  } catch {
    return false;
  }
}

function hashDailyIp(request: Request): string {
  const rawIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const utcDay = new Date().toISOString().slice(0, 10);
  const salt = process.env.TELEMETRY_HASH_SALT || "pm-bench-telemetry-v1";
  return createHash("sha256")
    .update(`${salt}:${utcDay}:${rawIp}`)
    .digest("hex")
    .slice(0, 16);
}

async function checkAndLogEvalUsageNeon(params: {
  sql: NeonQueryFunction<false, false>;
  ipDayHash: string;
  caseId: string;
  locale: string;
  passHash: string;
  enforcePassQuota: boolean;
  maxEvals: number;
}): Promise<{ ok: true } | { ok: false; code: "rate_limited" | "pass_quota_exhausted" }> {
  const { sql, ipDayHash, caseId, locale, passHash, enforcePassQuota, maxEvals } = params;
  await sql`
    CREATE TABLE IF NOT EXISTS pm_bench_events (
      id BIGSERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      event_name TEXT NOT NULL,
      surface TEXT NOT NULL,
      locale TEXT NOT NULL,
      anon_session_id TEXT NOT NULL,
      ip_day_hash TEXT NOT NULL,
      properties JSONB NOT NULL DEFAULT '{}'::jsonb
    )
  `;
  const rateRows = (await sql`
    SELECT COUNT(*)::int AS cnt
    FROM pm_bench_events
    WHERE ip_day_hash = ${ipDayHash}
      AND event_name = 'case_eval_request'
      AND created_at > NOW() - INTERVAL '10 minutes'
  `) as Array<{ cnt?: number | string }>;

  if (Number(rateRows[0]?.cnt ?? 0) >= RATE_LIMIT_PER_10_MIN) {
    return { ok: false, code: "rate_limited" };
  }

  if (enforcePassQuota) {
    const quotaRows = (await sql`
      SELECT COUNT(*)::int AS cnt
      FROM pm_bench_events
      WHERE event_name = 'case_eval_request'
        AND properties->>'passHash' = ${passHash}
    `) as Array<{ cnt?: number | string }>;

    if (Number(quotaRows[0]?.cnt ?? 0) >= maxEvals) {
      return { ok: false, code: "pass_quota_exhausted" };
    }
  }

  await sql`
    INSERT INTO pm_bench_events (
      event_name,
      surface,
      locale,
      anon_session_id,
      ip_day_hash,
      properties
    ) VALUES (
      'case_eval_request',
      'case',
      ${locale},
      'eval-gateway',
      ${ipDayHash},
      ${JSON.stringify({ caseId, passHash })}::jsonb
    )
  `;
  return { ok: true };
}

async function checkAndLogEvalUsageBlob(params: {
  ipDayHash: string;
  passHash: string;
  enforcePassQuota: boolean;
  maxEvals: number;
}): Promise<{ ok: true } | { ok: false; code: "rate_limited" | "pass_quota_exhausted" }> {
  const { ipDayHash, passHash, enforcePassQuota, maxEvals } = params;
  const utcDay = new Date().toISOString().slice(0, 10);
  const tenMinBucket = Math.floor(Date.now() / 600_000);
  const ratePrefix = `telemetry/eval-rate/${utcDay}/${ipDayHash}/${tenMinBucket}-`;

  const rateExisting = await list({
    prefix: ratePrefix,
    limit: RATE_LIMIT_PER_10_MIN + 1,
  });
  if (rateExisting.blobs.length >= RATE_LIMIT_PER_10_MIN) {
    return { ok: false, code: "rate_limited" };
  }

  if (enforcePassQuota) {
    const quotaPrefix = `sprint-pass-usage/${passHash}/`;
    const quotaExisting = await list({
      prefix: quotaPrefix,
      limit: maxEvals + 1,
    });
    if (quotaExisting.blobs.length >= maxEvals) {
      return { ok: false, code: "pass_quota_exhausted" };
    }
  }

  await put(`${ratePrefix}${Date.now()}.json`, "1", {
    access: "private",
    addRandomSuffix: true,
    contentType: "application/json",
  });

  if (enforcePassQuota) {
    await put(`sprint-pass-usage/${passHash}/${Date.now()}.json`, "1", {
      access: "private",
      addRandomSuffix: true,
      contentType: "application/json",
    });
  }

  return { ok: true };
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();
  const modelId = process.env.PM_BENCH_EVAL_MODEL || DEFAULT_EVAL_MODEL;

  try {
    if (!isAllowedOrigin(request)) {
      metric("case_eval.completed", 1, { outcome: "forbidden", model: modelId });
      return Response.json({ ok: false, code: "forbidden_origin" }, { status: 403 });
    }

    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      metric("case_eval.completed", 1, { outcome: "payload_too_large", model: modelId });
      return Response.json({ ok: false, code: "payload_too_large" }, { status: 413 });
    }

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      metric("case_eval.completed", 1, { outcome: "payload_too_large", model: modelId });
      return Response.json({ ok: false, code: "payload_too_large" }, { status: 413 });
    }

    let body: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return Response.json({ ok: false, code: "invalid_payload" }, { status: 400 });
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return Response.json({ ok: false, code: "invalid_json" }, { status: 400 });
    }

    const caseId = typeof body.caseId === "string" ? body.caseId : "";
    const spec = getCaseSpec(caseId);
    if (!spec) {
      return Response.json({ ok: false, code: "unknown_case" }, { status: 400 });
    }

    const initial = typeof body.initial === "string" ? body.initial.trim() : "";
    const revision = typeof body.revision === "string" ? body.revision.trim() : "";
    if (!initial || !revision || initial.length > MAX_DRAFT_CHARS || revision.length > MAX_DRAFT_CHARS) {
      return Response.json({ ok: false, code: "invalid_draft" }, { status: 400 });
    }

    const hintAt =
      body.hintAt === "investigate" || body.hintAt === "revise" ? body.hintAt : undefined;
    const locale = body.locale === "vi" ? "vi" : "en";

    const enabled = process.env.PM_BENCH_AI_EVAL_ENABLED === "true";
    const hasGatewayAuth = Boolean(
      process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN
    );
    if (!enabled || !hasGatewayAuth) {
      metric("case_eval.completed", 1, { outcome: "disabled", model: modelId });
      return Response.json({ ok: false, code: "ai_disabled" }, { status: 503 });
    }

    const cred = verifySprintPassCredential({
      passCode: typeof body.passCode === "string" ? body.passCode : "",
      signingSecret: process.env.PM_BENCH_SPRINT_PASS_SECRET || "",
      staticCodesCsv: process.env.PM_BENCH_SPRINT_PASS_CODES || "",
    });
    if (!cred.ok) {
      metric("case_eval.completed", 1, { outcome: cred.code, model: modelId });
      return Response.json({ ok: false, code: cred.code }, { status: 401 });
    }

    const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    const ipDayHash = hashDailyIp(request);
    if (dbUrl) {
      const sql = neon(dbUrl);
      const usage = await checkAndLogEvalUsageNeon({
        sql,
        ipDayHash,
        caseId: spec.id,
        locale,
        passHash: cred.passHash,
        enforcePassQuota: cred.mode !== "open",
        maxEvals: cred.maxEvals,
      });
      if (!usage.ok) {
        metric("case_eval.completed", 1, { outcome: usage.code, model: modelId });
        return Response.json({ ok: false, code: usage.code }, { status: 429 });
      }
    } else if (process.env.BLOB_READ_WRITE_TOKEN) {
      const usage = await checkAndLogEvalUsageBlob({
        ipDayHash,
        passHash: cred.passHash,
        enforcePassQuota: cred.mode !== "open",
        maxEvals: cred.maxEvals,
      });
      if (!usage.ok) {
        metric("case_eval.completed", 1, { outcome: usage.code, model: modelId });
        return Response.json({ ok: false, code: usage.code }, { status: 429 });
      }
    }

    const { system, prompt } = buildCaseEvaluationPrompts({
      spec,
      initial,
      revision,
      hintAt,
      locale,
    });

    const result = await generateText({
      model: modelId,
      output: Output.object({ schema: EvaluationOutputSchema }),
      system,
      prompt,
      temperature: 0,
      maxOutputTokens: 700,
    });

    const verified = verifyAndNormalizeModelSuggestions(result.output, {
      initial,
      revision,
      hintAt,
    });
    const inputTokens = result.usage?.inputTokens ?? 0;
    const outputTokens = result.usage?.outputTokens ?? 0;
    const estimatedCostUsd = estimateEvalCostUsd({
      modelId,
      inputTokens,
      outputTokens,
    });

    metric("case_eval.completed", 1, { outcome: "success", model: modelId });
    return Response.json(
      {
        ok: true,
        model: modelId,
        ratings: verified.ratings,
        fabricatedQuotesRejected: verified.fabricatedQuotesRejected,
        hintDowngrades: verified.hintDowngrades,
        estimatedCostUsd,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "[case-evaluate] handler error",
      error instanceof Error ? error.message : "unknown"
    );
    metric("case_eval.completed", 1, { outcome: "error", model: modelId });
    return Response.json({ ok: false, code: "internal_error" }, { status: 500 });
  } finally {
    metric("case_eval.duration_ms", performance.now() - startedAt, {
      model: modelId,
    });
  }
}
