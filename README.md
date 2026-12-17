# PM Bench

Practice mocks for product management analytical assessments. Built as a single-page React + TypeScript app with a 121-question original bank covering six PM skill areas: Product Analytics, Data Literacy, Chart Interpretation, Inductive Reasoning, Data Interpretation, and A/B Testing.

**Live demo:** https://pmbench.duypham.me

Auto-deploys to Vercel on every push to `main`. Pull requests get their own preview URL.

## Features

- **Full Mock** and **Topic Drill** modes with **Exam** or **Practice** feedback
- **Case Interview** guided PM simulator (`/case-interview` and `/case-interview/:caseId`) with progressive fact discovery, operational stance branching, challenge revision, transfer exercise, and self-review rubric across 9 scenarios (`checkout-mix`, `payment-retry`, `duplicate-charge`, `discovery-signal-trap`, `roadmap-binding-constraint`, `ai-eval-launch-gate`, `ai-pricing-packaging`, `strategy-wedge-cannibalization`, `commercial-margin-recovery`), tab-scoped in `sessionStorage` and separate from timed MCQ scores
- **First-party funnel telemetry & Discovery Pulse** — Vercel Web Analytics paired with a privacy-safe `POST /api/telemetry` Vercel Function (Neon Postgres, no PII, daily hashed IP rate limit) and an anonymous post-run discovery + `Interview Sprint Pass` pilot preview panel on Results and Case Review screens
- **Feature-flagged AI rubric suggestions & offline Eval Harness** — optional `POST /api/case-evaluate` second-opinion rubric assistant on Case Review (`PM_BENCH_AI_EVAL_ENABLED` off by default, enforcing verbatim quotes and investigation hint caps) backed by `npm run eval:cases` and 24 bilingual golden test cases
- 21-question Senior PM-style mock with a 30-minute timer, auto-submit, and clear 4/3/4/3/4/3 topic weighting
- 121 original practice questions, with at least 20 per topic and answer positions kept within one of even balance
- Question navigator (jump to any question) and "Next unanswered" jump
- Practice mode shows the correct answer + explanation immediately
- Weakest-topic detection and one-click drill
- localStorage history of your last 5 attempts
- Per-question timing summary on submitted attempts, including slow missed items, over-investment signals, and time-expired unanswered risk
- Copyable "Share for review" packets that open with an immediately copyable Safe Summary
- Optional senior context and trusted-review Senior Brief packets for deeper coaching
- Local `/shared-review` packet import view for reviewers, with no backend or saved imported packets
- Light and dark theme with manual toggle
- **Bilingual `EN ⇄ VI` interface and full content parity** — live language switcher (`localStorage` key `pm-bench:locale:v1`, default `en`, syncing `<html lang="en|vi">`) across all views, 9 PM Case Interviews, 10 PM Frameworks, and all 121 MCQ questions with PM/Payments domain terminology and locale number formatting without dropping active quiz or case drafts
- Keyboard-first flow: `1`–`5` answers, `Shift+1`–`Shift+3` confidence, arrow navigation, next-unanswered jump, and a shortcuts help overlay
- App modals close with Escape or a backdrop click while preserving focus restoration for keyboard users
- Mobile-friendly, accessible focus rings, `prefers-reduced-motion` respected

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default `http://localhost:5173`).

## Modes

- **Full Mock** — 21 questions across all topics, 30 minute timer, exam-style feedback at the end.
- **Topic Drill** — 10 questions on one topic, 90 seconds per question, with optional practice-mode inline feedback.

## Routes

PM Bench is still a single-page app, but core surfaces now have shareable paths:

| Path | Behavior |
| --- | --- |
| `/` | Home start surface with default selections. |
| `/full-mock` | Canonicalizes to Full Mock with Exam feedback selected. |
| `/full-mock/exam` | Full Mock with Exam feedback selected. |
| `/full-mock/practice` | Full Mock with Practice feedback selected. |
| `/topic-drill/:topic` | Canonicalizes to that topic drill with Practice feedback selected. |
| `/topic-drill/product-analytics/exam` | Product Analytics drill with Exam feedback selected. |
| `/topic-drill/product-analytics/practice` | Product Analytics drill with Practice feedback selected. |
| `/topic-drill/data-literacy/exam` | Data Literacy drill with Exam feedback selected. |
| `/topic-drill/data-literacy/practice` | Data Literacy drill with Practice feedback selected. |
| `/topic-drill/chart-interpretation/exam` | Chart Interpretation drill with Exam feedback selected. |
| `/topic-drill/chart-interpretation/practice` | Chart Interpretation drill with Practice feedback selected. |
| `/topic-drill/inductive-reasoning/exam` | Inductive Reasoning drill with Exam feedback selected. |
| `/topic-drill/inductive-reasoning/practice` | Inductive Reasoning drill with Practice feedback selected. |
| `/topic-drill/data-interpretation/exam` | Data Interpretation drill with Exam feedback selected. |
| `/topic-drill/data-interpretation/practice` | Data Interpretation drill with Practice feedback selected. |
| `/topic-drill/ab-testing/exam` | A/B Testing drill with Exam feedback selected. |
| `/topic-drill/ab-testing/practice` | A/B Testing drill with Practice feedback selected. |
| `/frameworks` | Framework quick-reference view. |
| `/shared-review` | Local senior-review reader where a reviewer can paste a Markdown or JSON packet generated by the app. |
| `/shared-review/:shareId` | Hosted private review link viewer (`noindex`), loading an expiring minimized packet via `GET /api/share-packets/:shareId` with creator revoke support. |
| `/results/:attemptId` | Same-device result review when the attempt exists in localStorage. |
| `/case-interview` | Guided Case Interview PM library (9 playable scenarios, tab-local only). |
| `/case-interview/:caseId` | Case brief, progressive fact requests, stance-based challenge, revision, transfer, and self-review (`checkout-mix`, `payment-retry`, `duplicate-charge`, `discovery-signal-trap`, `roadmap-binding-constraint`, `ai-eval-launch-gate`, `ai-pricing-packaging`, `strategy-wedge-cannibalization`, `commercial-margin-recovery`). |

Assessment routes are launch/configuration routes for new visitors: they select the mode, feedback mode, and topic, but they do not start a timed session until you press Start. On the same device, refreshing a matching in-progress assessment route restores the active local session, including the selected question set, answers, current question, confidence drafts, and remaining time. Result routes are local-only because attempts are stored in localStorage; opening a missing result ID shows a short unavailable message and returns you to the start surface.

Shared review packets are local-first portable artifacts: Results opens with a Safe Summary Markdown packet that can be copied immediately without filling a form. Users can optionally add senior-review context, switch to Senior Brief when sharing missed prompts, answer details, and explanations with a trusted reviewer, and optionally generate an expiring private link (`/shared-review/:shareId`) after checking explicit consent (`POST /api/share-packets`). Private links store minimized packets with hashed creator revoke tokens (`DELETE /api/share-packets/:shareId`), enforce `X-Robots-Tag: noindex, nofollow, noarchive` + `private, no-store` headers, and fall back seamlessly to local copy/paste if revoked or expired.

The Vercel deployment uses `vercel.json` to rewrite `/api/share-packets/:shareId` to `/api/share-packets?id=:shareId` and non-API deep links back to the Vite app (`/((?!api/).*)`) while serving Serverless Functions under `/api/*`.

See `docs/superpowers/specs/2026-05-25-hosted-private-share-links-prd.md` for the full privacy, retention, and non-enumeration contract.

## Product Roadmap & Telemetry

- **Phased roadmap:** See `docs/ROADMAP.md` and the [GitHub Projects v2 Roadmap](https://github.com/users/duypham9895/projects/3) (`Now / Next / Later / Not-Now` gated plan across Product Analytics, Customer Discovery, AI PM Evals, Product Strategy, Pricing/Monetization, Commercial Ownership, and Roadmap Prioritization).
- **Telemetry endpoint (`api/telemetry.ts`) & Gate 1 CLI (`npm run telemetry:report`):** Validates event allowlists (`session_start`, `session_complete`, `weakest_drill_click`, `share_packet_copy`, `share_link_create`, `share_link_revoke`, `case_start`, `case_stage_submit`, `case_complete`, `discovery_response`, `sprint_pass_interest`, `sprint_pass_wtp`), rejects foreign `Origin` headers (`403`) and payloads over `4096` bytes (`413`), redacts email patterns in optional notes, never stores raw IPs or User-Agent strings, and rate-limits using an ephemeral daily salted IP hash. Stores events in Neon Postgres (`pm_bench_events`) when configured or Private Vercel Blob (`telemetry/events/...`) when `BLOB_READ_WRITE_TOKEN` is connected, returning `202` gracefully if neither is configured locally; inspect funnel and WTP aggregates locally with `npm run telemetry:report -- --json`.
- **AI Case Evaluator & Interview Sprint Pass (`api/case-evaluate.ts`, `npm run pass:issue`):** Kept disabled by default (`PM_BENCH_AI_EVAL_ENABLED` unset) at `$0.00` spend and protected by a `$2/month` Vercel AI Gateway project budget guardrail when activated. Supports stateless 14-day HMAC-signed `sp1.*` Sprint Passes (`PM_BENCH_SPRINT_PASS_SECRET` / `npm run pass:issue`) or static `PM_BENCH_SPRINT_PASS_CODES` with a 40-eval per-pass quota guard (`429 pass_quota_exhausted`), `sessionStorage` pass sharing between `DiscoveryPulsePanel` and `CaseReviewPanel`, and an optional gated `https://` `VITE_SPRINT_PASS_CHECKOUT_URL` external link slot.

## Why 21 questions?

The Full Mock uses 21 questions because it is the smallest clean length for the intended six-skill shape: `4 / 3 / 4 / 3 / 4 / 3`.

That gives every skill at least 3 questions while adding one extra question to the interpretation-heavy areas:

- Product Analytics: 4
- Data Literacy: 3
- Chart Interpretation: 4
- Inductive Reasoning: 3
- Data Interpretation: 4
- A/B Testing: 3

With 20 questions, one skill has to be underweighted or the extra weight lands on the wrong area. With 30 questions, the mock becomes a longer endurance session instead of a focused 30-minute readiness check. At 21 questions, the timer stays realistic at about 85 seconds per question while preserving the calibrated topic mix.

## Build

```bash
npm run build
```

Outputs a static bundle to `dist/`. Deploys cleanly to Vercel, Netlify, or any static host.

## Maintenance Rule

Keep this README up to date with every meaningful change to features, commands, project structure, deployment behavior, validation steps, or user-facing behavior.

## Dataset Enrichment Pipeline

To expand and keep the question bank calibrated with real-world Product Manager analytical assessment patterns, the project includes a Markdown-only ingestion and verification pipeline. No database is used; every source note, candidate, approval, import archive, and run log lives under `docs/enrichment/`.

### Directory Structure

- `/docs/enrichment/source_registry.md` — allowlist, harvest policy, source fit, topic signals, and last-reviewed context.
- `/docs/enrichment/schema.md` — canonical candidate schema, lifecycle, and reviewer checklist.
- `/docs/enrichment/raw/` — manual raw text or HTML inputs that are public/permitted and need normalization.
- `/docs/enrichment/crawled/` — staged Markdown candidates plus source notes from discovery.
- `/docs/enrichment/verified/` — reviewer-approved Markdown candidates awaiting import.
- `/docs/enrichment/imported/` — archive of candidates successfully written to `src/questions.ts`.
- `/docs/enrichment/logs/` — per-run Markdown logs.
- `/docs/enrichment/pipeline_log.md` — summary execution statistics log.

### Pipeline Workflow

Candidate lifecycle:

```text
discovered -> crawled -> needs_rewrite -> needs_answer_key -> approved -> imported
discovered -> crawled -> rejected
approved -> imported
```

Safety rule: do not scrape gated, paywalled, private, login-only, or proprietary question banks. External sites are primarily source signals for assessment patterns, taxonomy, timing, and calibration unless public reuse is clearly permitted. Missing answer keys block approval.

### Commands

1. **Discover & Stage**
   ```bash
   npm run enrich:crawl
   ```
   Reads `source_registry.md`, fetches only allowed public sources, writes source notes for metadata/rubric/pattern policies, and stages any permitted/manual candidates in `/docs/enrichment/crawled/`.

2. **Auto Verification Report**
   ```bash
   npm run enrich:verify:auto
   ```
   Runs schema, provenance, answer-key, originality, duplicate, and distractor checks without approving unreviewed candidates. Clean unreviewed candidates can become `schema_valid`, not `approved`.

3. **Interactive Review & Approval**
   ```bash
   npm run enrich:verify
   ```
   Launches an interactive CLI review menu. Approval is blocked by validation errors, `needs_rewrite`, missing answer evidence, missing reviewer metadata, and unresolved warnings unless the reviewer explicitly confirms them.

4. **Import to Codebase**
   ```bash
   npm run enrich:import
   ```
   Imports only approved, reviewed, original/permitted candidates. The importer rechecks schema, approval gates, duplicates, answer-letter balance, `npm run validate:questions`, `npm run test`, and `npm run build`; failures roll back touched code, Markdown moves, and logs.

5. **Daily Path Dry Run**
   ```bash
   npm run enrich:dry-run
   ```
   Runs discovery, auto verification, and existing bank validation without importing staged candidates.

### Daily GitHub Actions

A daily workflow (`.github/workflows/enrichment-pipeline.yml`) runs discovery only: it crawls/ingests public-source signals, runs automatic verification reporting, validates the existing question bank, and opens a Pull Request with Markdown artifacts for review. It does not auto-import crawled questions into `src/questions.ts`.

Repository settings must allow GitHub Actions to create and approve Pull Requests. The repository can keep default workflow token permissions read-only because this workflow explicitly requests scoped `contents: write` and `pull-requests: write` permissions.

Approved imports are a separate manual approval gate. Run `npm run enrich:import` locally, or manually dispatch the workflow with `importApproved=true`, after Markdown candidates have reviewer approval, answer evidence, originality notes, duplicate clearance, and passing validation.

## Content validation

```bash
npm run validate:questions
npm run validate:i18n
```

Checks topic coverage, question structure, `0` weak-distractor warnings, and correct-answer letter balance (`validate:questions`), 121/121 Vietnamese MCQ translation parity, 9/9 Vietnamese Case Interview catalog parity, numeric consistency, and anti-translationese guards (`validate:i18n`), plus the offline 36-case (`4 x 9` bilingual) AI rubric guardrail suite (`eval:cases`). Also run `npm run telemetry:report -- --json` to inspect Gate 1 telemetry scorecards without exposing raw rows. When the total count is not divisible by five, exact answer-letter balance is impossible, so the importer keeps letters within one of the expected count.

## Project structure

- `src/questions.ts` — the question bank (121 questions, at least 20 per topic) plus topic config.
- `src/branding.ts` — shared product identity constants for the PM Bench name, tagline, URL, and legacy packet compatibility.
- `src/frameworks.ts` — quick-reference framework notes shown in the Frameworks view.
- `src/routes.ts` — local route parsing, canonical paths, topic slugs, and document titles.
- `src/scoring.ts` — selection, scoring, weakest-topic detection, and review building.
- `src/questionTiming.ts` — lightweight local per-question timing helpers and pacing summaries.
- `src/shareReport.ts` — local-first senior review packet derivation, Markdown rendering, and import parsing.
- `src/sharePacketStore.ts` — request validation, explicit consent enforcement, and `Safe Summary` minimization for hosted private share packets.
- `api/share-packets.ts` — Hosted Private Share Links Vercel Function (`POST`, `GET`, `DELETE`) with high-entropy IDs, creator revoke tokens, `7`/`14`-day expiry, dual Neon/Private Blob storage, and `noindex` headers.
- `src/storage.ts` — localStorage persistence of the last 5 attempts, shortcut preferences, active assessment session snapshots, and hosted share creator revoke receipts (`pm-bench:hosted-shares:v1`).
- `src/shortcuts.ts` — keyboard shortcut definitions, key matching, and editable/modal guards.
- `src/App.tsx` — UI: home, test, results, frameworks, and case interview integration.
- `src/ShareReviewViews.tsx` — code-split share/review bundle (`TimingSummaryPanel`, `ShareReviewDialog`, `SharedReviewView`, and `ImportedPacketReview`).
- `src/ModalOverlay.tsx` — shared accessible modal dialog overlay with focus trapping and Escape/backdrop handling.
- `api/telemetry.ts` — privacy-safe Vercel Function storing funnel, discovery, share-link, Sprint Pass Fake-Door, and WTP price-anchor events in Neon Postgres (`pm_bench_events`) or Private Vercel Blob fallback.
- `src/telemetryReport.ts` — pure Gate 1 telemetry scorecard aggregator powering `npm run telemetry:report`.
- `api/case-evaluate.ts` — feature-flagged Vercel Function (`PM_BENCH_AI_EVAL_ENABLED`) returning rubric-grounded AI suggestions (`ai` + `zod` + `@vercel/functions` metrics) with signed 14-day `sp1.*` Sprint Pass validation and 40-eval quota protection.
- `src/sprintPassServer.ts` & `src/sprintPassClient.ts` — stateless HMAC Sprint Pass issuer/verifier (`npm run pass:issue`) and browser `sessionStorage` + checkout URL resolver.
- `src/telemetry.ts` — browser telemetry helper managing anonymous tab-scoped IDs in `sessionStorage` (`pm-bench:anon-session:v1`).
- `src/DiscoveryPulsePanel.tsx` — bilingual post-run discovery survey and `Interview Sprint Pass` pilot preview panel.
- `src/cases/` — Case Interview domain types, reference math, authored 9-case catalog, AI evaluator prompt/guardrail helpers (`aiEvaluator.ts`), deterministic reducer, tab-scoped `sessionStorage` recovery, scoped styles (`cases.css`), and library/workspace/review views.
- `scripts/eval-case-grader.mjs` & `docs/evals/golden-case-responses.json` — offline (`$0`) and gated live 36-case (`4 x 9` bilingual) golden evaluation suite for rubric alignment, quote verification, hint caps, and simulated cost bounds.
- `docs/strategy/pm-bench-case-study.md`, `docs/strategy/unit-economics-and-sql-playbook.md`, & `docs/discovery/discovery-protocol.md` — Senior/AI PM portfolio case study, SQL gate queries, Sprint Pass pricing economics, and structured user discovery interview guides.
- `src/i18n/` — bilingual (`EN ⇄ VI`) locale state (`LocaleContext.tsx`), language toggle (`LanguageToggle.tsx`), locale formatting (`format.ts`), UI & share-report localization (`ui.ts`), Vietnamese frameworks (`frameworks.vi.ts`), Vietnamese Cases (`cases.vi.ts`), and sharded 121-question Vietnamese translations (`questions.vi.ts`).
- `docs/ROADMAP.md` — gated Now/Next/Later roadmap linking the live GitHub Projects v2 Roadmap and Milestones `M1`–`M3`.
- `public/` — Slash Stamp icons (`favicon.svg`, `pmbench-logo.svg`, `apple-touch-icon.png`), Open Graph preview (`og-card.png`, `og-card.svg`), `robots.txt`, `sitemap.xml`, and `llms.txt`.
- `vercel.json` — SPA rewrite so direct route paths serve the Vite bundle on Vercel.
- `AGENTS.md` — Codex project memory and repository working instructions.

## URL params (dev only)

- `?timerSeconds=N` — override the timer to N seconds (1 to 30) for quickly testing the auto-submit flow.
