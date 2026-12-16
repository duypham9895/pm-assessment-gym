import { getCaseSpec } from "./catalog";
import { CASE_COPY } from "./messages";
import {
  CASE_ORDER,
  SKILL_ORDER,
  type CaseId,
  type CaseRun,
  type CaseSpec,
  type CaseStorageEnvelope,
  type Rating,
  type RevealEvent,
  type Skill,
  type Stage,
  type TransferReview,
} from "./types";

export const CASE_STORAGE_KEY = "pm-bench:case-interview:v1";
const MAX_COMPLETED_RUNS_PER_CASE = 2;

export type CaseStorageState = {
  envelope: CaseStorageEnvelope;
  storageMode: "session" | "memory";
  hadMalformedRecord: boolean;
  incompatibleCaseIds: CaseId[];
  persistenceError?: string;
};

let memoryEnvelope: CaseStorageEnvelope = emptyEnvelope();
let memoryIncompatibleCaseIds: CaseId[] = [];
let memoryIncompatibleActive: unknown = null;
let memoryIncompatibleCompleted: Partial<Record<CaseId, unknown[]>> = {};
let memoryHadMalformed = false;

export function emptyEnvelope(): CaseStorageEnvelope {
  return {
    schemaVersion: 1,
    activeRun: null,
    completedRuns: {},
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isCaseId(value: unknown): value is CaseId {
  return typeof value === "string" && (CASE_ORDER as readonly string[]).includes(value);
}

function isStage(value: unknown): value is Stage {
  return (
    value === "investigate" ||
    value === "revise" ||
    value === "transfer" ||
    value === "review"
  );
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

type RunValidationResult =
  | { status: "valid"; run: CaseRun }
  | { status: "incompatible"; caseId: CaseId }
  | { status: "malformed" };

function validateReveals(
  rawReveals: unknown,
  spec: CaseSpec,
  stage: Stage
): RevealEvent[] | null {
  if (!Array.isArray(rawReveals)) return null;
  const factIds = new Set(spec.facts.map((fact) => fact.id));
  const seen = new Set<string>();
  const out: RevealEvent[] = [];

  for (const item of rawReveals) {
    if (!isRecord(item)) return null;
    if (typeof item.id !== "string" || !factIds.has(item.id) || seen.has(item.id)) {
      return null;
    }
    if (item.phase !== "investigate" && item.phase !== "revise") return null;
    if (stage === "investigate" && item.phase === "revise") return null;
    seen.add(item.id);
    out.push({ id: item.id, phase: item.phase });
  }

  return out;
}

function validateRatings(
  rawRatings: unknown,
  initial: string,
  revision: string,
  hintAt: CaseRun["hintAt"]
): Partial<Record<Skill, Rating>> | null {
  if (!isRecord(rawRatings)) return null;
  const out: Partial<Record<Skill, Rating>> = {};

  for (const [key, val] of Object.entries(rawRatings)) {
    if (!(SKILL_ORDER as readonly string[]).includes(key)) return null;
    const skill = key as Skill;
    if (!isRecord(val)) return null;
    if (
      val.origin !== "self" &&
      val.origin !== "human" &&
      val.origin !== "model_suggestion"
    ) {
      return null;
    }
    if (val.level === "not_yet") {
      if (!isNonEmptyString(val.missing) || val.evidence !== undefined) return null;
      out[skill] = { level: "not_yet", origin: val.origin, missing: val.missing };
      continue;
    }
    if (val.level === "independent" || val.level === "after_prompt") {
      if (!isRecord(val.evidence)) return null;
      const { source, quote } = val.evidence;
      if (source !== "initial" && source !== "revision") return null;
      if (!isNonEmptyString(quote)) return null;
      if (val.level === "independent") {
        if (source !== "initial") return null;
        if (skill === "measurement" && hintAt === "investigate") return null;
      }
      const sourceText = source === "initial" ? initial : revision;
      if (!sourceText.includes(quote.trim())) return null;
      out[skill] = {
        level: val.level,
        origin: val.origin,
        evidence: { source, quote },
      };
      continue;
    }
    return null;
  }

  return out;
}

export function validateCaseRun(
  raw: unknown,
  expectedKind: "active" | "completed"
): RunValidationResult {
  if (!isRecord(raw) || raw.schemaVersion !== 1) return { status: "malformed" };
  if (!isCaseId(raw.caseId)) return { status: "malformed" };
  const spec = getCaseSpec(raw.caseId);
  if (!spec) return { status: "malformed" };

  if (typeof raw.caseVersion !== "number" || !Number.isInteger(raw.caseVersion)) {
    return { status: "malformed" };
  }
  if (raw.caseVersion !== spec.version) {
    return { status: "incompatible", caseId: raw.caseId };
  }

  if (!isNonEmptyString(raw.runId) || !isNonEmptyString(raw.startedAt)) {
    return { status: "malformed" };
  }
  if (!isStage(raw.stage)) return { status: "malformed" };
  if (expectedKind === "active" && raw.stage === "review") {
    return { status: "malformed" };
  }
  if (expectedKind === "completed" && raw.stage !== "review") {
    return { status: "malformed" };
  }
  if (typeof raw.draft !== "string") return { status: "malformed" };

  const reveals = validateReveals(raw.reveals, spec, raw.stage);
  if (!reveals) return { status: "malformed" };

  let hintAt: CaseRun["hintAt"] = undefined;
  if (raw.hintAt !== undefined) {
    if (raw.hintAt !== "investigate" && raw.hintAt !== "revise") {
      return { status: "malformed" };
    }
    if (raw.stage === "investigate" && raw.hintAt === "revise") {
      return { status: "malformed" };
    }
    hintAt = raw.hintAt;
  }

  if (raw.stance !== undefined) {
    if (
      typeof raw.stance !== "string" ||
      !spec.stances.some((stance) => stance.id === raw.stance)
    ) {
      return { status: "malformed" };
    }
  }

  if (raw.stage !== "investigate") {
    if (
      !raw.stance ||
      !isNonEmptyString(raw.initial) ||
      typeof raw.challengeId !== "string" ||
      !spec.challenges[raw.challengeId]
    ) {
      return { status: "malformed" };
    }
  }

  if (raw.stage === "transfer" || raw.stage === "review") {
    if (!isNonEmptyString(raw.revision)) return { status: "malformed" };
  }

  let transfer: CaseRun["transfer"] = undefined;
  let transferReview: TransferReview = "unassessed";
  if (raw.stage === "review") {
    if (!isNonEmptyString(raw.completedAt)) return { status: "malformed" };
    if (!isRecord(raw.transfer)) return { status: "malformed" };
    if (raw.transfer.kind === "skipped") {
      transfer = { kind: "skipped" };
    } else if (
      raw.transfer.kind === "answered" &&
      isNonEmptyString(raw.transfer.text)
    ) {
      transfer = { kind: "answered", text: raw.transfer.text };
    } else {
      return { status: "malformed" };
    }
    if (
      raw.transferReview !== "applied" &&
      raw.transferReview !== "needs_work" &&
      raw.transferReview !== "skipped" &&
      raw.transferReview !== "unassessed"
    ) {
      return { status: "malformed" };
    }
    if (transfer.kind === "skipped" && raw.transferReview !== "skipped") {
      return { status: "malformed" };
    }
    transferReview = raw.transferReview;
  }

  const ratings = validateRatings(
    raw.ratings ?? {},
    typeof raw.initial === "string" ? raw.initial : "",
    typeof raw.revision === "string" ? raw.revision : "",
    hintAt
  );
  if (!ratings) return { status: "malformed" };

  return {
    status: "valid",
    run: {
      schemaVersion: 1,
      runId: raw.runId,
      caseId: raw.caseId,
      caseVersion: raw.caseVersion,
      stage: raw.stage,
      startedAt: raw.startedAt,
      ...(typeof raw.completedAt === "string" ? { completedAt: raw.completedAt } : {}),
      draft: raw.draft,
      ...(typeof raw.stance === "string" ? { stance: raw.stance } : {}),
      reveals,
      ...(hintAt ? { hintAt } : {}),
      ...(typeof raw.initial === "string" ? { initial: raw.initial } : {}),
      ...(typeof raw.challengeId === "string" ? { challengeId: raw.challengeId } : {}),
      ...(typeof raw.revision === "string" ? { revision: raw.revision } : {}),
      ...(transfer ? { transfer } : {}),
      transferReview,
      ratings,
    },
  };
}

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage ?? null;
  } catch {
    return null;
  }
}

function normalizeEnvelope(raw: unknown): {
  envelope: CaseStorageEnvelope;
  hadMalformedRecord: boolean;
  incompatibleCaseIds: CaseId[];
  incompatibleActive: unknown;
  incompatibleCompleted: Partial<Record<CaseId, unknown[]>>;
} {
  if (!isRecord(raw) || raw.schemaVersion !== 1) {
    return {
      envelope: emptyEnvelope(),
      hadMalformedRecord: true,
      incompatibleCaseIds: [],
      incompatibleActive: null,
      incompatibleCompleted: {},
    };
  }

  let hadMalformedRecord = false;
  const incompatibleSet = new Set<CaseId>();
  const incompatibleCompleted: Partial<Record<CaseId, unknown[]>> = {};
  let incompatibleActive: unknown = null;
  const completedRuns: Partial<Record<CaseId, CaseRun[]>> = {};
  const completedIds = new Set<string>();

  if (raw.completedRuns !== undefined && !isRecord(raw.completedRuns)) {
    hadMalformedRecord = true;
  } else if (isRecord(raw.completedRuns)) {
    for (const [key, list] of Object.entries(raw.completedRuns)) {
      if (!isCaseId(key) || !Array.isArray(list)) {
        hadMalformedRecord = true;
        continue;
      }
      const validList: CaseRun[] = [];
      for (const item of list) {
        const res = validateCaseRun(item, "completed");
        if (res.status === "valid") {
          if (res.run.caseId !== key) {
            hadMalformedRecord = true;
            continue;
          }
          if (!completedIds.has(res.run.runId)) {
            completedIds.add(res.run.runId);
            validList.push(res.run);
          }
        } else if (res.status === "incompatible") {
          incompatibleSet.add(res.caseId);
          incompatibleCompleted[res.caseId] = [
            ...(incompatibleCompleted[res.caseId] ?? []),
            item,
          ];
        } else {
          hadMalformedRecord = true;
        }
      }
      if (validList.length > 0) {
        completedRuns[key] = validList.slice(0, MAX_COMPLETED_RUNS_PER_CASE);
      }
    }
  }

  let activeRun: CaseRun | null = null;
  if (raw.activeRun !== undefined && raw.activeRun !== null) {
    const res = validateCaseRun(raw.activeRun, "active");
    if (res.status === "valid") {
      if (!completedIds.has(res.run.runId)) {
        activeRun = res.run;
      } else {
        hadMalformedRecord = true;
      }
    } else if (res.status === "incompatible") {
      incompatibleSet.add(res.caseId);
      incompatibleActive = raw.activeRun;
    } else {
      hadMalformedRecord = true;
    }
  }

  return {
    envelope: {
      schemaVersion: 1,
      activeRun,
      completedRuns,
    },
    hadMalformedRecord,
    incompatibleCaseIds: Array.from(incompatibleSet),
    incompatibleActive,
    incompatibleCompleted,
  };
}

export function loadCaseStorageState(): CaseStorageState {
  const storage = getSessionStorage();
  if (!storage) {
    return {
      envelope: memoryEnvelope,
      storageMode: "memory",
      hadMalformedRecord: memoryHadMalformed,
      incompatibleCaseIds: memoryIncompatibleCaseIds,
      persistenceError: CASE_COPY.storageUnavailable,
    };
  }

  try {
    const rawText = storage.getItem(CASE_STORAGE_KEY);
    if (!rawText) {
      return {
        envelope: emptyEnvelope(),
        storageMode: "session",
        hadMalformedRecord: false,
        incompatibleCaseIds: [],
      };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      memoryEnvelope = emptyEnvelope();
      memoryHadMalformed = true;
      memoryIncompatibleCaseIds = [];
      return {
        envelope: emptyEnvelope(),
        storageMode: "session",
        hadMalformedRecord: true,
        incompatibleCaseIds: [],
      };
    }

    const normalized = normalizeEnvelope(parsed);
    memoryEnvelope = normalized.envelope;
    memoryHadMalformed = normalized.hadMalformedRecord;
    memoryIncompatibleCaseIds = normalized.incompatibleCaseIds;
    memoryIncompatibleActive = normalized.incompatibleActive;
    memoryIncompatibleCompleted = normalized.incompatibleCompleted;

    return {
      envelope: normalized.envelope,
      storageMode: "session",
      hadMalformedRecord: normalized.hadMalformedRecord,
      incompatibleCaseIds: normalized.incompatibleCaseIds,
    };
  } catch {
    return {
      envelope: memoryEnvelope,
      storageMode: "memory",
      hadMalformedRecord: memoryHadMalformed,
      incompatibleCaseIds: memoryIncompatibleCaseIds,
      persistenceError: CASE_COPY.storageUnavailable,
    };
  }
}

function dedupeAndClampEnvelope(envelope: CaseStorageEnvelope): CaseStorageEnvelope {
  const completedIds = new Set<string>();
  const completedRuns: Partial<Record<CaseId, CaseRun[]>> = {};

  for (const caseId of CASE_ORDER) {
    const list = envelope.completedRuns[caseId];
    if (!list || list.length === 0) continue;
    const deduped: CaseRun[] = [];
    for (const run of list) {
      if (!completedIds.has(run.runId)) {
        completedIds.add(run.runId);
        deduped.push(run);
      }
    }
    if (deduped.length > 0) {
      completedRuns[caseId] = deduped.slice(0, MAX_COMPLETED_RUNS_PER_CASE);
    }
  }

  const activeRun =
    envelope.activeRun && !completedIds.has(envelope.activeRun.runId)
      ? envelope.activeRun
      : null;

  return {
    schemaVersion: 1,
    activeRun,
    completedRuns,
  };
}

export function saveCaseStorageEnvelope(
  envelope: CaseStorageEnvelope,
  incompatibleCaseIds: CaseId[] = memoryIncompatibleCaseIds
): CaseStorageState {
  const clean = dedupeAndClampEnvelope(envelope);
  memoryEnvelope = clean;
  memoryIncompatibleCaseIds = [...incompatibleCaseIds];

  const storage = getSessionStorage();
  if (!storage) {
    return {
      envelope: clean,
      storageMode: "memory",
      hadMalformedRecord: false,
      incompatibleCaseIds: memoryIncompatibleCaseIds,
      persistenceError: CASE_COPY.storageUnavailable,
    };
  }

  try {
    const serializedCompleted: Record<string, unknown[]> = {
      ...clean.completedRuns,
    };
    for (const [caseId, items] of Object.entries(memoryIncompatibleCompleted)) {
      if (!items || items.length === 0) continue;
      if (!memoryIncompatibleCaseIds.includes(caseId as CaseId)) continue;
      serializedCompleted[caseId] = [
        ...(serializedCompleted[caseId] ?? []),
        ...items,
      ];
    }
    const payload = {
      schemaVersion: 1,
      activeRun: clean.activeRun ?? memoryIncompatibleActive,
      completedRuns: serializedCompleted,
    };
    storage.setItem(CASE_STORAGE_KEY, JSON.stringify(payload));
    return {
      envelope: clean,
      storageMode: "session",
      hadMalformedRecord: false,
      incompatibleCaseIds: memoryIncompatibleCaseIds,
    };
  } catch {
    // Prevent older persisted data from resurrecting stale state after a failed write
    try {
      storage.removeItem(CASE_STORAGE_KEY);
    } catch {
      // Ignore secondary cleanup failure; memory mode banner warns user
    }
    return {
      envelope: clean,
      storageMode: "memory",
      hadMalformedRecord: false,
      incompatibleCaseIds: memoryIncompatibleCaseIds,
      persistenceError: CASE_COPY.storageUnavailable,
    };
  }
}

export function upsertCompletedCaseRun(
  envelope: CaseStorageEnvelope,
  completedRun: CaseRun
): CaseStorageEnvelope {
  const existing = envelope.completedRuns[completedRun.caseId] ?? [];
  const remaining = existing.filter((run) => run.runId !== completedRun.runId);
  const updatedList = [completedRun, ...remaining].slice(
    0,
    MAX_COMPLETED_RUNS_PER_CASE
  );

  return dedupeAndClampEnvelope({
    schemaVersion: 1,
    activeRun:
      envelope.activeRun?.runId === completedRun.runId ? null : envelope.activeRun,
    completedRuns: {
      ...envelope.completedRuns,
      [completedRun.caseId]: updatedList,
    },
  });
}

export function discardIncompatibleCaseRecord(caseId: CaseId): CaseStorageState {
  const storage = getSessionStorage();
  const remainingIncompatible = memoryIncompatibleCaseIds.filter(
    (id) => id !== caseId
  );
  if (
    isRecord(memoryIncompatibleActive) &&
    memoryIncompatibleActive.caseId === caseId
  ) {
    memoryIncompatibleActive = null;
  }
  const nextIncompatCompleted = { ...memoryIncompatibleCompleted };
  delete nextIncompatCompleted[caseId];
  memoryIncompatibleCompleted = nextIncompatCompleted;

  if (storage) {
    try {
      const rawText = storage.getItem(CASE_STORAGE_KEY);
      if (rawText) {
        const parsed = JSON.parse(rawText);
        if (isRecord(parsed)) {
          const nextRaw: Record<string, unknown> = {
            schemaVersion: 1,
            activeRun: parsed.activeRun,
            completedRuns: isRecord(parsed.completedRuns)
              ? { ...parsed.completedRuns }
              : {},
          };
          if (isRecord(nextRaw.activeRun) && nextRaw.activeRun.caseId === caseId) {
            nextRaw.activeRun = null;
          }
          if (isRecord(nextRaw.completedRuns)) {
            delete nextRaw.completedRuns[caseId];
          }
          const normalized = normalizeEnvelope(nextRaw);
          memoryIncompatibleCaseIds = normalized.incompatibleCaseIds.filter(
            (id) => id !== caseId
          );
          memoryIncompatibleActive = normalized.incompatibleActive;
          memoryIncompatibleCompleted = normalized.incompatibleCompleted;
          return saveCaseStorageEnvelope(
            normalized.envelope,
            memoryIncompatibleCaseIds
          );
        }
      }
    } catch {
      // Fall through to memory-safe envelope update below
    }
  }

  const nextCompleted = { ...memoryEnvelope.completedRuns };
  delete nextCompleted[caseId];
  const nextActive =
    memoryEnvelope.activeRun?.caseId === caseId ? null : memoryEnvelope.activeRun;

  return saveCaseStorageEnvelope(
    {
      schemaVersion: 1,
      activeRun: nextActive,
      completedRuns: nextCompleted,
    },
    remainingIncompatible
  );
}

export function clearAllCaseStorage(): {
  ok: boolean;
  state: CaseStorageState;
  errorMessage?: string;
} {
  memoryEnvelope = emptyEnvelope();
  memoryHadMalformed = false;
  memoryIncompatibleCaseIds = [];
  memoryIncompatibleActive = null;
  memoryIncompatibleCompleted = {};

  const storage = getSessionStorage();
  if (!storage) {
    return {
      ok: true,
      state: {
        envelope: memoryEnvelope,
        storageMode: "memory",
        hadMalformedRecord: false,
        incompatibleCaseIds: [],
        persistenceError: CASE_COPY.storageUnavailable,
      },
    };
  }

  try {
    storage.removeItem(CASE_STORAGE_KEY);
    if (storage.getItem(CASE_STORAGE_KEY) !== null) {
      return {
        ok: false,
        errorMessage: CASE_COPY.clearStorageFailed,
        state: {
          envelope: memoryEnvelope,
          storageMode: "memory",
          hadMalformedRecord: false,
          incompatibleCaseIds: [],
          persistenceError: CASE_COPY.clearStorageFailed,
        },
      };
    }
    return {
      ok: true,
      state: {
        envelope: memoryEnvelope,
        storageMode: "session",
        hadMalformedRecord: false,
        incompatibleCaseIds: [],
      },
    };
  } catch {
    return {
      ok: false,
      errorMessage: CASE_COPY.clearStorageFailed,
      state: {
        envelope: memoryEnvelope,
        storageMode: "memory",
        hadMalformedRecord: false,
        incompatibleCaseIds: [],
        persistenceError: CASE_COPY.clearStorageFailed,
      },
    };
  }
}

export function resetInMemoryCaseStorageForTests(): void {
  memoryEnvelope = emptyEnvelope();
  memoryIncompatibleCaseIds = [];
  memoryIncompatibleActive = null;
  memoryIncompatibleCompleted = {};
  memoryHadMalformed = false;
}
