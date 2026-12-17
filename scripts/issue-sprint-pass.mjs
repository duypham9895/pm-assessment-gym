import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const projectRoot = path.resolve(import.meta.dirname, "..");
const sourcePath = path.join(projectRoot, "src/sprintPassServer.ts");
const source = fs.readFileSync(sourcePath, "utf8");
const transpiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  },
  fileName: sourcePath,
});

const mod = { exports: {} };
vm.runInNewContext(
  transpiled.outputText,
  { exports: mod.exports, module: mod, require, Buffer, console },
  { filename: sourcePath }
);

const { issueSignedSprintPassToken } = mod.exports;

const argv = process.argv.slice(2);
if (argv.includes("--help") || argv.includes("-h")) {
  console.log(
    "Usage: PM_BENCH_SPRINT_PASS_SECRET=<secret> npm run pass:issue -- [--days 14] [--max-evals 40] [--cohort pilot]"
  );
  process.exit(0);
}

let days = 14;
let maxEvals = 40;
let cohort = "pilot";

for (let i = 0; i < argv.length; i += 1) {
  if (argv[i] === "--days" && argv[i + 1]) {
    days = Number(argv[++i]);
  } else if (argv[i] === "--max-evals" && argv[i + 1]) {
    maxEvals = Number(argv[++i]);
  } else if (argv[i] === "--cohort" && argv[i + 1]) {
    cohort = argv[++i];
  }
}

const secret = (process.env.PM_BENCH_SPRINT_PASS_SECRET || "").trim();
if (!secret) {
  console.error(
    "Missing PM_BENCH_SPRINT_PASS_SECRET environment variable. Set it in your shell to issue a 14-day signed Sprint Pass token."
  );
  process.exit(1);
}

const issued = issueSignedSprintPassToken({
  secret,
  ttlDays: days,
  maxEvals,
  cohort,
});

console.log(JSON.stringify(issued, null, 2));
