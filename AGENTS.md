# Repository Instructions

## Project Memory

PM Bench is a single-page React + TypeScript app for timed Product Manager analytical assessment practice and guided Case Interview reasoning drills. The current product is a practice accelerator, not a broad learning platform: help candidates set a baseline, review mistakes, drill weak topics, practice incomplete-evidence payments cases, and refresh PM frameworks quickly.

The app is deployed from `main` to Vercel. The live demo listed in `README.md` is `https://pmbench.duypham.me`.

## Principal Rules

1. Keep `README.md` up to date with every meaningful change. When features, commands, project structure, deployment behavior, validation steps, or user-facing behavior change, update the README in the same work session so it remains the current source of truth.
2. Prefer the core loop over feature count: Full Mock -> Results -> Weakest Drill -> Review -> repeat.
3. Keep the UI calm, fast, dense, and assessment-focused. Do not turn the app into a marketing landing page.
4. Keep the core assessment loop (`121` MCQs, `21`-question mock, guided cases) free and login-free. Follow the evidence-gated Dual-Engine roadmap in `docs/ROADMAP.md`: Phase 1 (`Now`) adds privacy-safe first-party funnel telemetry (`/api/telemetry` + Vercel Web Analytics) and `DiscoveryPulsePanel`; Phase 2 (`Next`) adds the feature-flagged `/api/case-evaluate` AI rubric suggestion endpoint (`PM_BENCH_AI_EVAL_ENABLED` defaults off, capped at `$2/month` in AI Gateway) and offline `npm run eval:cases` harness; Phase 3 (`Later`) adds dual-store Private Vercel Blob + Neon Postgres persistence and Hosted Private Share Links (`/api/share-packets` + `/shared-review/:shareId`), while keeping user accounts, open AI tutor chat, readiness-score formulas, and automated payment checkout out of scope until their phase gates pass.
5. Treat content quality as product quality. Realistic prompts, plausible distractors, useful explanations, and calibrated difficulty matter more than adding new surfaces.
6. Preserve existing unrelated user changes. Do not commit unless the user explicitly asks.
7. When the user asks to publish work, commit and push the scoped changes. If a PR is created, verify checks; if checks fail, investigate and fix the root cause until checks are green, then merge the PR to `main` when it is safe and allowed.

## Current Source Of Truth

- `README.md` and `src/` reflect the current app behavior.
- `docs/superpowers/plans/2026-05-22-practice-lock-navigation-content-calibration.md` records the completed calibration pass: practice locking, neutral navigator styling, 21-question Senior PM-style mock, difficulty-balanced selection, repeat avoidance, validator updates, and content calibration notes.
- `docs/superpowers/plans/2026-05-23-keyboard-first-assessment-flow.md` records the completed keyboard-first pass: shortcut registry, shortcut preferences, first-time tip, help overlay, badges, focus behavior, and tests.
- `docs/review/2026-05-22-question-bank-calibration.md` defines the content calibration rubric and remaining distractor-audit direction.
- Older MVP docs under `docs/mvp/` are useful historical context, but some details are superseded. In particular, any 20-question full mock recommendation is superseded by the current 21-question Senior PM-style mock in code and README.

## Product Behavior To Preserve

- Modes: Full Mock and Topic Drill.
- Feedback modes: Exam and Practice.
- Full Mock: 21 questions, 30-minute timer, auto-submit at time zero, topic weighting `4/3/4/3/4/3` in `TOPIC_ORDER`.
- Topic order: Product Analytics, Data Literacy, Chart Interpretation, Inductive Reasoning, Data Interpretation, A/B Testing.
- Topic Drill: up to 10 questions from one topic, 90 seconds per question.
- Question bank: 121 original questions (at least 20 per topic), five choices per question, balanced correct-answer letters.
- Case Interview is a separate guided mode (`/case-interview` and `/case-interview/:caseId`) stored in `sessionStorage` (`pm-bench:case-interview:v1`), completely isolated from MCQ `SessionMode`, timed `localStorage` snapshots, scoring, and `/shared-review` packets. It currently includes 9 bilingual cases (`checkout-mix`, `payment-retry`, `duplicate-charge`, `discovery-signal-trap`, `roadmap-binding-constraint`, `ai-eval-launch-gate`, `ai-pricing-packaging`, `strategy-wedge-cannibalization`, `commercial-margin-recovery`).
- Practice mode shows feedback immediately and then locks the revealed answer and confidence. Do not let click handlers or keyboard shortcuts mutate locked practice answers.
- Exam mode hides feedback until submit and keeps answers editable before submission.
- The question navigator should show current/answered/unanswered state only. Do not color answered pills as correct or wrong.
- Results prioritize confident wrong answers, show wrong answers, summarize correct answers, show topic breakdown, and recommend the next drill from the weakest topic.
- Weakest topic logic in `src/scoring.ts`: most wrong answers, then lowest percent, then most questions as tie breakers.
- Attempt history stores only the last 5 attempts in localStorage and shows the latest 3 on Home.
- The Frameworks view is a static quick-reference checklist, not a course.

## Keyboard And Accessibility Behavior

- Printable shortcuts, when enabled: `1`-`5` select answers, `Shift+1`-`Shift+3` set confidence, `?` opens keyboard help.
- Non-printable navigation: `ArrowLeft` previous question, `ArrowRight` next question, `Shift+ArrowRight` next unanswered.
- Scoped focus movement: `ArrowUp`/`ArrowDown` move between answer buttons; `ArrowLeft`/`ArrowRight` move inside confidence controls.
- Shortcut mode can disable printable/global shortcuts while preserving arrow navigation and native Tab/Enter/Space behavior.
- Global shortcuts must ignore `input`, `textarea`, `select`, contenteditable elements, modal/dialog contexts, and events using Meta/Ctrl/Alt.
- Shortcut help opens from the visible Shortcuts button or `?`, closes with Escape, traps focus while open, and restores focus to the opener.

## Architecture Map

- `src/App.tsx`: owns internal views (`home`, `test`, `results`, `frameworks`, `sharedReview`, `caseLibrary`, `caseDetail`), session state, timer, submission, shortcut integration, theme, and core test/results UI components.
- `src/ShareReviewViews.tsx`: lazy-loaded share/review UI extracted from `src/App.tsx` (`TimingSummaryPanel`, `ShareReviewDialog`, `SharedReviewView`, and `ImportedPacketReview`).
- `api/telemetry.ts` and `src/telemetry.ts`: privacy-safe first-party funnel, discovery, share-link, and Sprint Pass Fake-Door / WTP telemetry endpoint (`@neondatabase/serverless` primary + Private `@vercel/blob` fallback + `@vercel/functions` `metric()`) with strict allowlists, email redaction, and daily hashed IP rate limiting.
- `src/telemetryReport.ts` and `scripts/telemetry-report.mjs`: Gate 1 telemetry scorecard aggregator and CLI (`npm run telemetry:report -- --json`).
- `api/share-packets.ts` and `src/sharePacketStore.ts`: Hosted Private Share Links (`POST`, `GET`, `DELETE` with high-entropy 24-char IDs, hashed creator revoke tokens, explicit consent validation, Safe Summary detail stripping, `7`/`14`-day expiry, dual Neon/Private Blob persistence, and `noindex` headers).
- `api/case-evaluate.ts` and `src/cases/aiEvaluator.ts`: rubric-grounded AI rubric suggestion endpoint (`ai` SDK + `Output.object` + `@vercel/functions` `metric()`), gated behind `PM_BENCH_AI_EVAL_ENABLED`, signed 14-day `sp1.*` Sprint Passes / optional `PM_BENCH_SPRINT_PASS_CODES` (`src/sprintPassServer.ts`, `scripts/issue-sprint-pass.mjs`), and a 40-eval per-pass quota guard, enforcing verbatim candidate quote checks and `hintAt === "investigate"` ceiling downgrades.
- `src/sprintPassClient.ts`: browser helper storing Sprint Pass codes in tab-scoped `sessionStorage` (`pm-bench:sprint-pass-code:v1`) across `DiscoveryPulsePanel` and `CaseReviewPanel`, plus `https://`-validated `VITE_SPRINT_PASS_CHECKOUT_URL` resolution.
- `src/DiscoveryPulsePanel.tsx`: accessible bilingual post-run discovery survey and `Interview Sprint Pass` Fake-Door preview mounted on `ResultsView` and `CaseReviewPanel`.
- `src/cases/`: Case Interview catalog (`checkout-mix`, `payment-retry`, `duplicate-charge`, `discovery-signal-trap`, `roadmap-binding-constraint`, `ai-eval-launch-gate`, `ai-pricing-packaging`, `strategy-wedge-cannibalization`, `commercial-margin-recovery`), pure math, deterministic state machine, schema-validated `sessionStorage` recovery, and scoped UI views (`cases.css`).
- `scripts/eval-case-grader.mjs` and `docs/evals/golden-case-responses.json`: deterministic offline (`$0`) and gated live 36-case (`4 x 9` bilingual) evaluation harness verifying rubric adherence, quote-fabrication rejection, hint-ceiling enforcement, and simulated `p95` per-run token cost.
- `docs/strategy/pm-bench-case-study.md`, `docs/strategy/unit-economics-and-sql-playbook.md`, and `docs/discovery/discovery-protocol.md`: Senior/AI PM portfolio case study, live Neon SQL gate queries, `Interview Sprint Pass` unit economics, and 15-minute candidate discovery interviews.
- `src/questions.ts`: topic labels/order, full mock distribution, difficulty distribution, and the 121-question bank.
- `src/scoring.ts`: shuffling, full mock selection, topic drill selection, scoring, weakest-topic detection, review building, and wrong-review priority.
- `src/storage.ts`: localStorage helpers for attempts, shortcut mode, and first-time keyboard tip dismissal.
- `src/shortcuts.ts`: shortcut definitions, key matching, and target guards.
- `src/frameworks.ts`: static framework markdown rendered by the Frameworks view.
- `src/styles.css`: all styling, themes, responsive behavior, shortcut/help UI, and navigator states.
- `scripts/validate-question-bank.mjs`: validates question bank shape, distribution, difficulty targets, correct-answer balance, and weak distractor warnings.
- `public/`: Slash Stamp SVG/favicon, `og-card.png` (`1200x630`), `apple-touch-icon.png`, `robots.txt`, `sitemap.xml`, and `llms.txt`.

## Development Commands

```bash
npm install
npm run dev
npm run test
npm run validate:questions
npm run validate:i18n
npm run build
```

Use `npm run dev` for local Vite development. The dev-only URL param `?timerSeconds=N` accepts `1` through `30` and is used for quick auto-submit testing.

Before claiming a meaningful implementation change is complete, run:

```bash
npm run test
npm run validate:questions
npm run validate:i18n
npm run eval:cases
npm run telemetry:report -- --json
npm run pass:issue -- --help
npm run build
```

For docs-only changes, automated tests are usually unnecessary unless the docs describe behavior you need to verify.

## Test And Validation Notes

- `src/App.test.tsx` covers practice locking, exam editability, neutral navigator styling, keyboard shortcuts, shortcut preferences, visible badges, help overlay behavior, and responsive shortcut dialog CSS.
- `src/scoring.test.ts` covers 21-question selection, topic distribution, difficulty mix, and recent-repeat avoidance.
- `npm run validate:questions` must pass with `0` weak-distractor warnings and `0` validation errors.
- The validator expects 120 total questions, 20 per topic, 21 full mock questions, and 24 correct answers for each letter A-E.

## Content Rules

- Each question needs a concrete PM scenario, exactly five choices A-E, one correct choice, a teaching explanation, concept tags, difficulty, and `estimatedSeconds` between 45 and 150.
- Wrong choices should represent realistic PM mistakes: ignoring guardrails, overtrusting aggregates, acting on weak samples, confusing correlation and causation, choosing vanity metrics, cherry-picking, or overreacting to outliers.
- Avoid throwaway distractors such as logo color, app color, number of engineers, hiding charts, or stopping measurement unless the question is specifically about that stakeholder behavior.
- When changing question counts, distribution, difficulty mix, or answer letters, update `src/questions.ts`, `scripts/validate-question-bank.mjs`, tests, and README together.

## Design And Copy Direction

- First screen should be usable immediately: mode, feedback mode, topic if needed, recommended next action, latest attempts, and framework access.
- Favor direct assessment-prep language: set baseline, drill weakest topic, review false confidence, refresh frameworks.
- Keep explanatory copy short and secondary to actions.
- Use existing CSS variables and patterns. Preserve light/dark theme, responsive layouts, accessible focus rings, and reduced-motion support.
- Avoid large decorative heroes, heavy dashboards, gamification, and broad educational content that slows the practice loop.
