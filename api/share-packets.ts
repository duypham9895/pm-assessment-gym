import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { del, get, list, put } from "@vercel/blob";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { metric } from "@vercel/functions";
import {
  DELETE_TOKEN_RE,
  SHARE_ID_RE,
  validateAndMinimizeHostedShareRequest,
  type StoredSharePacketRecord,
} from "../src/sharePacketStore.js";

const MAX_BODY_BYTES = 32768;
const RATE_LIMIT_PER_10_MIN = 15;

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
} as const;

let schemaReadyUrl: string | null = null;

export function resetSharePacketSchemaCacheForTests() {
  schemaReadyUrl = null;
}

function unavailableResponse() {
  return Response.json(
    { ok: false, code: "packet_unavailable" },
    { status: 404, headers: PRIVATE_HEADERS }
  );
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

function resolveBaseOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).origin;
    } catch {
      // fall back to forwarded/host header
    }
  }
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    new URL(request.url).host;
  const proto = request.headers.get("x-forwarded-proto") || "https";
  return `${proto}://${host}`;
}

function extractShareId(request: Request): string {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get("id")?.trim();
  if (fromQuery) return fromQuery;
  const match = url.pathname.match(/^\/api\/share-packets\/([^/?#]+)$/);
  if (!match?.[1]) return "";
  try {
    return decodeURIComponent(match[1]).trim();
  } catch {
    return match[1].trim();
  }
}

async function extractDeleteToken(request: Request): Promise<string> {
  const auth = request.headers.get("authorization") ?? "";
  const bearerMatch = auth.match(/^Bearer\s+(.+)$/i);
  if (bearerMatch?.[1]) {
    return bearerMatch[1].trim();
  }
  try {
    const raw = await request.text();
    if (!raw || Buffer.byteLength(raw, "utf8") > 2048) return "";
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return typeof parsed?.deleteToken === "string" ? parsed.deleteToken.trim() : "";
  } catch {
    return "";
  }
}

function verifyDeleteToken(deleteToken: string, storedHashHex: string): boolean {
  if (!DELETE_TOKEN_RE.test(deleteToken)) return false;
  const provided = createHash("sha256").update(deleteToken).digest();
  const expected = Buffer.from(storedHashHex, "hex");
  return expected.length === provided.length && timingSafeEqual(provided, expected);
}

async function ensureNeonShareSchema(
  sql: NeonQueryFunction<false, false>,
  dbUrl: string
) {
  if (schemaReadyUrl === dbUrl) return;
  await sql`
    CREATE TABLE IF NOT EXISTS pm_bench_share_packets (
      share_id TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL,
      detail_preset TEXT NOT NULL,
      delete_token_hash TEXT NOT NULL,
      revoked_at TIMESTAMPTZ NULL,
      packet_json JSONB NOT NULL
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_pm_bench_share_packets_expires
      ON pm_bench_share_packets (expires_at)
  `;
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
  schemaReadyUrl = dbUrl;
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();
  try {
    if (!isAllowedOrigin(request)) {
      metric("share_packet.create", 1, { outcome: "forbidden" });
      return Response.json(
        { ok: false, code: "forbidden_origin" },
        { status: 403, headers: PRIVATE_HEADERS }
      );
    }

    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      metric("share_packet.create", 1, { outcome: "payload_too_large" });
      return Response.json(
        { ok: false, code: "payload_too_large" },
        { status: 413, headers: PRIVATE_HEADERS }
      );
    }

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      metric("share_packet.create", 1, { outcome: "payload_too_large" });
      return Response.json(
        { ok: false, code: "payload_too_large" },
        { status: 413, headers: PRIVATE_HEADERS }
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      metric("share_packet.create", 1, { outcome: "invalid_json" });
      return Response.json(
        { ok: false, code: "invalid_json" },
        { status: 400, headers: PRIVATE_HEADERS }
      );
    }

    const validated = validateAndMinimizeHostedShareRequest(parsed);
    if (!validated.ok) {
      metric("share_packet.create", 1, { outcome: validated.code });
      return Response.json(
        { ok: false, code: validated.code },
        { status: 400, headers: PRIVATE_HEADERS }
      );
    }

    const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
    if (!dbUrl && !hasBlob) {
      metric("share_packet.create", 1, { outcome: "storage_unavailable" });
      return Response.json(
        { ok: false, code: "storage_unavailable" },
        { status: 503, headers: PRIVATE_HEADERS }
      );
    }

    const ipDayHash = hashDailyIp(request);

    if (dbUrl) {
      const sql = neon(dbUrl);
      await ensureNeonShareSchema(sql, dbUrl);

      const rateRows = (await sql`
        SELECT COUNT(*)::int AS cnt
        FROM pm_bench_events
        WHERE ip_day_hash = ${ipDayHash}
          AND event_name = 'share_packet_create'
          AND created_at > NOW() - INTERVAL '10 minutes'
      `) as Array<{ cnt?: number | string }>;

      if (Number(rateRows[0]?.cnt ?? 0) >= RATE_LIMIT_PER_10_MIN) {
        metric("share_packet.create", 1, { outcome: "rate_limited" });
        return Response.json(
          { ok: false, code: "rate_limited" },
          { status: 429, headers: PRIVATE_HEADERS }
        );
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
          'share_packet_create',
          'shared_review',
          'en',
          'share-gateway',
          ${ipDayHash},
          ${JSON.stringify({ detailPreset: validated.detailPreset, ttlDays: validated.ttlDays })}::jsonb
        )
      `;
    } else {
      const utcDay = new Date().toISOString().slice(0, 10);
      const tenMinBucket = Math.floor(Date.now() / 600_000);
      const ratePrefix = `telemetry/share-rate/${utcDay}/${ipDayHash}/${tenMinBucket}-`;
      const existing = await list({
        prefix: ratePrefix,
        limit: RATE_LIMIT_PER_10_MIN + 1,
      });

      if (existing.blobs.length >= RATE_LIMIT_PER_10_MIN) {
        metric("share_packet.create", 1, { outcome: "rate_limited" });
        return Response.json(
          { ok: false, code: "rate_limited" },
          { status: 429, headers: PRIVATE_HEADERS }
        );
      }

      await put(`${ratePrefix}${Date.now()}.json`, "1", {
        access: "private",
        addRandomSuffix: true,
        contentType: "application/json",
      });
    }

    const shareId = randomBytes(18).toString("base64url");
    const deleteToken = randomBytes(24).toString("base64url");
    const deleteTokenHash = createHash("sha256").update(deleteToken).digest("hex");
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(
      Date.now() + validated.ttlDays * 86_400_000
    ).toISOString();

    const record: StoredSharePacketRecord = {
      version: 1,
      shareId,
      createdAt,
      expiresAt,
      detailPreset: validated.detailPreset,
      deleteTokenHash,
      packet: validated.packet,
    };

    if (dbUrl) {
      const sql = neon(dbUrl);
      await sql`
        INSERT INTO pm_bench_share_packets (
          share_id,
          created_at,
          expires_at,
          detail_preset,
          delete_token_hash,
          packet_json
        ) VALUES (
          ${shareId},
          ${createdAt}::timestamptz,
          ${expiresAt}::timestamptz,
          ${validated.detailPreset},
          ${deleteTokenHash},
          ${JSON.stringify(validated.packet)}::jsonb
        )
      `;
    } else {
      await put(`share-packets/${shareId}.json`, JSON.stringify(record), {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/json",
      });
    }

    const url = `${resolveBaseOrigin(request)}/shared-review/${shareId}`;
    metric("share_packet.create", 1, { outcome: "created" });

    return Response.json(
      {
        ok: true,
        shareId,
        deleteToken,
        url,
        createdAt,
        expiresAt,
        detailPreset: validated.detailPreset,
      },
      { status: 201, headers: PRIVATE_HEADERS }
    );
  } catch (error) {
    console.error(
      "[share-packets] create error",
      error instanceof Error ? error.message : "unknown"
    );
    metric("share_packet.create", 1, { outcome: "error" });
    return Response.json(
      { ok: false, code: "internal_error" },
      { status: 500, headers: PRIVATE_HEADERS }
    );
  } finally {
    metric("share_packet.duration_ms", performance.now() - startedAt, { method: "POST" });
  }
}

export async function GET(request: Request): Promise<Response> {
  const startedAt = performance.now();
  try {
    const shareId = extractShareId(request);
    if (!shareId || !SHARE_ID_RE.test(shareId)) {
      metric("share_packet.read", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
    if (!dbUrl && !hasBlob) {
      metric("share_packet.read", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    if (dbUrl) {
      const sql = neon(dbUrl);
      await ensureNeonShareSchema(sql, dbUrl);
      const rows = (await sql`
        SELECT
          share_id,
          created_at,
          expires_at,
          detail_preset,
          revoked_at,
          packet_json
        FROM pm_bench_share_packets
        WHERE share_id = ${shareId}
        LIMIT 1
      `) as Array<{
        share_id?: string;
        created_at?: string | Date;
        expires_at?: string | Date;
        detail_preset?: "safe_summary" | "senior_brief";
        revoked_at?: string | Date | null;
        packet_json?: unknown;
      }>;

      const row = rows[0];
      if (!row || row.revoked_at) {
        metric("share_packet.read", 1, { outcome: "unavailable" });
        return unavailableResponse();
      }
      const expiresMs = row.expires_at ? Date.parse(String(row.expires_at)) : NaN;
      if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
        metric("share_packet.read", 1, { outcome: "unavailable" });
        return unavailableResponse();
      }

      metric("share_packet.read", 1, { outcome: "ok" });
      return Response.json(
        {
          ok: true,
          shareId: row.share_id,
          createdAt: new Date(String(row.created_at)).toISOString(),
          expiresAt: new Date(String(row.expires_at)).toISOString(),
          detailPreset: row.detail_preset,
          packet: row.packet_json,
        },
        { status: 200, headers: PRIVATE_HEADERS }
      );
    }

    const blobResult = await get(`share-packets/${shareId}.json`, {
      access: "private",
      useCache: false,
    });

    if (!blobResult || blobResult.statusCode !== 200 || !blobResult.stream) {
      metric("share_packet.read", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    const text = await new Response(blobResult.stream).text();
    let record: StoredSharePacketRecord;
    try {
      record = JSON.parse(text) as StoredSharePacketRecord;
    } catch {
      metric("share_packet.read", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    if (!record || record.version !== 1 || record.revokedAt) {
      metric("share_packet.read", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    const expiresMs = Date.parse(record.expiresAt);
    if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
      await del(blobResult.blob.url).catch(() => {});
      metric("share_packet.read", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    metric("share_packet.read", 1, { outcome: "ok" });
    return Response.json(
      {
        ok: true,
        shareId: record.shareId,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
        detailPreset: record.detailPreset,
        packet: record.packet,
      },
      { status: 200, headers: PRIVATE_HEADERS }
    );
  } catch (error) {
    console.error(
      "[share-packets] read error",
      error instanceof Error ? error.message : "unknown"
    );
    metric("share_packet.read", 1, { outcome: "error" });
    return Response.json(
      { ok: false, code: "internal_error" },
      { status: 500, headers: PRIVATE_HEADERS }
    );
  } finally {
    metric("share_packet.duration_ms", performance.now() - startedAt, { method: "GET" });
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const startedAt = performance.now();
  try {
    if (!isAllowedOrigin(request)) {
      metric("share_packet.delete", 1, { outcome: "forbidden" });
      return Response.json(
        { ok: false, code: "forbidden_origin" },
        { status: 403, headers: PRIVATE_HEADERS }
      );
    }

    const shareId = extractShareId(request);
    const deleteToken = await extractDeleteToken(request);
    if (!shareId || !SHARE_ID_RE.test(shareId) || !DELETE_TOKEN_RE.test(deleteToken)) {
      metric("share_packet.delete", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
    if (!dbUrl && !hasBlob) {
      metric("share_packet.delete", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    if (dbUrl) {
      const sql = neon(dbUrl);
      await ensureNeonShareSchema(sql, dbUrl);
      const rows = (await sql`
        SELECT delete_token_hash, revoked_at
        FROM pm_bench_share_packets
        WHERE share_id = ${shareId}
        LIMIT 1
      `) as Array<{ delete_token_hash?: string; revoked_at?: string | null }>;

      const row = rows[0];
      if (
        !row ||
        row.revoked_at ||
        !row.delete_token_hash ||
        !verifyDeleteToken(deleteToken, row.delete_token_hash)
      ) {
        metric("share_packet.delete", 1, { outcome: "unavailable" });
        return unavailableResponse();
      }

      await sql`
        UPDATE pm_bench_share_packets
        SET revoked_at = NOW(), packet_json = '{}'::jsonb
        WHERE share_id = ${shareId}
      `;
      metric("share_packet.delete", 1, { outcome: "revoked" });
      return Response.json({ ok: true, revoked: true }, { status: 200, headers: PRIVATE_HEADERS });
    }

    const blobResult = await get(`share-packets/${shareId}.json`, {
      access: "private",
      useCache: false,
    });
    if (!blobResult || blobResult.statusCode !== 200 || !blobResult.stream) {
      metric("share_packet.delete", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    const text = await new Response(blobResult.stream).text();
    let record: StoredSharePacketRecord;
    try {
      record = JSON.parse(text) as StoredSharePacketRecord;
    } catch {
      metric("share_packet.delete", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    if (
      !record ||
      record.revokedAt ||
      !record.deleteTokenHash ||
      !verifyDeleteToken(deleteToken, record.deleteTokenHash)
    ) {
      metric("share_packet.delete", 1, { outcome: "unavailable" });
      return unavailableResponse();
    }

    await del(blobResult.blob.url);
    metric("share_packet.delete", 1, { outcome: "revoked" });
    return Response.json({ ok: true, revoked: true }, { status: 200, headers: PRIVATE_HEADERS });
  } catch (error) {
    console.error(
      "[share-packets] delete error",
      error instanceof Error ? error.message : "unknown"
    );
    metric("share_packet.delete", 1, { outcome: "error" });
    return Response.json(
      { ok: false, code: "internal_error" },
      { status: 500, headers: PRIVATE_HEADERS }
    );
  } finally {
    metric("share_packet.duration_ms", performance.now() - startedAt, { method: "DELETE" });
  }
}
