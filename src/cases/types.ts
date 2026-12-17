export const CASE_ORDER = [
  "checkout-mix",
  "payment-retry",
  "duplicate-charge",
  "discovery-signal-trap",
  "roadmap-binding-constraint",
  "ai-eval-launch-gate",
  "ai-pricing-packaging",
  "strategy-wedge-cannibalization",
  "commercial-margin-recovery",
] as const;

export type CaseId = (typeof CASE_ORDER)[number];

export type Stage = "investigate" | "revise" | "transfer" | "review";
export type RevealPhase = "investigate" | "revise";
export type Skill = "measurement" | "inference" | "decision";
export type Level = "independent" | "after_prompt" | "not_yet" | "unassessed";
export type Source = "initial" | "revision";
export type TransferReview = "applied" | "needs_work" | "skipped" | "unassessed";

export const SKILL_ORDER: readonly Skill[] = ["measurement", "inference", "decision"];

export const SKILL_LABELS: Record<Skill, string> = {
  measurement: "Measurement & unit",
  inference: "Causal & inference limits",
  decision: "Provisional decision & guardrails",
};

export type Evidence = {
  source: Source;
  quote: string;
};

export type Rating = {
  level: Exclude<Level, "unassessed">;
  origin: "self" | "human" | "model_suggestion";
  evidence?: Evidence;
  missing?: string;
};

export type FactSpec = {
  id: string;
  question: string;
  response: string;
};

export type StanceSpec = {
  id: string;
  label: string;
  defaultChallengeId: string;
  whenAllFactsRevealed?: {
    factIds: readonly string[];
    challengeId: string;
  };
};

export type StartingTable = {
  headers: readonly string[];
  rows: readonly (readonly string[])[];
};

export type CaseSpec = {
  id: CaseId;
  version: number;
  title: string;
  difficulty: "medium" | "hard";
  skill: string;
  briefSummary: string;
  promptParagraphs: readonly string[];
  startingTable?: StartingTable;
  tableNote?: string;
  taskHeading?: string;
  taskQuestions?: readonly string[];
  facts: readonly FactSpec[];
  hint: string;
  stances: readonly StanceSpec[];
  challenges: Readonly<Record<string, string>>;
  transferQuestion: string;
  transferAnchor: string;
  rubric: Readonly<Record<Skill, string>>;
  unsupportedLeap: string;
  reasoningSteps: readonly string[];
  defensibleAnswer: string;
  acceptableAlternatives: string;
};

export type RevealEvent = {
  id: string;
  phase: RevealPhase;
};

export type CaseTransferResponse =
  | { kind: "answered"; text: string }
  | { kind: "skipped" };

export type CaseRun = {
  schemaVersion: 1;
  runId: string;
  caseId: CaseId;
  caseVersion: number;
  stage: Stage;
  startedAt: string;
  completedAt?: string;
  draft: string;
  stance?: string;
  reveals: RevealEvent[];
  hintAt?: RevealPhase;
  initial?: string;
  challengeId?: string;
  revision?: string;
  transfer?: CaseTransferResponse;
  transferReview: TransferReview;
  ratings: Partial<Record<Skill, Rating>>;
};

export type CaseStorageEnvelope = {
  schemaVersion: 1;
  activeRun: CaseRun | null;
  completedRuns: Partial<Record<CaseId, CaseRun[]>>;
};

export type CandidateFactItem = {
  id: string;
  question: string;
  revealed: boolean;
  phase?: RevealPhase;
  response?: string;
};

export type CandidateCaseView = {
  id: CaseId;
  version: number;
  title: string;
  difficulty: "medium" | "hard";
  skill: string;
  stage: Stage;
  promptParagraphs: readonly string[];
  startingTable?: StartingTable;
  tableNote?: string;
  taskHeading?: string;
  taskQuestions?: readonly string[];
  factButtons: readonly CandidateFactItem[];
  revealedHint?: { phase: RevealPhase; text: string };
  stances: readonly { id: string; label: string }[];
  challengeText?: string;
  transferQuestion?: string;
  review?: {
    rubric: Readonly<Record<Skill, string>>;
    unsupportedLeap: string;
    reasoningSteps: readonly string[];
    defensibleAnswer: string;
    acceptableAlternatives: string;
    transferAnchor: string;
    unusedFacts: readonly FactSpec[];
  };
};
