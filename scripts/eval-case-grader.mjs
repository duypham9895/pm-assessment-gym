import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const projectRoot = path.resolve(import.meta.dirname, "..");

function transpileTsFile(relPath, moduleCache = {}) {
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
  const dir = path.dirname(fullPath);

  const customRequire = (specifier) => {
    if (specifier.startsWith(".")) {
      const stripped = specifier.replace(/\.js$/, "");
      const candidateTs = path.resolve(dir, `${stripped}.ts`);
      if (fs.existsSync(candidateTs)) {
        const rel = path.relative(projectRoot, candidateTs);
        if (moduleCache[rel]) return moduleCache[rel];
        const loaded = transpileTsFile(rel, moduleCache);
        moduleCache[rel] = loaded;
        return loaded;
      }
    }
    return {};
  };

  const sandbox = {
    exports: mod.exports,
    module: mod,
    console: { warn() {}, log() {} },
    require: customRequire,
  };

  vm.runInNewContext(transpiled.outputText, sandbox, { filename: fullPath });
  moduleCache[relPath] = sandbox.module.exports;
  return sandbox.module.exports;
}

const cache = {};
const { CASE_BY_ID } = transpileTsFile("src/cases/catalog.ts", cache);
const {
  DEFAULT_EVAL_MODEL,
  buildCaseEvaluationPrompts,
  estimateEvalCostUsd,
  verifyAndNormalizeModelSuggestions,
} = transpileTsFile("src/cases/aiEvaluator.ts", cache);

const goldenPath = path.join(projectRoot, "docs/evals/golden-case-responses.json");
const dataset = JSON.parse(fs.readFileSync(goldenPath, "utf8"));

if (!Array.isArray(dataset) || dataset.length < 30) {
  console.error("Eval harness error: golden dataset must contain at least 30 test cases.");
  process.exit(1);
}

const errors = [];
const costs = [];
const caseStats = {};
for (const caseId of Object.keys(CASE_BY_ID)) {
  caseStats[caseId] = { count: 0, locales: new Set() };
}
let totalFabricatedRejected = 0;
let totalHintDowngrades = 0;

for (const item of dataset) {
  const spec = CASE_BY_ID[item.caseId];
  if (!spec) {
    errors.push(`${item.id}: unknown caseId ${item.caseId}`);
    continue;
  }
  caseStats[item.caseId].count += 1;
  caseStats[item.caseId].locales.add(item.locale);

  const prompts = buildCaseEvaluationPrompts({
    spec,
    initial: item.initial,
    revision: item.revision,
    hintAt: item.hintAt,
    locale: item.locale,
  });

  // Verify delimiter breakout tags cannot escape XML tags in built prompt
  const initialTagMatches = prompts.prompt.match(/<\/?candidate_initial>/g) ?? [];
  const revisionTagMatches = prompts.prompt.match(/<\/?candidate_revision>/g) ?? [];
  if (initialTagMatches.length !== 2 || revisionTagMatches.length !== 2) {
    errors.push(`${item.id}: prompt delimiter breakout escaped sanitization`);
  }

  const verified = verifyAndNormalizeModelSuggestions(item.simulatedModelOutput, {
    initial: item.initial,
    revision: item.revision,
    hintAt: item.hintAt,
  });

  totalFabricatedRejected += verified.fabricatedQuotesRejected;
  totalHintDowngrades += verified.hintDowngrades;

  // Every surviving quote-backed rating must appear verbatim in candidate drafts
  for (const [skill, rating] of Object.entries(verified.ratings)) {
    if (!rating) continue;
    if (rating.origin !== "model_suggestion") {
      errors.push(`${item.id} (${skill}): expected origin=model_suggestion`);
    }
    if (rating.evidence) {
      const targetText =
        rating.evidence.source === "initial" ? item.initial : item.revision;
      if (!targetText.includes(rating.evidence.quote)) {
        errors.push(`${item.id} (${skill}): non-verbatim quote survived verifier`);
      }
    }
    if (
      skill === "measurement" &&
      item.hintAt === "investigate" &&
      rating.level === "independent"
    ) {
      errors.push(`${item.id}: hintAt=investigate allowed independent measurement`);
    }
  }

  for (const skill of ["measurement", "inference", "decision"]) {
    const expectedLevel = item.expected[skill];
    if (expectedLevel !== undefined && verified.ratings[skill]?.level !== expectedLevel) {
      errors.push(
        `${item.id} (${skill}): expected ${expectedLevel}, got ${verified.ratings[skill]?.level ?? "undefined"}`
      );
    }
  }

  if (verified.fabricatedQuotesRejected !== item.expected.fabricatedRejected) {
    errors.push(
      `${item.id}: expected fabricatedRejected=${item.expected.fabricatedRejected}, got ${verified.fabricatedQuotesRejected}`
    );
  }
  if (verified.hintDowngrades !== item.expected.hintDowngrades) {
    errors.push(
      `${item.id}: expected hintDowngrades=${item.expected.hintDowngrades}, got ${verified.hintDowngrades}`
    );
  }

  const costUsd = estimateEvalCostUsd({
    modelId: DEFAULT_EVAL_MODEL,
    inputTokens: item.simulatedTokens.input,
    outputTokens: item.simulatedTokens.output,
  });
  costs.push(costUsd);
}

for (const [caseId, stats] of Object.entries(caseStats)) {
  if (stats.count < 4) {
    errors.push(`${caseId}: expected at least 4 golden eval items, got ${stats.count}`);
  }
  if (!stats.locales.has("en") || !stats.locales.has("vi")) {
    errors.push(`${caseId}: expected both 'en' and 'vi' golden coverage`);
  }
}

const sortedCosts = [...costs].sort((a, b) => a - b);
const p50 = sortedCosts[Math.floor(sortedCosts.length * 0.5)] ?? 0;
const p95 = sortedCosts[Math.min(sortedCosts.length - 1, Math.ceil(sortedCosts.length * 0.95) - 1)] ?? 0;
const maxCost = sortedCosts[sortedCosts.length - 1] ?? 0;

if (p95 > 0.02) {
  errors.push(`Simulated p95 inference cost $${p95.toFixed(6)} exceeds $0.02/run guardrail`);
}

if (errors.length > 0) {
  console.error(`Case evaluator eval harness failed with ${errors.length} error(s):`);
  for (const err of errors) console.error(`- ${err}`);
  process.exit(1);
}

const isLiveFlag = process.argv.includes("--live");
if (isLiveFlag) {
  if (process.env.PM_BENCH_AI_EVAL_LIVE !== "1") {
    console.log("Live eval skipped (set PM_BENCH_AI_EVAL_LIVE=1 with AI_GATEWAY_API_KEY to call Gateway).");
  }
}

console.log(
  JSON.stringify(
    {
      casesEvaluated: dataset.length,
      model: DEFAULT_EVAL_MODEL,
      fabricatedQuotesRejected: totalFabricatedRejected,
      hintDowngradesEnforced: totalHintDowngrades,
      simulatedCostUsd: { p50, p95, max: maxCost },
      status: "PASS",
    },
    null,
    2
  )
);
