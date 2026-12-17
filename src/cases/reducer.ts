import { resolveChallengeId } from "./catalog";
import { CASE_COPY } from "./messages";
import {
  CASE_ORDER,
  SKILL_ORDER,
  type CaseId,
  type CaseRun,
  type CaseSpec,
  type Level,
  type Skill,
  type Source,
  type Stage,
  type TransferReview,
} from "./types";

export type ReducerErrorCode =
  | "run_mismatch"
  | "invalid_stage"
  | "version_mismatch"
  | "empty_answer"
  | "empty_transfer"
  | "no_stance"
  | "unknown_fact"
  | "unknown_stance"
  | "measurement_hint_blocked"
  | "invalid_quote_empty"
  | "invalid_quote_missing"
  | "invalid_not_yet_missing"
  | "invalid_source";

export type ReducerResult<T = CaseRun> =
  | { ok: true; run: T; changed: boolean }
  | { ok: false; code: ReducerErrorCode; message: string };

const NEXT_CASE_BY_SKILL: Record<Skill, CaseId> = {
  measurement: "payment-retry",
  inference: "checkout-mix",
  decision: "duplicate-charge",
};

function ok(run: CaseRun, changed: boolean): ReducerResult {
  return { ok: true, run, changed };
}

function fail(code: ReducerErrorCode, message: string): ReducerResult {
  return { ok: false, code, message };
}

function assertActiveContext(
  run: CaseRun,
  spec: CaseSpec,
  runId: string,
  allowedStages: readonly Stage[]
): ReducerResult | null {
  if (run.runId !== runId || run.caseId !== spec.id) {
    return fail("run_mismatch", CASE_COPY.unknownCase);
  }
  if (run.caseVersion !== spec.version) {
    return fail("version_mismatch", CASE_COPY.incompatibleCase);
  }
  if (!allowedStages.includes(run.stage)) {
    return fail("invalid_stage", CASE_COPY.unknownCase);
  }
  return null;
}

export function startCaseRun(
  spec: CaseSpec,
  params: { runId: string; startedAt: string }
): CaseRun {
  return {
    schemaVersion: 1,
    runId: params.runId,
    caseId: spec.id,
    caseVersion: spec.version,
    stage: "investigate",
    startedAt: params.startedAt,
    draft: "",
    reveals: [],
    transferReview: "unassessed",
    ratings: {},
  };
}

export function updateCaseDraft(
  run: CaseRun,
  spec: CaseSpec,
  params: { runId: string; stage: Exclude<Stage, "review">; draft: string }
): ReducerResult {
  const guard = assertActiveContext(run, spec, params.runId, [params.stage]);
  if (guard) return guard;
  if (run.draft === params.draft) return ok(run, false);
  return ok({ ...run, draft: params.draft }, true);
}

export function selectCaseStance(
  run: CaseRun,
  spec: CaseSpec,
  params: { runId: string; stanceId: string }
): ReducerResult {
  const guard = assertActiveContext(run, spec, params.runId, ["investigate"]);
  if (guard) return guard;
  if (!spec.stances.some((stance) => stance.id === params.stanceId)) {
    return fail("unknown_stance", CASE_COPY.noStance);
  }
  if (run.stance === params.stanceId) return ok(run, false);
  return ok({ ...run, stance: params.stanceId }, true);
}

export function revealCaseFact(
  run: CaseRun,
  spec: CaseSpec,
  params: { runId: string; factId: string }
): ReducerResult {
  const guard = assertActiveContext(run, spec, params.runId, ["investigate", "revise"]);
  if (guard) return guard;
  if (!spec.facts.some((fact) => fact.id === params.factId)) {
    return fail("unknown_fact", CASE_COPY.unknownCase);
  }
  if (run.reveals.some((entry) => entry.id === params.factId)) {
    return ok(run, false);
  }

  const phase = run.stage === "revise" ? "revise" : "investigate";
  return ok(
    {
      ...run,
      reveals: [...run.reveals, { id: params.factId, phase }],
    },
    true
  );
}

export function revealCaseHint(
  run: CaseRun,
  spec: CaseSpec,
  params: { runId: string }
): ReducerResult {
  const guard = assertActiveContext(run, spec, params.runId, ["investigate", "revise"]);
  if (guard) return guard;
  if (run.hintAt) return ok(run, false);
  const hintAt = run.stage === "revise" ? "revise" : "investigate";
  return ok({ ...run, hintAt }, true);
}

export function submitInitialDecision(
  run: CaseRun,
  spec: CaseSpec,
  params: { runId: string }
): ReducerResult {
  const guard = assertActiveContext(run, spec, params.runId, ["investigate"]);
  if (guard) return guard;

  if (!run.stance) {
    return fail("no_stance", CASE_COPY.noStance);
  }
  if (run.draft.trim().length === 0) {
    return fail("empty_answer", CASE_COPY.emptyAnswer);
  }

  const challengeId = resolveChallengeId(spec, run.stance, run.reveals);
  if (!challengeId) {
    return fail("unknown_stance", CASE_COPY.noStance);
  }

  return ok(
    {
      ...run,
      initial: run.draft,
      challengeId,
      draft: "",
      stage: "revise",
    },
    true
  );
}

export function submitRevisedDecision(
  run: CaseRun,
  spec: CaseSpec,
  params: { runId: string }
): ReducerResult {
  const guard = assertActiveContext(run, spec, params.runId, ["revise"]);
  if (guard) return guard;

  if (run.draft.trim().length === 0) {
    return fail("empty_answer", CASE_COPY.emptyAnswer);
  }

  return ok(
    {
      ...run,
      revision: run.draft,
      draft: "",
      stage: "transfer",
    },
    true
  );
}

export function submitTransferStep(
  run: CaseRun,
  spec: CaseSpec,
  params: {
    runId: string;
    action: "answer" | "skip";
    completedAt: string;
  }
): ReducerResult {
  const guard = assertActiveContext(run, spec, params.runId, ["transfer"]);
  if (guard) return guard;

  if (params.action === "answer" && run.draft.trim().length === 0) {
    return fail("empty_transfer", CASE_COPY.emptyTransfer);
  }

  const transfer =
    params.action === "skip"
      ? ({ kind: "skipped" } as const)
      : ({ kind: "answered", text: run.draft } as const);

  const transferReview: TransferReview =
    params.action === "skip" ? "skipped" : "unassessed";

  return ok(
    {
      ...run,
      draft: "",
      completedAt: params.completedAt,
      transfer,
      transferReview,
      stage: "review",
    },
    true
  );
}

export function updateCriterionSelfRating(
  run: CaseRun,
  spec: CaseSpec,
  params: {
    runId: string;
    skill: Skill;
    level: Level;
    source?: Source;
    quote?: string;
    missing?: string;
    origin?: "self" | "model_suggestion";
  }
): ReducerResult {
  const guard = assertActiveContext(run, spec, params.runId, ["review"]);
  if (guard) return guard;

  const origin = params.origin ?? "self";
  const nextRatings = { ...run.ratings };

  if (params.level === "unassessed") {
    if (!nextRatings[params.skill]) return ok(run, false);
    delete nextRatings[params.skill];
    return ok({ ...run, ratings: nextRatings }, true);
  }

  if (params.level === "not_yet") {
    const missingText = (params.missing ?? "").trim();
    if (!missingText) {
      return fail("invalid_not_yet_missing", CASE_COPY.invalidNotYetMissing);
    }
    nextRatings[params.skill] = {
      level: "not_yet",
      origin,
      missing: missingText,
    };
    return ok({ ...run, ratings: nextRatings }, true);
  }

  if (params.level === "independent") {
    if (params.skill === "measurement" && run.hintAt === "investigate") {
      return fail("measurement_hint_blocked", CASE_COPY.measurementHintBlocked);
    }
    if (params.source && params.source !== "initial") {
      return fail("invalid_source", CASE_COPY.invalidQuoteMissingFromSource);
    }
    const quoteText = (params.quote ?? "").trim();
    if (!quoteText) {
      return fail("invalid_quote_empty", CASE_COPY.invalidQuoteEmpty);
    }
    if (!(run.initial ?? "").includes(quoteText)) {
      return fail("invalid_quote_missing", CASE_COPY.invalidQuoteMissingFromSource);
    }
    nextRatings[params.skill] = {
      level: "independent",
      origin,
      evidence: { source: "initial", quote: quoteText },
    };
    return ok({ ...run, ratings: nextRatings }, true);
  }

  // after_prompt
  const source: Source = params.source ?? "revision";
  const quoteText = (params.quote ?? "").trim();
  if (!quoteText) {
    return fail("invalid_quote_empty", CASE_COPY.invalidQuoteEmpty);
  }
  const sourceText = source === "initial" ? run.initial ?? "" : run.revision ?? "";
  if (!sourceText.includes(quoteText)) {
    return fail("invalid_quote_missing", CASE_COPY.invalidQuoteMissingFromSource);
  }

  nextRatings[params.skill] = {
    level: "after_prompt",
    origin,
    evidence: { source, quote: quoteText },
  };
  return ok({ ...run, ratings: nextRatings }, true);
}

export function updateTransferSelfReview(
  run: CaseRun,
  spec: CaseSpec,
  params: { runId: string; transferReview: Exclude<TransferReview, "skipped"> }
): ReducerResult {
  const guard = assertActiveContext(run, spec, params.runId, ["review"]);
  if (guard) return guard;

  if (run.transfer?.kind === "skipped") {
    return ok(run, false);
  }
  if (run.transferReview === params.transferReview) {
    return ok(run, false);
  }
  return ok({ ...run, transferReview: params.transferReview }, true);
}

export function recommendNextCase(params: {
  currentCaseId: CaseId;
  ratings: CaseRun["ratings"];
  completedRuns: Partial<Record<CaseId, CaseRun[]>>;
  catalogVersions: Readonly<Record<CaseId, number>>;
}): {
  caseId: CaseId;
  reason: "not_yet" | "after_prompt" | "untried" | "cyclic";
  skill?: Skill;
} {
  for (const levelTarget of ["not_yet", "after_prompt"] as const) {
    for (const skill of SKILL_ORDER) {
      if (params.ratings[skill]?.level === levelTarget) {
        const candidateId = NEXT_CASE_BY_SKILL[skill];
        if (candidateId !== params.currentCaseId) {
          return {
            caseId: candidateId,
            reason: levelTarget,
            skill,
          };
        }
      }
    }
  }

  for (const candidateId of CASE_ORDER) {
    if (candidateId === params.currentCaseId) continue;
    const sameVersionRuns = (params.completedRuns[candidateId] ?? []).filter(
      (run) => run.caseVersion === params.catalogVersions[candidateId]
    );
    if (sameVersionRuns.length === 0) {
      return { caseId: candidateId, reason: "untried" };
    }
  }

  const currentIdx = CASE_ORDER.indexOf(params.currentCaseId);
  const nextCaseId = CASE_ORDER[(currentIdx + 1) % CASE_ORDER.length];
  return { caseId: nextCaseId, reason: "cyclic" };
}
