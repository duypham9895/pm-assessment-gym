# Customer Discovery Protocol & Append-Only Decision Log

Use this lightweight protocol during `M1 Now` (`>= 8` interviews) and `M2 Next` Concierge pilots to prevent building on survey bias or stakeholder opinions.

## 1. 15-Minute Candidate Teardown & Discovery Script

Target participants who recently completed a `21`-question mock or Case Interview (`ResultsView` / `CaseReviewPanel` respondents or PM prep peers).

1. **Context & Failure Moment (3 min)**
   - "Walk me through the last PM analytical assessment or case interview you took. Which exact moment made you lose confidence or run out of time?"
2. **Current Workaround & Pain Mechanism (5 min)**
   - "What did you do right after finishing (ChatGPT, peer review, framework notes, nothing)? Where did that workaround fail you?"
   - Probe specifically: did they trust ChatGPT's grading, or did it flatter them without citing rubric gaps?
3. **Live Product Task Check (4 min)**
   - Have them read one Senior PM Case (`discovery-signal-trap` or `ai-eval-launch-gate`) and observe where they hesitate without prompting.
4. **Commercial Anchor & Commitment Test (3 min)**
   - "If a 14-day `Interview Sprint Pass` gave rubric-grounded evidence checks plus private mentor share links before your loop, what price feels cheap, fair, and too expensive?"
   - **Real commitment check:** Ask if they want a Concierge test code for next week's interview (note real follow-through vs polite praise).

---

## 2. Synthesis Rules

- Segment notes by **failure mechanism** (e.g., *time pacing freeze*, *denominator confusion*, *needs rubric accountability before final round*), never job title alone.
- Separate **direct quotes & observed clicks** from inferences.
- Never promote a single interviewee's feature wish into `Now` scope without corroborating telemetry or a second behavioral signal.

---

## 3. Append-Only Product Decision Log

Record material scope, pricing, or gate calls below. Never edit prior rows; append a new dated row if a decision changes.

| Date | Decision | Owner | Evidence & Reason | Trigger to Revisit |
| --- | --- | --- | --- | --- |
| `2026-12-17` | Adopt Dual-Engine Phase 1–3 strategy (`Live Product Ops` + `9-case Senior/AI PM simulation`), keeping `121` MCQs and core cases free and login-free. | Duy | Repo audit showed `0` telemetry/discovery/AI evals while `Rating.origin = "model_suggestion"` already existed in `src/cases/types.ts`. | `M1 Gate 1`: `< 8%` Sprint Pass preview CTR or `< 10%` case entry after `>= 50` completed loops. |
| `2026-12-17` | Default `/api/case-evaluate` behind `PM_BENCH_AI_EVAL_ENABLED=true` (`503 ai_disabled` when unset) and enforce verbatim substring quote verification. | Duy | Prevents unapproved LLM spend (`$0` guardrail) and blocks `100%` of fabricated quotes before reaching `CaseRun.ratings`. | Live `Gate 1` pass + Vercel AI Gateway monthly spend cap configured. |
