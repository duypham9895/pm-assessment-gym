import { describe, expect, it } from "vitest";
import { CASE_BY_ID, CASE_SPECS } from "./catalog";
import { CASE_COPY } from "./messages";
import {
  recommendNextCase,
  revealCaseFact,
  revealCaseHint,
  selectCaseStance,
  startCaseRun,
  submitInitialDecision,
  submitRevisedDecision,
  submitTransferStep,
  updateCaseDraft,
  updateCriterionSelfRating,
} from "./reducer";
import type { CaseId } from "./types";

const CATALOG_VERSIONS = Object.fromEntries(
  CASE_SPECS.map((spec) => [spec.id, spec.version])
) as Record<CaseId, number>;

describe("case interview reducer & scoring contract (T03, T04, T06)", () => {
  it("resolves every stance to an authored challenge and routes retry/expand conditionally (T03)", () => {
    for (const spec of CASE_SPECS) {
      for (const stance of spec.stances) {
        let run = startCaseRun(spec, {
          runId: `run-${spec.id}-${stance.id}`,
          startedAt: "2026-12-16T10:00:00.000Z",
        });
        run = (
          selectCaseStance(run, spec, { runId: run.runId, stanceId: stance.id }) as {
            ok: true;
            run: typeof run;
          }
        ).run;
        run = (
          updateCaseDraft(run, spec, {
            runId: run.runId,
            stage: "investigate",
            draft: "Provisional decision with trigger.",
          }) as { ok: true; run: typeof run }
        ).run;
        const submitted = submitInitialDecision(run, spec, { runId: run.runId });
        expect(submitted.ok).toBe(true);
        if (submitted.ok) {
          expect(spec.challenges[submitted.run.challengeId!]).toBeTruthy();
        }
      }
    }

    // Retry expand without both counts gets safe non-spoiling challenge
    const retrySpec = CASE_BY_ID["payment-retry"];
    let safeRun = startCaseRun(retrySpec, {
      runId: "retry-safe",
      startedAt: "2026-12-16T10:00:00.000Z",
    });
    safeRun = (
      revealCaseFact(safeRun, retrySpec, { runId: "retry-safe", factId: "before" }) as {
        ok: true;
        run: typeof safeRun;
      }
    ).run;
    safeRun = (
      selectCaseStance(safeRun, retrySpec, { runId: "retry-safe", stanceId: "expand" }) as {
        ok: true;
        run: typeof safeRun;
      }
    ).run;
    safeRun = (
      updateCaseDraft(safeRun, retrySpec, {
        runId: "retry-safe",
        stage: "investigate",
        draft: "Expand rollout now.",
      }) as { ok: true; run: typeof safeRun }
    ).run;
    const safeSubmit = submitInitialDecision(safeRun, retrySpec, { runId: "retry-safe" });
    expect(safeSubmit.ok).toBe(true);
    if (!safeSubmit.ok) return;
    expect(safeSubmit.run.challengeId).toBe("expand_safe");
    expect(retrySpec.challenges[safeSubmit.run.challengeId!]).not.toContain("20");

    // Revealing `after` during revise must NOT rewrite earlier challengeId or hintAt
    const withHint = revealCaseHint(safeSubmit.run, retrySpec, { runId: "retry-safe" });
    expect(withHint.ok).toBe(true);
    if (!withHint.ok) return;
    expect(withHint.run.hintAt).toBe("revise");

    const afterReviseReveal = revealCaseFact(withHint.run, retrySpec, {
      runId: "retry-safe",
      factId: "after",
    });
    expect(afterReviseReveal.ok).toBe(true);
    if (afterReviseReveal.ok) {
      expect(afterReviseReveal.run.challengeId).toBe("expand_safe");
      expect(afterReviseReveal.run.hintAt).toBe("revise");
    }

    // Retry expand WITH both before and after revealed gets counts-known challenge
    let knownRun = startCaseRun(retrySpec, {
      runId: "retry-known",
      startedAt: "2026-12-16T10:00:00.000Z",
    });
    knownRun = (
      revealCaseFact(knownRun, retrySpec, { runId: "retry-known", factId: "before" }) as {
        ok: true;
        run: typeof knownRun;
      }
    ).run;
    knownRun = (
      revealCaseFact(knownRun, retrySpec, { runId: "retry-known", factId: "after" }) as {
        ok: true;
        run: typeof knownRun;
      }
    ).run;
    knownRun = (
      selectCaseStance(knownRun, retrySpec, { runId: "retry-known", stanceId: "expand" }) as {
        ok: true;
        run: typeof knownRun;
      }
    ).run;
    knownRun = (
      updateCaseDraft(knownRun, retrySpec, {
        runId: "retry-known",
        stage: "investigate",
        draft: "Expand because 20 recovered.",
      }) as { ok: true; run: typeof knownRun }
    ).run;
    const knownSubmit = submitInitialDecision(knownRun, retrySpec, { runId: "retry-known" });
    expect(knownSubmit.ok).toBe(true);
    if (knownSubmit.ok) {
      expect(knownSubmit.run.challengeId).toBe("expand_counts_known");
      expect(retrySpec.challenges[knownSubmit.run.challengeId!]).toContain("20 recovered orders");
    }
  });

  it("blocks invalid inputs, duplicates, and stale transitions (T04)", () => {
    const spec = CASE_BY_ID["checkout-mix"];
    let run = startCaseRun(spec, {
      runId: "run-guard",
      startedAt: "2026-12-16T10:00:00.000Z",
    });

    const missingStance = submitInitialDecision(run, spec, { runId: "run-guard" });
    expect(missingStance).toEqual({
      ok: false,
      code: "no_stance",
      message: CASE_COPY.noStance,
    });

    run = (
      selectCaseStance(run, spec, { runId: "run-guard", stanceId: "investigate" }) as {
        ok: true;
        run: typeof run;
      }
    ).run;
    run = (
      updateCaseDraft(run, spec, {
        runId: "run-guard",
        stage: "investigate",
        draft: "   \n\t  ",
      }) as { ok: true; run: typeof run }
    ).run;

    const whitespaceOnly = submitInitialDecision(run, spec, { runId: "run-guard" });
    expect(whitespaceOnly).toEqual({
      ok: false,
      code: "empty_answer",
      message: CASE_COPY.emptyAnswer,
    });

    run = (
      updateCaseDraft(run, spec, {
        runId: "run-guard",
        stage: "investigate",
        draft: "Keep incident open and check saved-card visibility.",
      }) as { ok: true; run: typeof run }
    ).run;
    const initialSub = submitInitialDecision(run, spec, { runId: "run-guard" });
    expect(initialSub.ok).toBe(true);
    if (!initialSub.ok) return;

    // Stale replay of initial submit fails cleanly
    const replay = submitInitialDecision(initialSub.run, spec, { runId: "run-guard" });
    expect(replay.ok).toBe(false);

    // Revision can retain same decision with stronger justification
    const revDraft = updateCaseDraft(initialSub.run, spec, {
      runId: "run-guard",
      stage: "revise",
      draft: "Keep incident open while pausing rollout; check version exposure first.",
    });
    expect(revDraft.ok).toBe(true);
    if (!revDraft.ok) return;

    const revSub = submitRevisedDecision(revDraft.run, spec, { runId: "run-guard" });
    expect(revSub.ok).toBe(true);
    if (!revSub.ok) return;

    const emptyTransfer = submitTransferStep(revSub.run, spec, {
      runId: "run-guard",
      action: "answer",
      completedAt: "2026-12-16T10:10:00.000Z",
    });
    expect(emptyTransfer).toEqual({
      ok: false,
      code: "empty_transfer",
      message: CASE_COPY.emptyTransfer,
    });

    const skipped = submitTransferStep(revSub.run, spec, {
      runId: "run-guard",
      action: "skip",
      completedAt: "2026-12-16T10:11:00.000Z",
    });
    expect(skipped.ok).toBe(true);
    if (skipped.ok) {
      expect(skipped.run.stage).toBe("review");
      expect(skipped.run.transfer).toEqual({ kind: "skipped" });
      expect(skipped.run.transferReview).toBe("skipped");
    }
  });

  it("enforces self-review evidence quotes, hint provenance, and next-drill priority (T06)", () => {
    const spec = CASE_BY_ID["checkout-mix"];
    let run = startCaseRun(spec, {
      runId: "run-rating",
      startedAt: "2026-12-16T10:00:00.000Z",
    });
    run = (revealCaseHint(run, spec, { runId: "run-rating" }) as { ok: true; run: typeof run }).run;
    run = (
      selectCaseStance(run, spec, { runId: "run-rating", stanceId: "investigate" }) as {
        ok: true;
        run: typeof run;
      }
    ).run;
    run = (
      updateCaseDraft(run, spec, {
        runId: "run-rating",
        stage: "investigate",
        draft: "Saved stayed 95% and new stayed 75%, mix shifted 20% to 60%.",
      }) as { ok: true; run: typeof run }
    ).run;
    run = (submitInitialDecision(run, spec, { runId: "run-rating" }) as { ok: true; run: typeof run }).run;
    run = (
      updateCaseDraft(run, spec, {
        runId: "run-rating",
        stage: "revise",
        draft: "Check eligible shopper exposure by release version.",
      }) as { ok: true; run: typeof run }
    ).run;
    run = (submitRevisedDecision(run, spec, { runId: "run-rating" }) as { ok: true; run: typeof run }).run;
    run = (
      submitTransferStep(run, spec, {
        runId: "run-rating",
        action: "skip",
        completedAt: "2026-12-16T10:08:00.000Z",
      }) as { ok: true; run: typeof run }
    ).run;

    // Measurement independent blocked because hint was revealed during investigate
    const blockedMeasurement = updateCriterionSelfRating(run, spec, {
      runId: "run-rating",
      skill: "measurement",
      level: "independent",
      source: "initial",
      quote: "Saved stayed 95%",
    });
    expect(blockedMeasurement.ok).toBe(false);
    if (!blockedMeasurement.ok) {
      expect(blockedMeasurement.code).toBe("measurement_hint_blocked");
    }

    // Inference can still be independent using initial evidence
    const badQuote = updateCriterionSelfRating(run, spec, {
      runId: "run-rating",
      skill: "inference",
      level: "independent",
      source: "initial",
      quote: "Not actually in my initial text",
    });
    expect(badQuote.ok).toBe(false);

    // Independent cannot use revision evidence
    const wrongSource = updateCriterionSelfRating(run, spec, {
      runId: "run-rating",
      skill: "decision",
      level: "independent",
      source: "revision",
      quote: "Check eligible shopper exposure",
    });
    expect(wrongSource.ok).toBe(false);

    const validDecision = updateCriterionSelfRating(run, spec, {
      runId: "run-rating",
      skill: "decision",
      level: "after_prompt",
      source: "revision",
      quote: "Check eligible shopper exposure",
    });
    expect(validDecision.ok).toBe(true);
    if (!validDecision.ok) return;
    expect(validDecision.run.ratings.decision?.origin).toBe("self");

    // Next drill priority: not_yet -> after_prompt -> untried -> cyclic
    const recNotYet = recommendNextCase({
      currentCaseId: "checkout-mix",
      ratings: {
        measurement: { level: "after_prompt", origin: "self", evidence: { source: "initial", quote: "95%" } },
        decision: { level: "not_yet", origin: "self", missing: "Missing stop trigger" },
      },
      completedRuns: {},
      catalogVersions: CATALOG_VERSIONS,
    });
    expect(recNotYet).toEqual({
      caseId: "duplicate-charge",
      reason: "not_yet",
      skill: "decision",
    });

    const recCyclic = recommendNextCase({
      currentCaseId: "commercial-margin-recovery",
      ratings: {},
      completedRuns: {
        "checkout-mix": [run],
        "payment-retry": [{ ...run, caseId: "payment-retry" }],
        "duplicate-charge": [{ ...run, caseId: "duplicate-charge" }],
        "discovery-signal-trap": [{ ...run, caseId: "discovery-signal-trap" }],
        "roadmap-binding-constraint": [{ ...run, caseId: "roadmap-binding-constraint" }],
        "ai-eval-launch-gate": [{ ...run, caseId: "ai-eval-launch-gate" }],
        "ai-pricing-packaging": [{ ...run, caseId: "ai-pricing-packaging" }],
        "strategy-wedge-cannibalization": [{ ...run, caseId: "strategy-wedge-cannibalization" }],
        "commercial-margin-recovery": [{ ...run, caseId: "commercial-margin-recovery" }],
      },
      catalogVersions: CATALOG_VERSIONS,
    });
    expect(recCyclic).toEqual({ caseId: "checkout-mix", reason: "cyclic" });
  });
});
