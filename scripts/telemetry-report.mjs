import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const projectRoot = path.resolve(import.meta.dirname, "..");

function transpileTsFile(relPath) {
  const fullPath = path.join(projectRoot, relPath);
  const source = fs.readFileSync(fullPath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: fullPath,
  });
  const mod = { exports: {} };
  vm.runInNewContext(
    transpiled.outputText,
    { exports: mod.exports, module: mod, console },
    { filename: fullPath }
  );
  return mod.exports;
}

const {
  aggregateTelemetryScorecard,
  renderTelemetryScorecardMarkdown,
} = transpileTsFile("src/telemetryReport.ts");

function parseArgs(argv) {
  let days = 14;
  let fromFile = "";
  let asJson = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") {
      asJson = true;
    } else if (arg === "--from-file" && argv[i + 1]) {
      fromFile = argv[++i];
    } else if (arg === "--days" && argv[i + 1]) {
      const parsed = Number(argv[++i]);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 365) {
        days = Math.floor(parsed);
      }
    }
  }

  return { days, fromFile, asJson };
}

function listUtcDatePrefixes(days) {
  const prefixes = [];
  const now = new Date();
  for (let i = 0; i < days; i += 1) {
    const dayDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    prefixes.push(`telemetry/events/${dayDate.toISOString().slice(0, 10)}/`);
  }
  return prefixes;
}

async function loadFromFile(filePath) {
  const resolved = path.resolve(process.cwd(), filePath);
  const parsed = JSON.parse(fs.readFileSync(resolved, "utf8"));
  return Array.isArray(parsed) ? parsed : [];
}

async function loadFromNeon(dbUrl, days) {
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(dbUrl);
  const rows = await sql`
    SELECT created_at, event_name, surface, locale, anon_session_id, properties
    FROM pm_bench_events
    WHERE created_at >= NOW() - (${days} * INTERVAL '1 day')
    ORDER BY created_at ASC
    LIMIT 10000
  `;
  return rows.map((row) => ({
    createdAt: new Date(row.created_at).toISOString(),
    eventName: String(row.event_name || ""),
    surface: String(row.surface || ""),
    locale: String(row.locale || "en"),
    anonSessionId: String(row.anon_session_id || ""),
    properties: row.properties && typeof row.properties === "object" ? row.properties : {},
  }));
}

async function loadFromPrivateBlob(days) {
  const { get, list } = await import("@vercel/blob");
  const events = [];
  const prefixes = listUtcDatePrefixes(days);

  for (const prefix of prefixes) {
    let cursor;
    do {
      const page = await list({ prefix, limit: 250, cursor });
      for (const blob of page.blobs) {
        const res = await get(blob.pathname, { access: "private", useCache: true });
        if (!res || res.statusCode !== 200 || !res.stream) continue;
        try {
          const parsed = JSON.parse(await new Response(res.stream).text());
          if (parsed && typeof parsed === "object") {
            events.push(parsed);
          }
        } catch {
          // Ignore malformed event blobs
        }
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
  return events;
}

const { days, fromFile, asJson } = parseArgs(process.argv.slice(2));
let source = "unconfigured_local";
let events = [];

if (fromFile) {
  source = `file:${fromFile}`;
  events = await loadFromFile(fromFile);
} else if (process.env.DATABASE_URL || process.env.POSTGRES_URL) {
  source = "neon_postgres";
  events = await loadFromNeon(process.env.DATABASE_URL || process.env.POSTGRES_URL, days);
} else if (process.env.BLOB_READ_WRITE_TOKEN) {
  source = "vercel_private_blob";
  events = await loadFromPrivateBlob(days);
}

const scorecard = aggregateTelemetryScorecard(events);

if (asJson) {
  console.log(JSON.stringify({ source, days, scorecard }, null, 2));
} else {
  console.log(renderTelemetryScorecardMarkdown(scorecard, `${source} · ${days}d`));
}
