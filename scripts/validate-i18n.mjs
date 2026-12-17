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
const { QUESTIONS } = transpileTsFile("src/questions.ts", cache);
const { QUESTIONS_VI_SEED } = transpileTsFile("src/i18n/questions-vi-seed.ts", cache);
const { QUESTIONS_VI_PA_DL } = transpileTsFile("src/i18n/questions-vi-pa-dl.ts", cache);
const { QUESTIONS_VI_CI_IR } = transpileTsFile("src/i18n/questions-vi-ci-ir.ts", cache);
const { QUESTIONS_VI_DI_AB } = transpileTsFile("src/i18n/questions-vi-di-ab.ts", cache);
const { CASE_SPECS, validateCaseCatalog } = transpileTsFile("src/cases/catalog.ts", cache);

// Minimal shim for format helpers needed when loading cases.vi.ts standalone
const { CASE_SPECS_VI, CASE_COPY_VI } = (() => {
  const { CASE_COPY } = transpileTsFile("src/cases/messages.ts", cache);
  void CASE_COPY;
  return transpileTsFile("src/i18n/cases.vi.ts", cache);
})();

const errors = [];
const warnings = [];

function recordError(msg) {
  errors.push(msg);
}

function recordWarning(msg) {
  warnings.push(msg);
}

// Check for shard overlap first
const shards = [
  ["seed", QUESTIONS_VI_SEED],
  ["pa-dl", QUESTIONS_VI_PA_DL],
  ["ci-ir", QUESTIONS_VI_CI_IR],
  ["di-ab", QUESTIONS_VI_DI_AB],
];

const seenShardIds = new Map();
const mergedVi = {};

for (const [shardName, shard] of shards) {
  if (!shard || typeof shard !== "object") {
    recordError(`Shard ${shardName} did not export an object.`);
    continue;
  }
  for (const [id, entry] of Object.entries(shard)) {
    if (seenShardIds.has(id)) {
      recordError(`Duplicate translated question ID ${id} across shards ${seenShardIds.get(id)} and ${shardName}.`);
    }
    seenShardIds.set(id, shardName);
    mergedVi[id] = entry;
  }
}

const enIds = new Set(QUESTIONS.map((q) => q.id));
const viIds = new Set(Object.keys(mergedVi));

for (const id of enIds) {
  if (!viIds.has(id)) {
    recordError(`Missing Vietnamese translation for question ${id}.`);
  }
}

for (const id of viIds) {
  if (!enIds.has(id)) {
    recordError(`Extra Vietnamese translation for unknown question ${id}.`);
  }
}

const BANNED_PATTERNS = [
  { name: "em-dash", regex: /\u2014/ },
  { name: "passive-translationese", regex: /\b(?:được|bị)\s+[^.!?\n]{1,40}\s+bởi\b/iu },
  { name: "doi-phuong", regex: /đối phương/iu },
  { name: "parenthetical-pronoun", regex: /\b(?:em|anh)\s*\(/iu },
  {
    name: "emoji",
    regex: /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u,
  },
];

function extractNumericTokens(text) {
  const matches = text.match(/\d[\d.,]*/g) ?? [];
  return matches
    .map((raw) => {
      const cleaned = raw.replace(/[.,]+$/, "");
      if (!cleaned) return null;
      // Normalize thousands separators (both 1,000 and 1.000) vs decimals (0.05 or 0,05)
      if (/^\d{1,3}([.,]\d{3})+$/.test(cleaned)) {
        return cleaned.replace(/[.,]/g, "");
      }
      return cleaned.replace(",", ".");
    })
    .filter(Boolean);
}

const CHOICE_IDS = ["A", "B", "C", "D", "E"];

for (const q of QUESTIONS) {
  const vi = mergedVi[q.id];
  if (!vi) continue;

  if (typeof vi.prompt !== "string" || vi.prompt.trim().length < 40) {
    recordError(`${q.id}: Vietnamese prompt is missing or too short.`);
  }
  if (vi.prompt === q.prompt) {
    recordError(`${q.id}: Vietnamese prompt is identical to English source.`);
  }

  if (typeof vi.explanation !== "string" || vi.explanation.trim().length < 60) {
    recordError(`${q.id}: Vietnamese explanation is missing or too short.`);
  }
  if (vi.explanation === q.explanation) {
    recordError(`${q.id}: Vietnamese explanation is identical to English source.`);
  }

  if (!vi.choices || typeof vi.choices !== "object") {
    recordError(`${q.id}: Vietnamese choices object missing.`);
    continue;
  }

  const normalizedViChoices = [];
  for (const cid of CHOICE_IDS) {
    const cText = vi.choices[cid];
    const enChoice = q.choices.find((c) => c.id === cid)?.text ?? "";
    if (typeof cText !== "string" || cText.trim().length === 0) {
      recordError(`${q.id} choice ${cid}: Vietnamese text missing or empty.`);
      continue;
    }
    if (enChoice.trim().length >= 8 && cText.trim().length < 4) {
      recordError(`${q.id} choice ${cid}: Vietnamese text unexpectedly thin ("${cText}").`);
      continue;
    }
    normalizedViChoices.push(cText.trim().toLowerCase());

    for (const { name, regex } of BANNED_PATTERNS) {
      if (regex.test(cText)) {
        recordError(`${q.id} choice ${cid}: matches banned pattern "${name}".`);
      }
    }

    const enNums = extractNumericTokens(enChoice);
    const viNums = extractNumericTokens(cText);
    for (const num of enNums) {
      if (!viNums.includes(num)) {
        recordError(
          `${q.id} choice ${cid}: missing numeric token "${num}" (EN: "${enChoice}" | VI: "${cText}").`
        );
      }
    }
  }

  if (new Set(normalizedViChoices).size !== normalizedViChoices.length) {
    recordError(`${q.id}: duplicate Vietnamese choice texts.`);
  }

  for (const field of [
    ["prompt", vi.prompt, q.prompt],
    ["explanation", vi.explanation, q.explanation],
  ]) {
    const [fieldName, viText, enText] = field;
    for (const { name, regex } of BANNED_PATTERNS) {
      if (regex.test(viText)) {
        recordError(`${q.id} ${fieldName}: matches banned pattern "${name}".`);
      }
    }
    const enNums = extractNumericTokens(enText);
    const viNums = extractNumericTokens(viText);
    for (const num of enNums) {
      if (!viNums.includes(num)) {
        recordError(
          `${q.id} ${fieldName}: missing numeric token "${num}" in Vietnamese text.`
        );
      }
    }
  }
}

// Validate 3/3 Case Interviews VI parity
if (!Array.isArray(CASE_SPECS_VI)) {
  recordError("CASE_SPECS_VI must export an array.");
} else {
  const catalogErrors = validateCaseCatalog(CASE_SPECS_VI);
  for (const err of catalogErrors) {
    recordError(`CASE_SPECS_VI catalog invalid: ${err}`);
  }

  if (CASE_SPECS_VI.length !== CASE_SPECS.length) {
    recordError(`Expected ${CASE_SPECS.length} Vietnamese cases, found ${CASE_SPECS_VI.length}.`);
  }

  for (const enSpec of CASE_SPECS) {
    const viSpec = CASE_SPECS_VI.find((c) => c.id === enSpec.id);
    if (!viSpec) {
      recordError(`Missing Vietnamese CaseSpec for ${enSpec.id}.`);
      continue;
    }
    if (viSpec.version !== enSpec.version || viSpec.difficulty !== enSpec.difficulty) {
      recordError(`Case ${enSpec.id}: version/difficulty mismatch between EN and VI.`);
    }
    const enFactIds = enSpec.facts.map((f) => f.id).join(",");
    const viFactIds = viSpec.facts.map((f) => f.id).join(",");
    if (enFactIds !== viFactIds) {
      recordError(`Case ${enSpec.id}: fact IDs mismatch (${enFactIds} vs ${viFactIds}).`);
    }
    const enStanceIds = enSpec.stances.map((s) => s.id).join(",");
    const viStanceIds = viSpec.stances.map((s) => s.id).join(",");
    if (enStanceIds !== viStanceIds) {
      recordError(`Case ${enSpec.id}: stance IDs mismatch (${enStanceIds} vs ${viStanceIds}).`);
    }
    const enChallenges = Object.keys(enSpec.challenges).sort().join(",");
    const viChallenges = Object.keys(viSpec.challenges).sort().join(",");
    if (enChallenges !== viChallenges) {
      recordError(`Case ${enSpec.id}: challenge keys mismatch.`);
    }

    const textsToLint = [
      viSpec.title,
      viSpec.briefSummary,
      ...viSpec.promptParagraphs,
      viSpec.hint,
      viSpec.transferQuestion,
      viSpec.transferAnchor,
      viSpec.unsupportedLeap,
      ...viSpec.reasoningSteps,
      viSpec.defensibleAnswer,
      viSpec.acceptableAlternatives,
      ...viSpec.facts.flatMap((f) => [f.question, f.response]),
      ...Object.values(viSpec.challenges),
    ];
    for (const txt of textsToLint) {
      for (const { name, regex } of BANNED_PATTERNS) {
        if (regex.test(txt)) {
          recordError(`Case ${enSpec.id}: matches banned pattern "${name}" in "${txt.slice(0, 60)}..."`);
        }
      }
    }
  }
}

if (!CASE_COPY_VI || typeof CASE_COPY_VI !== "object") {
  recordError("CASE_COPY_VI missing.");
}

if (warnings.length > 0) {
  console.warn(`i18n validation warnings (${warnings.length}):`);
  for (const w of warnings) console.warn(`- ${w}`);
}

if (errors.length > 0) {
  console.error(`i18n validation failed with ${errors.length} error(s):`);
  for (const e of errors.slice(0, 50)) console.error(`- ${e}`);
  if (errors.length > 50) console.error(`...and ${errors.length - 50} more.`);
  process.exit(1);
}

console.log(
  `Validated ${Object.keys(mergedVi).length}/${QUESTIONS.length} Vietnamese questions and ${CASE_SPECS_VI.length}/${CASE_SPECS.length} Vietnamese case interviews (0 errors).`
);
