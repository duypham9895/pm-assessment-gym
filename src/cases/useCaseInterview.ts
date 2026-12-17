import { useCallback, useRef, useState } from "react";
import type { Locale } from "../i18n/types";
import { trackTelemetry } from "../telemetry";
import { getCaseSpec } from "./catalog";
import { CASE_COPY } from "./messages";
import {
  revealCaseFact,
  revealCaseHint,
  selectCaseStance,
  startCaseRun,
  submitInitialDecision,
  submitRevisedDecision,
  submitTransferStep,
  updateCaseDraft,
  updateCriterionSelfRating,
  updateTransferSelfReview,
  type ReducerErrorCode,
} from "./reducer";
import {
  clearAllCaseStorage,
  discardIncompatibleCaseRecord,
  loadCaseStorageState,
  saveCaseStorageEnvelope,
  upsertCompletedCaseRun,
  type CaseStorageState,
} from "./storage";
import type {
  CaseId,
  CaseRun,
  Level,
  Skill,
  Source,
  TransferReview,
} from "./types";

function createCaseRunId() {
  return `case-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getActiveLocale(): Locale {
  if (typeof document !== "undefined" && document.documentElement.lang === "vi") {
    return "vi";
  }
  return "en";
}

export function useCaseInterview() {
  const [storageState, setStorageState] = useState<CaseStorageState>(() =>
    loadCaseStorageState()
  );
  const [viewingReviewRunId, setViewingReviewRunId] = useState<string | null>(
    null
  );
  const storageRef = useRef<CaseStorageState>(storageState);
  storageRef.current = storageState;
  const transitionInFlightRef = useRef(false);

  const commitEnvelope = useCallback(
    (
      nextEnvelope: CaseStorageState["envelope"],
      incompatibleCaseIds = storageRef.current.incompatibleCaseIds
    ) => {
      const saved = saveCaseStorageEnvelope(nextEnvelope, incompatibleCaseIds);
      storageRef.current = saved;
      setStorageState(saved);
      return saved;
    },
    []
  );

  const syncFromStorage = useCallback(() => {
    const loaded = loadCaseStorageState();
    storageRef.current = loaded;
    setStorageState(loaded);
  }, []);

  const startCase = useCallback(
    (caseId: CaseId, replaceActive = false) => {
      const spec = getCaseSpec(caseId);
      if (!spec) return;
      const current = storageRef.current;
      if (current.incompatibleCaseIds.includes(caseId)) return;
      if (current.envelope.activeRun && !replaceActive) return;

      const run = startCaseRun(spec, {
        runId: createCaseRunId(),
        startedAt: new Date().toISOString(),
      });
      setViewingReviewRunId(null);
      commitEnvelope({
        ...current.envelope,
        activeRun: run,
      });
      trackTelemetry({
        eventName: "case_start",
        surface: "case",
        locale: getActiveLocale(),
        properties: { caseId },
      });
    },
    [commitEnvelope]
  );

  const discardActiveCase = useCallback(() => {
    const current = storageRef.current;
    if (!current.envelope.activeRun) return;
    commitEnvelope({
      ...current.envelope,
      activeRun: null,
    });
  }, [commitEnvelope]);

  const discardIncompatible = useCallback((caseId: CaseId) => {
    const updated = discardIncompatibleCaseRecord(caseId);
    storageRef.current = updated;
    setStorageState(updated);
  }, []);

  const clearAllCases = useCallback(() => {
    const res = clearAllCaseStorage();
    storageRef.current = res.state;
    setStorageState(res.state);
    setViewingReviewRunId(null);
  }, []);

  const selectStance = useCallback(
    (stanceId: string) => {
      const activeRun = storageRef.current.envelope.activeRun;
      if (!activeRun) return;
      const spec = getCaseSpec(activeRun.caseId);
      if (!spec) return;
      const res = selectCaseStance(activeRun, spec, {
        runId: activeRun.runId,
        stanceId,
      });
      if (res.ok && res.changed) {
        commitEnvelope({ ...storageRef.current.envelope, activeRun: res.run });
      }
    },
    [commitEnvelope]
  );

  const updateDraft = useCallback(
    (stage: Exclude<CaseRun["stage"], "review">, draft: string) => {
      const activeRun = storageRef.current.envelope.activeRun;
      if (!activeRun) return;
      const spec = getCaseSpec(activeRun.caseId);
      if (!spec) return;
      const res = updateCaseDraft(activeRun, spec, {
        runId: activeRun.runId,
        stage,
        draft,
      });
      if (res.ok && res.changed) {
        commitEnvelope({ ...storageRef.current.envelope, activeRun: res.run });
      }
    },
    [commitEnvelope]
  );

  const revealFact = useCallback(
    (factId: string): { outcome: "revealed" | "focused" | "error"; message?: string } => {
      const activeRun = storageRef.current.envelope.activeRun;
      if (!activeRun) return { outcome: "error", message: CASE_COPY.unknownCase };
      const spec = getCaseSpec(activeRun.caseId);
      if (!spec) return { outcome: "error", message: CASE_COPY.unknownCase };

      const res = revealCaseFact(activeRun, spec, {
        runId: activeRun.runId,
        factId,
      });
      if (!res.ok) return { outcome: "error", message: res.message };
      if (!res.changed) return { outcome: "focused" };

      commitEnvelope({ ...storageRef.current.envelope, activeRun: res.run });
      return { outcome: "revealed" };
    },
    [commitEnvelope]
  );

  const revealHint = useCallback(() => {
    const activeRun = storageRef.current.envelope.activeRun;
    if (!activeRun) return;
    const spec = getCaseSpec(activeRun.caseId);
    if (!spec) return;
    const res = revealCaseHint(activeRun, spec, { runId: activeRun.runId });
    if (res.ok && res.changed) {
      commitEnvelope({ ...storageRef.current.envelope, activeRun: res.run });
    }
  }, [commitEnvelope]);

  const submitInitial = useCallback((): {
    ok: boolean;
    errorField?: "stance" | "draft";
    errorCode?: ReducerErrorCode;
    errorMessage?: string;
  } => {
    if (transitionInFlightRef.current) return { ok: false };
    const activeRun = storageRef.current.envelope.activeRun;
    if (!activeRun) {
      return { ok: false, errorCode: "run_mismatch", errorMessage: CASE_COPY.unknownCase };
    }
    const spec = getCaseSpec(activeRun.caseId);
    if (!spec) {
      return { ok: false, errorCode: "run_mismatch", errorMessage: CASE_COPY.unknownCase };
    }

    transitionInFlightRef.current = true;
    try {
      const res = submitInitialDecision(activeRun, spec, {
        runId: activeRun.runId,
      });
      if (!res.ok) {
        return {
          ok: false,
          errorField: res.code === "no_stance" ? "stance" : "draft",
          errorCode: res.code,
          errorMessage: res.message,
        };
      }
      commitEnvelope({ ...storageRef.current.envelope, activeRun: res.run });
      trackTelemetry({
        eventName: "case_stage_submit",
        surface: "case",
        locale: getActiveLocale(),
        properties: { caseId: activeRun.caseId, stage: "investigate" },
      });
      return { ok: true };
    } finally {
      transitionInFlightRef.current = false;
    }
  }, [commitEnvelope]);

  const submitRevision = useCallback((): {
    ok: boolean;
    errorCode?: ReducerErrorCode;
    errorMessage?: string;
  } => {
    if (transitionInFlightRef.current) return { ok: false };
    const activeRun = storageRef.current.envelope.activeRun;
    if (!activeRun) {
      return { ok: false, errorCode: "run_mismatch", errorMessage: CASE_COPY.unknownCase };
    }
    const spec = getCaseSpec(activeRun.caseId);
    if (!spec) {
      return { ok: false, errorCode: "run_mismatch", errorMessage: CASE_COPY.unknownCase };
    }

    transitionInFlightRef.current = true;
    try {
      const res = submitRevisedDecision(activeRun, spec, {
        runId: activeRun.runId,
      });
      if (!res.ok) return { ok: false, errorCode: res.code, errorMessage: res.message };
      commitEnvelope({ ...storageRef.current.envelope, activeRun: res.run });
      trackTelemetry({
        eventName: "case_stage_submit",
        surface: "case",
        locale: getActiveLocale(),
        properties: { caseId: activeRun.caseId, stage: "revise" },
      });
      return { ok: true };
    } finally {
      transitionInFlightRef.current = false;
    }
  }, [commitEnvelope]);

  const submitTransfer = useCallback(
    (action: "answer" | "skip"): {
      ok: boolean;
      errorCode?: ReducerErrorCode;
      errorMessage?: string;
    } => {
      if (transitionInFlightRef.current) return { ok: false };
      const activeRun = storageRef.current.envelope.activeRun;
      if (!activeRun) {
        return { ok: false, errorCode: "run_mismatch", errorMessage: CASE_COPY.unknownCase };
      }
      const spec = getCaseSpec(activeRun.caseId);
      if (!spec) {
        return { ok: false, errorCode: "run_mismatch", errorMessage: CASE_COPY.unknownCase };
      }

      transitionInFlightRef.current = true;
      try {
        const res = submitTransferStep(activeRun, spec, {
          runId: activeRun.runId,
          action,
          completedAt: new Date().toISOString(),
        });
        if (!res.ok) return { ok: false, errorCode: res.code, errorMessage: res.message };
        const nextEnvelope = upsertCompletedCaseRun(
          storageRef.current.envelope,
          res.run
        );
        commitEnvelope(nextEnvelope);
        setViewingReviewRunId(res.run.runId);
        trackTelemetry({
          eventName: "case_complete",
          surface: "case",
          locale: getActiveLocale(),
          properties: { caseId: activeRun.caseId, stage: action },
        });
        return { ok: true };
      } finally {
        transitionInFlightRef.current = false;
      }
    },
    [commitEnvelope]
  );

  const saveCriterionRating = useCallback(
    (
      caseId: CaseId,
      runId: string,
      params: {
        skill: Skill;
        level: Level;
        source?: Source;
        quote?: string;
        missing?: string;
        origin?: "self" | "model_suggestion";
      }
    ): { ok: boolean; errorCode?: ReducerErrorCode; error?: string } => {
      const spec = getCaseSpec(caseId);
      if (!spec) return { ok: false, errorCode: "run_mismatch", error: CASE_COPY.unknownCase };
      const list = storageRef.current.envelope.completedRuns[caseId] ?? [];
      const targetRun = list.find((run) => run.runId === runId);
      if (!targetRun) {
        return { ok: false, errorCode: "run_mismatch", error: CASE_COPY.unknownCase };
      }

      const res = updateCriterionSelfRating(targetRun, spec, {
        runId,
        ...params,
      });
      if (!res.ok) return { ok: false, errorCode: res.code, error: res.message };
      if (!res.changed) return { ok: true };

      const nextEnvelope = upsertCompletedCaseRun(
        storageRef.current.envelope,
        res.run
      );
      commitEnvelope(nextEnvelope);
      return { ok: true };
    },
    [commitEnvelope]
  );

  const updateTransferReview = useCallback(
    (
      caseId: CaseId,
      runId: string,
      transferReview: Exclude<TransferReview, "skipped">
    ) => {
      const spec = getCaseSpec(caseId);
      if (!spec) return;
      const list = storageRef.current.envelope.completedRuns[caseId] ?? [];
      const targetRun = list.find((run) => run.runId === runId);
      if (!targetRun) return;

      const res = updateTransferSelfReview(targetRun, spec, {
        runId,
        transferReview,
      });
      if (res.ok && res.changed) {
        const nextEnvelope = upsertCompletedCaseRun(
          storageRef.current.envelope,
          res.run
        );
        commitEnvelope(nextEnvelope);
      }
    },
    [commitEnvelope]
  );

  return {
    storageState,
    viewingReviewRunId,
    setViewingReviewRunId,
    syncFromStorage,
    startCase,
    discardActiveCase,
    discardIncompatible,
    clearAllCases,
    selectStance,
    updateDraft,
    revealFact,
    revealHint,
    submitInitial,
    submitRevision,
    submitTransfer,
    saveCriterionRating,
    updateTransferReview,
  };
}
