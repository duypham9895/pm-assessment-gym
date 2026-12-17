import { createHash } from "node:crypto";
import { list, put } from "@vercel/blob";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { metric } from "@vercel/functions";

const MAX_BODY_BYTES = 4096;
const RATE_LIMIT_PER_10_MIN = 60;
const ANON_SESSION_RE = /^[a-zA-Z0-9_-]{8,48}$/;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/g;

export const ALLOWED_TELEMETRY_EVENTS = new Set([
  "session_start",
  "session_complete",
  "weakest_drill_click",
  "share_packet_copy",
  "case_start",
  "case_stage_submit",
  "case_complete",
  "discovery_response",
  "sprint_pass_interest",
  "sprint_pass_wtp",
  "share_link_create",
  "share_link_revoke",
] as const);

const ALLOWED_SURFACES = new Set([
  "home",
  "mcq",
  "results",
  "case",
  "shared_review",
  "frameworks",
] as const);

const ALLOWED_LOCALES = new Set(["en", "vi"] as const);

const ALLOWED_PROPERTY_KEYS = new Set([
  "mode",
  "feedbackMode",
  "topic",
  "caseId",
  "stage",
  "questionCount",
  "answeredCount",
  "correctPercent",
  "confidentWrongCount",
  "durationSeconds",
  "detailPreset",
  "targetRole",
  "painPoint",
  "priceAnchor",
  "note",
] as const);

let schemaReadyUrl: string | null = null;

export function resetTelemetrySchemaCacheForTests() {
  schemaReadyUrl = null;
}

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

function sanitizeString(value: string, maxLength: number): string {
  return value
    .replace(CONTROL_CHARS_RE, " ")
    .replace(EMAIL_RE, "[redacted]")
    .trim()
    .slice(0, maxLength);
}

function sanitizeProperties(raw: unknown): Record<string, string | number> | null {
  if (raw === undefined) return {};
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const sanitized: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!ALLOWED_PROPERTY_KEYS.has(key as never)) continue;
    if (typeof value === "number") {
      if (Number.isFinite(value)) {
        sanitized[key] = value;
      }
      continue;
    }
    if (typeof value === "string") {
      const limit = key === "note" ? 200 : 64;
      const cleaned = sanitizeString(value, limit);
      if (cleaned.length > 0) {
        sanitized[key] = cleaned;
      }
    }
  }
  return sanitized;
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

async function ensureTelemetrySchema(
  sql: NeonQueryFunction<false, false>,
  dbUrl: string
) {
  if (schemaReadyUrl === dbUrl) return;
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
  await sql`
    CREATE INDEX IF NOT EXISTS idx_pm_bench_events_created_event
      ON pm_bench_events (created_at DESC, event_name)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_pm_bench_events_rate
      ON pm_bench_events (ip_day_hash, created_at DESC)
  `;
  schemaReadyUrl = dbUrl;
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();
  let metricEvent = "unknown";

  try {
    if (!isAllowedOrigin(request)) {
      metric("telemetry.ingested", 1, { outcome: "forbidden", event: metricEvent });
      return Response.json({ ok: false, error: "forbidden_origin" }, { status: 403 });
    }

    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      metric("telemetry.ingested", 1, { outcome: "payload_too_large", event: metricEvent });
      return Response.json({ ok: false, error: "payload_too_large" }, { status: 413 });
    }

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      metric("telemetry.ingested", 1, { outcome: "payload_too_large", event: metricEvent });
      return Response.json({ ok: false, error: "payload_too_large" }, { status: 413 });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      metric("telemetry.ingested", 1, { outcome: "invalid_json", event: metricEvent });
      return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      metric("telemetry.ingested", 1, { outcome: "invalid_payload", event: metricEvent });
      return Response.json({ ok: false, error: "invalid_payload" }, { status: 400 });
    }

    const body = parsed as Record<string, unknown>;
    const eventName = typeof body.eventName === "string" ? body.eventName : "";
    const surface = typeof body.surface === "string" ? body.surface : "";
    const locale = typeof body.locale === "string" ? body.locale : "";
    const anonSessionId = typeof body.anonSessionId === "string" ? body.anonSessionId : "";

    if (!ALLOWED_TELEMETRY_EVENTS.has(eventName as never)) {
      metric("telemetry.ingested", 1, { outcome: "invalid_event", event: metricEvent });
      return Response.json({ ok: false, error: "invalid_event" }, { status: 400 });
    }
    metricEvent = eventName;

    if (!ALLOWED_SURFACES.has(surface as never)) {
      metric("telemetry.ingested", 1, { outcome: "invalid_surface", event: metricEvent });
      return Response.json({ ok: false, error: "invalid_surface" }, { status: 400 });
    }

    if (!ALLOWED_LOCALES.has(locale as never)) {
      metric("telemetry.ingested", 1, { outcome: "invalid_locale", event: metricEvent });
      return Response.json({ ok: false, error: "invalid_locale" }, { status: 400 });
    }

    if (!ANON_SESSION_RE.test(anonSessionId)) {
      metric("telemetry.ingested", 1, { outcome: "invalid_session", event: metricEvent });
      return Response.json({ ok: false, error: "invalid_session" }, { status: 400 });
    }

    const properties = sanitizeProperties(body.properties);
    if (!properties) {
      metric("telemetry.ingested", 1, { outcome: "invalid_properties", event: metricEvent });
      return Response.json({ ok: false, error: "invalid_properties" }, { status: 400 });
    }

    const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!dbUrl) {
      const hasPrivateBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
      if (!hasPrivateBlob) {
        metric("telemetry.ingested", 1, { outcome: "skipped", event: metricEvent });
        return Response.json({ ok: true, stored: false }, { status: 202 });
      }

      const ipDayHash = hashDailyIp(request);
      const utcDay = new Date().toISOString().slice(0, 10);
      const tenMinBucket = Math.floor(Date.now() / 600_000);
      const bucketPrefix = `telemetry/events/${utcDay}/${ipDayHash}/${tenMinBucket}-`;
      const existing = await list({
        prefix: bucketPrefix,
        limit: RATE_LIMIT_PER_10_MIN + 1,
      });

      if (existing.blobs.length >= RATE_LIMIT_PER_10_MIN) {
        metric("telemetry.ingested", 1, { outcome: "rate_limited", event: metricEvent });
        return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
      }

      await put(
        `${bucketPrefix}${Date.now()}-${anonSessionId}.json`,
        JSON.stringify({
          createdAt: new Date().toISOString(),
          eventName,
          surface,
          locale,
          anonSessionId,
          ipDayHash,
          properties,
        }),
        {
          access: "private",
          addRandomSuffix: true,
          contentType: "application/json",
        }
      );

      metric("telemetry.ingested", 1, { outcome: "stored_blob", event: metricEvent });
      return Response.json({ ok: true, stored: true }, { status: 200 });
    }

    const sql = neon(dbUrl);
    await ensureTelemetrySchema(sql, dbUrl);

    const ipDayHash = hashDailyIp(request);
    const rateRows = (await sql`
      SELECT COUNT(*)::int AS cnt
      FROM pm_bench_events
      WHERE ip_day_hash = ${ipDayHash}
        AND created_at > NOW() - INTERVAL '10 minutes'
    `) as Array<{ cnt?: number | string }>;

    const recentCount = Number(rateRows[0]?.cnt ?? 0);
    if (recentCount >= RATE_LIMIT_PER_10_MIN) {
      metric("telemetry.ingested", 1, { outcome: "rate_limited", event: metricEvent });
      return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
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
        ${eventName},
        ${surface},
        ${locale},
        ${anonSessionId},
        ${ipDayHash},
        ${JSON.stringify(properties)}::jsonb
      )
    `;

    metric("telemetry.ingested", 1, { outcome: "stored", event: metricEvent });
    return Response.json({ ok: true, stored: true }, { status: 200 });
  } catch (error) {
    console.error(
      "[telemetry] handler error",
      error instanceof Error ? error.message : "unknown"
    );
    metric("telemetry.ingested", 1, { outcome: "error", event: metricEvent });
    return Response.json({ ok: false, error: "internal_error" }, { status: 500 });
  } finally {
    metric("telemetry.duration_ms", performance.now() - startedAt, {
      event: metricEvent,
    });
  }
}
