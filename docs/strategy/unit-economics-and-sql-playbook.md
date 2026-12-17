# Unit Economics & Neon SQL Operating Playbook

This playbook turns live `pm_bench_events` telemetry and Vercel AI Gateway pricing into repeatable Commercial Ownership and AI PM decision gates.

## 1. Ready-to-Run Neon SQL Queries (`pm_bench_events`)

### A. Funnel Conversion (`M1 Gate 1`: `>= 50` Completed Loops & `>= 8%` Sprint Pass CTR)

```sql
WITH window_events AS (
  SELECT
    event_name,
    locale,
    anon_session_id,
    created_at,
    properties
  FROM pm_bench_events
  WHERE created_at >= NOW() - INTERVAL '14 days'
)
SELECT
  locale,
  COUNT(DISTINCT CASE WHEN event_name = 'session_start' THEN anon_session_id END) AS mcq_starts,
  COUNT(DISTINCT CASE WHEN event_name = 'session_complete' THEN anon_session_id END) AS mcq_completes,
  COUNT(DISTINCT CASE WHEN event_name = 'case_start' THEN anon_session_id END) AS case_starts,
  COUNT(DISTINCT CASE WHEN event_name = 'case_complete' THEN anon_session_id END) AS case_completes,
  COUNT(DISTINCT CASE WHEN event_name = 'discovery_response' THEN anon_session_id END) AS discovery_replies,
  COUNT(DISTINCT CASE WHEN event_name = 'sprint_pass_interest' THEN anon_session_id END) AS sprint_pass_clicks
FROM window_events
GROUP BY locale
ORDER BY locale;
```

### B. Discovery Pain-Point Ranking by Target Role

```sql
SELECT
  properties->>'targetRole' AS target_role,
  properties->>'painPoint' AS hardest_gap,
  COUNT(*) AS responses,
  COUNT(NULLIF(properties->>'note', '')) AS notes_with_text
FROM pm_bench_events
WHERE event_name = 'discovery_response'
  AND created_at >= NOW() - INTERVAL '30 days'
GROUP BY 1, 2
ORDER BY responses DESC;
```

### C. Case Drop-Off Stage & Per-Case Completion

```sql
SELECT
  properties->>'caseId' AS case_id,
  COUNT(*) FILTER (WHERE event_name = 'case_start') AS starts,
  COUNT(*) FILTER (WHERE event_name = 'case_stage_submit' AND properties->>'stage' = 'investigate') AS stage_1_submits,
  COUNT(*) FILTER (WHERE event_name = 'case_stage_submit' AND properties->>'stage' = 'revise') AS stage_2_submits,
  COUNT(*) FILTER (WHERE event_name = 'case_complete') AS completes
FROM pm_bench_events
WHERE event_name IN ('case_start', 'case_stage_submit', 'case_complete')
GROUP BY 1
ORDER BY starts DESC;
```

---

## 2. Interview Sprint Pass (`$19 / 14 days`) Unit Economics Model

- **Default model:** `google/gemini-3-flash` (`$0.50 / 1M` input tokens, `$3.00 / 1M` output tokens via Vercel AI Gateway).
- **Typical evaluation run:** ~`1,700` input tokens + `330` output tokens = `` `$0.00184` `` (`0.18` cents) per run; `p95` stays below `` `$0.0022/run` `` (well below the `` `$0.02/run` `` ceiling).
- **Fee assumption:** Payment processor fees modeled at `5% + $0.50` = `` `$1.45` `` on a `` `$19.00` `` pass (net receipts before AI COGS: `` `$17.55` ``).

| Pass Usage Cohort | AI Runs / 14-Day Pass | Inference COGS (`google/gemini-3-flash`) | Payment Fee | Net Contribution | Gross Margin % |
| --- | --- | --- | --- | --- | --- |
| **p50 (Normal candidate)** | `8` runs | `` `$0.015` `` | `` `$1.45` `` | `` `$17.53` `` | `92.3%` |
| **p90 (Active prepper)** | `24` runs | `` `$0.044` `` | `` `$1.45` `` | `` `$17.51` `` | `92.1%` |
| **p99 (Heavy / capped at 40 runs)** | `40` runs | `` `$0.088` `` | `` `$1.45` `` | `` `$17.46` `` | `91.9%` |

---

## 3. Concierge Pilot Activation Checklist (Zero Payment Code Needed Yet)

1. Connect Neon Postgres Free (`free_v3`) to Vercel project `pm-assessment`.
2. Verify `Gate 1` using SQL query (A) above (`>= 50` completed loops and `>= 8%` Sprint Pass preview click rate).
3. In Vercel Project Settings -> Environment Variables (never commit to git), set:
   - `PM_BENCH_AI_EVAL_ENABLED=true`
   - `PM_BENCH_EVAL_MODEL=google/gemini-3-flash`
   - `PM_BENCH_SPRINT_PASS_CODES=<comma-separated concierge codes>`
   - Ensure Vercel AI Gateway OIDC or team gateway auth is active and set a hard monthly team budget cap (`$5–$10/month`) via Vercel AI Gateway Budgets before opening codes to early users.
4. Run `PM_BENCH_AI_EVAL_LIVE=1 npm run eval:cases -- --live` locally against golden cases before sending the first Concierge code.
