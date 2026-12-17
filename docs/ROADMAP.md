# PM Bench Product Roadmap (Technical PM -> AI PM -> Senior PM)

**Live Tracker:** [GitHub Projects v2 Roadmap](https://github.com/users/duypham9895/projects/3) backed by Milestones `M1`–`M3` and dated Issues `#13`–`#21` on `duypham9895/pm-assessment-gym`.

## Strategic Charter

PM Bench evolves on two synchronized tracks:

1. **Live Product & P&L Ownership:** Operate `https://pmbench.duypham.me` as an instrumented, evidence-gated AI product practicing Product Analytics, Customer Discovery, AI Evals, Pricing, and Commercial Ownership while keeping core timed mocks (`121` MCQs, `21`-question `4/3/4/3/4/3` mock) and guided cases 100% free without mandatory accounts.
2. **Senior & AI PM Case Simulation:** Expand `/case-interview` into realistic multi-constraint PM decision scenarios across Discovery, Strategy, AI Evals/COGS, Pricing, and Roadmap Prioritization.

```mermaid
flowchart LR
  M1["M1 Now (2026-12-17 to 2027-01-07): Telemetry + Discovery + Senior Cases v1"] --> G1{"Gate 1: >= 50 completed runs and >= 8% Sprint Pass preview CTR?"}
  G1 -- "Pass" --> M2["M2 Next (2027-01-08 to 2027-02-04): AI Case Evaluator + Eval Harness + Concierge Pass"]
  G1 -- "Miss" --> Fix1["Fix top-of-funnel or case positioning before AI backend"]
  M2 --> G2{"Gate 2: >= 85% rubric match, 0% fabricated quotes, COGS <= $0.02/run, first paid test?"}
  G2 -- "Pass" --> M3["M3 Later (2027-02-05 to 2027-03-11): Hosted Share Links + Self-Serve Checkout + Strategy Pack"]
```

## Phased Horizon Plan (`Now / Next / Later / Not-Now`)

| Horizon | Window | Issues | Scope | Competencies Practiced | Gate / Decision Trigger |
| --- | --- | --- | --- | --- | --- |
| **Now** | `2026-12-17` -> `2027-01-07` | `#13`, `#14`, `#15` | Vercel Web Analytics + privacy-safe `/api/telemetry` (Neon Postgres), post-run Discovery & `Interview Sprint Pass` Fake-Door (`DiscoveryPulsePanel`), and 2 bilingual Senior cases (`discovery-signal-trap`, `roadmap-binding-constraint`). | Product Analytics, Customer Discovery, Roadmap Prioritization | `>= 50` completed loops recorded, `>= 8` candidate discovery interviews, `>= 8%` Sprint Pass preview click rate (`Gate 1`). |
| **Next** | `2027-01-08` -> `2027-02-04` | `#16`, `#17`, `#18` | Rubric-grounded AI Case Evaluator (`Rating.origin = "model_suggestion"`), 30–50 golden test case offline Eval Harness, Concierge `Interview Sprint Pass`, plus `ai-eval-launch-gate` and `ai-pricing-packaging` cases. | AI PM Craft (Evals & Guardrails), Pricing & Monetization, Commercial Ownership | `>= 85%` agreement with human rubric, `0%` fabricated quotes, inference `COGS <= $0.02/run`, first paid Concierge transaction (`Gate 2`). |
| **Later** | `2027-02-05` -> `2027-03-11` | `#19`, `#20`, `#21` | Hosted Private Share Links (`docs/superpowers/specs/2026-05-25-hosted-private-share-links-prd.md`), `strategy-wedge-cannibalization` and `commercial-margin-recovery` cases, and self-serve Stripe/Polar checkout if Concierge WTP holds. | Product Strategy, Commercial Ownership (End-to-End P&L) | `Gross Margin >= 80%` and net-positive 30-day unit economics. |
| **Not-Now** | Deferred | — | Mandatory user accounts, cloud history sync, ungrounded free-form AI tutor chat, single-number readiness score, or altering the 21-question `4/3/4/3/4/3` Full Mock structure. | Focus & scope discipline | Reopen only if paid demand proves local storage causes real churn. |

> **Delivery status (Phase 2 software prep):** Cases `ai-eval-launch-gate`, `ai-pricing-packaging`, `strategy-wedge-cannibalization`, and `commercial-margin-recovery` (`#20`, `#18`), plus the feature-flagged `/api/case-evaluate` evaluator (`#16`, `PM_BENCH_AI_EVAL_ENABLED` off by default) and offline 24-case golden harness (`#17`), are built behind runtime flags ahead of live `Gate 1` data collection.
>
> **Delivery status (Phase 3 storage & `#19` prep):** Private Vercel Blob storage (`pm-bench-private-store`) backs `/api/telemetry` and Hosted Private Share Links (`/api/share-packets` + `/shared-review/:shareId`, with dual Neon Postgres support, explicit detail consent, creator revoke tokens, `7`/`14`-day expiration, and `noindex` headers), alongside a `$2/month` Vercel AI Gateway project spend cap (`PM_BENCH_AI_EVAL_ENABLED` still off by default).
>
> **Delivery status (Phase 4–5 toolkit, distribution & eval calibration):** Added `npm run telemetry:report` Gate 1 scorecard CLI, WTP price-anchor pulse (`sprint_pass_wtp`), signed 14-day `sp1.*` passes (`npm run pass:issue`) with a 40-eval quota guard, feature-flagged `VITE_SPRINT_PASS_CHECKOUT_URL` hook (`#18` / `#21` prep), `src/ShareReviewViews.tsx` code splitting (`0` warnings), `0` weak-distractor calibration, `36`-case (`4 x 9` bilingual) golden eval suite, OG/SEO assets (`og-card.png`, `robots.txt`, `sitemap.xml`, `llms.txt`), on-demand enrichment trigger, and Senior/AI PM portfolio write-up (`docs/strategy/pm-bench-case-study.md`).
