# PM Bench — Senior & AI PM Case Study

**Live product:** `https://pmbench.duypham.me`  
**Role:** Solo Technical PM -> AI PM -> Senior PM builder (strategy, discovery, analytics instrumentation, AI evals, pricing, and full-stack delivery)

---

## 1. Problem & Strategic Wedge

Most PM interview prep tools fail the way candidates actually prepare: they charge `$20–$40/month` subscriptions up front, force login walls before showing value, and mix generic product-sense prompts with bloated video courses. Yet two concrete pain points sit at the start of technical and senior PM loops:

1. **Analytical screening speed & false confidence:** Candidates know statistical formulas in theory, but miss denominator traps, guardrail tradeoffs, and time pacing under a 30-minute clock.
2. **Incomplete-evidence judgment:** Real PM reviews reject candidates who ask for every number blindly, take biased survey subsets at face value, or miss capacity and margin constraints.

PM Bench entered with a narrow, calm wedge: keep the core diagnostic loop (`121` bilingual MCQs, a weighted `21`-question `4/3/4/3/4/3` Full Mock, and `9` gated Case Interviews in EN/VI) completely free and login-free, so acquisition and referral friction stay near zero while product instrumentation measures where paid demand actually emerges.

---

## 2. Product Strategy & Evidence-Gated Roadmap

Instead of shipping paid AI grading and recurring billing from assumptions, execution was sequenced into four evidence-gated horizons (`docs/ROADMAP.md`, synced with GitHub Projects v2 Roadmap & Milestones `M1`–`M3`):

- **Phase 1 (`Now` — Instrumentation & Discovery):** Launched privacy-safe first-party telemetry (`api/telemetry.ts`), Vercel Web Analytics, post-run `DiscoveryPulsePanel`, and Senior PM discovery/roadmap cases (`discovery-signal-trap`, `roadmap-binding-constraint`).
- **Phase 2 (`Next` — AI Eval Infrastructure at `$0.00` Spend):** Built `/api/case-evaluate` behind `PM_BENCH_AI_EVAL_ENABLED` (default off) and an offline deterministic golden eval harness (`scripts/eval-case-grader.mjs`) alongside AI/Pricing/Strategy/Commercial cases (`9/9` cases).
- **Phase 3 (`Later` Prep — Retention & Infrastructure):** Added dual Neon Postgres / Private Vercel Blob persistence (`pm-bench-private-store`), Hosted Private Share Links (`api/share-packets.ts`, `/shared-review/:shareId` with `noindex`), and a `$2/month` Vercel AI Gateway project spend cap.
- **Phase 4–5 (Operating Console, Pricing Probe, Distribution & Calibration):** Shipped `npm run telemetry:report`, interactive willingness-to-pay (`sprint_pass_wtp`) logging, stateless 14-day HMAC-signed `sp1.*` passes (`npm run pass:issue`) capped at 40 runs, `0`-warning question bank calibration, `< 300 kB` chunk splitting (`src/ShareReviewViews.tsx`), and Open Graph / crawl discovery assets (`public/og-card.png`, `robots.txt`, `sitemap.xml`, `llms.txt`).

**Decision gates:**
- **Gate 1 (`Now -> Next`):** Require `>= 50` completed loops, `>= 8` structured candidate interviews (`docs/discovery/discovery-protocol.md`), and `>= 8%` Sprint Pass preview click rate before turning on live paid LLM inference.
- **Gate 2 (`Next -> Later`):** Require `>= 85%` agreement with human rubric ratings, `0%` fabricated quotes, `p95` inference COGS `<= $0.02/run`, and validated Concierge paid usage before building self-serve checkout.

---

## 3. Product Analytics Without User Accounts

Running a login-free product prevents traditional `user_id` funnels. To maintain funnel integrity without collecting PII or persistent cross-site cookies:

- Browser clients generate an ephemeral `anonSessionId` scoped only to `sessionStorage` (`pm-bench:anon-session:v1`).
- `api/telemetry.ts` enforces strict event, surface, locale, and property allowlists, rejects foreign `Origin` headers (`403`) and payloads over `4096` bytes (`413`), scrubs email patterns in optional free-text notes, and hashes client IPs daily in-memory with a UTC day salt (`rate limit <= 60 / 10min`).
- `src/telemetryReport.ts` deduplicates `session_start`, `session_complete`, `case_start`, `case_complete`, `sprint_pass_interest`, and `sprint_pass_wtp` by `anonSessionId`, preventing repeat clicks or reloads from inflating conversion metrics.

---

## 4. AI PM Craft: Guardrailed Rubric Suggestions & Offline Evals

When grading open-ended PM case drafts, three failure modes break user trust quickly: prompt injection via `<candidate_revision>` tags, hallucinated quotes attributing reasoning a candidate never wrote, and inflating a score to `independent` after a candidate already used an investigation hint.

1. **Human-owned UX (`Rating.origin = "model_suggestion"`):** AI output is never authoritative; suggestions render as reversible candidates beside the candidate's self-ratings and can be edited or discarded.
2. **Deterministic server/verifier guardrails (`src/cases/aiEvaluator.ts`):**
   - `sanitizeCandidateDraft()` neutralizes control characters and delimiter tags before wrapping drafts in `<candidate_initial>` and `<candidate_revision>`.
   - `verifyAndNormalizeModelSuggestions()` requires every non-`not_yet` rating to supply a verbatim substring (`includes()` check) from the candidate's text; fabricated quotes are rejected and counted (`fabricatedQuotesRejected`).
   - Any initial quote on `measurement` when `hintAt === "investigate"` is deterministically downgraded to `after_prompt` (`hintDowngrades`).
   - Revision-only evidence submitted as `independent` is downgraded to `after_prompt` with `source: "revision"`.
3. **Zero-cost offline eval suite (`docs/evals/golden-case-responses.json`):** `36` bilingual golden test cases (`4` variants per case across all `9` cases, verified in CI by `npm run eval:cases`) enforce `0` surviving hallucinated quotes, `7` deterministic hint/guardrail checks, and simulated `google/gemini-3-flash` unit cost (`p50: $0.001785`, `p95: $0.002055`, `max: $0.002165`, strictly below the `$0.02/run` budget gate).

---

## 5. Commercial Ownership, Pricing & Unit Economics

Interview preparation is episodic (typically 1–2 weeks ahead of a loop), which creates immediate churn on recurring subscriptions. Instead of a monthly SaaS plan, `DiscoveryPulsePanel` probes a time-boxed **Interview Sprint Pass (`$19 / 14 days`)** across four clean price anchors (`$9`, `$19`, `$29`, `Free only`).

| Cost / Margin Line | Value at `$19` Pass (`<= 40` AI Evals) | Control Mechanism |
| --- | --- | --- |
| Gross pass price | `$19.00` | Episodic 14-day window via `sp1.*` signed passes |
| Inference COGS (`40` runs @ `~$0.002` `p95`) | `~$0.08` (`< $0.80` even at `$0.02` stress cap) | 40-eval per-pass hard quota (`429 pass_quota_exhausted`) + IP throttle (`<= 15/10min`) |
| Payment processing est. (`~2.9% + $0.30`) | `~$0.85` | Deferred behind `VITE_SPRINT_PASS_CHECKOUT_URL` until Concierge WTP clears Gate 1 |
| Storage & hosting (`Vercel` Hobby + Private Blob) | `$0.00` active baseline | Private Blob cleanup/expiry (`7`/`14` days) + `$2/month` AI Gateway spend cap |
| **Target net contribution margin** | **`~91.9%–95.1%`** | Preserved without building billing tables or user auth prematurely |

---

## 6. Explicit Anti-Scope Decisions (`Not-Now`)

- **No mandatory accounts:** Avoided auth complexity and landing-page drop-off before first practice completion.
- **No free-form AI chat tutor:** Kept feedback anchored strictly to structured rubric skills (`Measurement`, `Inference`, `Decision`) so inference cost and hallucination surface stay bounded.
- **No composite "readiness score":** Returned honest topic breakdowns, confident-wrong priority triage, and weakest-topic drills rather than an uncalibrated single number.
- **Paused automated daily crawling:** Closed recurring PR-bot noise and moved question discovery to on-demand manual triggers so every published bank update passes `validate:questions` (`0` weak distractors) and `validate:i18n` (`121/121` MCQs, `9/9` cases).
