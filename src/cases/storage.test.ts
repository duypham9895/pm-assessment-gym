import { afterEach, describe, expect, it, vi } from "vitest";
import { CASE_BY_ID } from "./catalog";
import { CASE_COPY } from "./messages";
import {
  selectCaseStance,
  startCaseRun,
  submitInitialDecision,
  submitRevisedDecision,
  submitTransferStep,
  updateCaseDraft,
} from "./reducer";
import {
  CASE_STORAGE_KEY,
  clearAllCaseStorage,
  discardIncompatibleCaseRecord,
  emptyEnvelope,
  loadCaseStorageState,
  resetInMemoryCaseStorageForTests,
  saveCaseStorageEnvelope,
  upsertCompletedCaseRun,
} from "./storage";

function makeCompletedRun(caseId: "checkout-mix" | "payment-retry" | "duplicate-charge", runId: string) {
  const spec = CASE_BY_ID[caseId];
  let run = startCaseRun(spec, { runId, startedAt: "2026-12-16T09:00:00.000Z" });
  run = (
    selectCaseStance(run, spec, { runId, stanceId: spec.stances[0].id }) as {
      ok: true;
      run: typeof run;
    }
  ).run;
  run = (
    updateCaseDraft(run, spec, {
      runId,
      stage: "investigate",
      draft: "Initial answer",
    }) as { ok: true; run: typeof run }
  ).run;
  run = (submitInitialDecision(run, spec, { runId }) as { ok: true; run: typeof run }).run;
  run = (
    updateCaseDraft(run, spec, {
      runId,
      stage: "revise",
      draft: "Revised answer",
    }) as { ok: true; run: typeof run }
  ).run;
  run = (submitRevisedDecision(run, spec, { runId }) as { ok: true; run: typeof run }).run;
  run = (
    submitTransferStep(run, spec, {
      runId,
      action: "skip",
      completedAt: "2026-12-16T09:10:00.000Z",
    }) as { ok: true; run: typeof run }
  ).run;
  return run;
}

afterEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  resetInMemoryCaseStorageForTests();
  vi.restoreAllMocks();
});

describe("case interview storage & recovery (T07)", () => {
  it("deduplicates completions, limits retention to 2 per case, and prevents sealed run from staying active", () => {
    const r1 = makeCompletedRun("checkout-mix", "run-1");
    const r2 = makeCompletedRun("checkout-mix", "run-2");
    const r3 = makeCompletedRun("checkout-mix", "run-3");

    let env = emptyEnvelope();
    env = upsertCompletedCaseRun(env, r1);
    env = upsertCompletedCaseRun(env, r2);
    env = upsertCompletedCaseRun(env, r3);
    env = upsertCompletedCaseRun(env, r3);
    env.activeRun = { ...r3, stage: "investigate" };

    const saved = saveCaseStorageEnvelope(env);
    expect(saved.envelope.activeRun).toBeNull();
    expect(saved.envelope.completedRuns["checkout-mix"]?.map((r) => r.runId)).toEqual([
      "run-3",
      "run-2",
    ]);
  });

  it("isolates malformed items without wiping valid sibling attempts", () => {
    const valid = makeCompletedRun("payment-retry", "valid-retry");
    window.sessionStorage.setItem(
      CASE_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        activeRun: { bad: true },
        completedRuns: {
          "payment-retry": [valid, { schemaVersion: 1, caseId: "payment-retry", broken: true }],
        },
      })
    );

    const state = loadCaseStorageState();
    expect(state.hadMalformedRecord).toBe(true);
    expect(state.envelope.activeRun).toBeNull();
    expect(state.envelope.completedRuns["payment-retry"]).toHaveLength(1);
    expect(state.envelope.completedRuns["payment-retry"]?.[0].runId).toBe("valid-retry");
  });

  it("flags incompatible caseVersion records and allows selective discard", () => {
    const valid = makeCompletedRun("payment-retry", "valid-retry");
    const oldCheckout = {
      ...makeCompletedRun("checkout-mix", "old-checkout"),
      caseVersion: 99,
    };
    window.sessionStorage.setItem(
      CASE_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        activeRun: null,
        completedRuns: {
          "checkout-mix": [oldCheckout],
          "payment-retry": [valid],
        },
      })
    );

    const loaded = loadCaseStorageState();
    expect(loaded.incompatibleCaseIds).toEqual(["checkout-mix"]);
    expect(loaded.envelope.completedRuns["payment-retry"]).toHaveLength(1);

    const afterDiscard = discardIncompatibleCaseRecord("checkout-mix");
    expect(afterDiscard.incompatibleCaseIds).toEqual([]);
    expect(afterDiscard.envelope.completedRuns["payment-retry"]).toHaveLength(1);
  });

  it("falls back to memory mode on storage quota errors without leaving stale state", () => {
    const olderRun = makeCompletedRun("checkout-mix", "older-run");
    saveCaseStorageEnvelope(upsertCompletedCaseRun(emptyEnvelope(), olderRun));

    const removeSpy = vi.spyOn(Storage.prototype, "removeItem");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });

    const activeSpec = CASE_BY_ID["duplicate-charge"];
    const nextRun = startCaseRun(activeSpec, {
      runId: "mem-run",
      startedAt: "2026-12-16T10:00:00.000Z",
    });

    const saved = saveCaseStorageEnvelope({
      schemaVersion: 1,
      activeRun: nextRun,
      completedRuns: {},
    });

    expect(saved.storageMode).toBe("memory");
    expect(saved.persistenceError).toBe(CASE_COPY.storageUnavailable);
    expect(removeSpy).toHaveBeenCalledWith(CASE_STORAGE_KEY);
    expect(window.sessionStorage.getItem(CASE_STORAGE_KEY)).toBeNull();
  });

  it("preserves unrelated sessionStorage/localStorage keys and reports failed clear honestly", () => {
    window.sessionStorage.setItem("unrelated-session-key", "keep-me");
    window.localStorage.setItem("pm-assessment-active-session-v1", "keep-timed");
    saveCaseStorageEnvelope(
      upsertCompletedCaseRun(emptyEnvelope(), makeCompletedRun("checkout-mix", "r1"))
    );

    const cleared = clearAllCaseStorage();
    expect(cleared.ok).toBe(true);
    expect(window.sessionStorage.getItem(CASE_STORAGE_KEY)).toBeNull();
    expect(window.sessionStorage.getItem("unrelated-session-key")).toBe("keep-me");
    expect(window.localStorage.getItem("pm-assessment-active-session-v1")).toBe("keep-timed");

    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("Blocked");
    });
    const failedClear = clearAllCaseStorage();
    expect(failedClear.ok).toBe(false);
    expect(failedClear.errorMessage).toBe(CASE_COPY.clearStorageFailed);
  });
});
