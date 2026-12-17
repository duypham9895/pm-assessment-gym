import { isSupportedAppName } from "./branding.js";
import type {
  ShareMistakeEvidence,
  ShareReviewPacket,
} from "./shareReport.js";

export const SHARE_ID_RE = /^[A-Za-z0-9_-]{22,32}$/;
export const DELETE_TOKEN_RE = /^[A-Za-z0-9_-]{24,64}$/;
export const ALLOWED_SHARE_TTL_DAYS = [7, 14] as const;

export type HostedShareTtlDays = (typeof ALLOWED_SHARE_TTL_DAYS)[number];

export type StoredSharePacketRecord = {
  version: 1;
  shareId: string;
  createdAt: string;
  expiresAt: string;
  detailPreset: "safe_summary" | "senior_brief";
  deleteTokenHash: string;
  revokedAt?: string;
  packet: ShareReviewPacket;
};

export type HostedShareValidationErrorCode =
  | "invalid_payload"
  | "consent_required"
  | "detail_consent_required"
  | "invalid_ttl"
  | "invalid_packet";

export type HostedShareValidationResult =
  | {
      ok: true;
      packet: ShareReviewPacket;
      detailPreset: "safe_summary" | "senior_brief";
      ttlDays: HostedShareTtlDays;
    }
  | {
      ok: false;
      code: HostedShareValidationErrorCode;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown, maxLen = 2000): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.trim().slice(0, maxLen);
}

function asFiniteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function asStringArray(value: unknown, maxItems = 32, maxLen = 300): string[] | null {
  if (!Array.isArray(value)) return null;
  const out: string[] = [];
  for (const item of value.slice(0, maxItems)) {
    if (typeof item !== "string") return null;
    out.push(item.slice(0, maxLen));
  }
  return out;
}

function minimizeMistake(
  raw: unknown,
  detailPreset: "safe_summary" | "senior_brief"
): ShareMistakeEvidence | null {
  if (!isRecord(raw)) return null;
  const questionId = asString(raw.questionId, 64);
  const attemptQuestionNumber = asFiniteNumber(raw.attemptQuestionNumber);
  const topic = raw.topic;
  const topicLabel = asString(raw.topicLabel, 120);
  const difficulty = raw.difficulty;
  const conceptTags = asStringArray(raw.conceptTags, 12, 80);
  const estimatedSeconds = asFiniteNumber(raw.estimatedSeconds);
  const priorityReason = raw.priorityReason;

  if (
    !questionId ||
    attemptQuestionNumber === undefined ||
    (topic !== "product_analytics" &&
      topic !== "data_literacy" &&
      topic !== "chart_interpretation" &&
      topic !== "inductive_reasoning" &&
      topic !== "data_interpretation" &&
      topic !== "ab_testing") ||
    !topicLabel ||
    (difficulty !== "easy" && difficulty !== "medium" && difficulty !== "hard") ||
    !conceptTags ||
    estimatedSeconds === undefined ||
    (priorityReason !== "confident_wrong" &&
      priorityReason !== "unanswered" &&
      priorityReason !== "wrong")
  ) {
    return null;
  }

  const base: ShareMistakeEvidence = {
    questionId,
    attemptQuestionNumber,
    topic,
    topicLabel,
    difficulty,
    conceptTags,
    estimatedSeconds,
    ...(raw.confidence === 1 || raw.confidence === 2 || raw.confidence === 3
      ? { confidence: raw.confidence }
      : {}),
    priorityReason,
    ...(detailPreset === "senior_brief" && asFiniteNumber(raw.timingSeconds) !== undefined
      ? { timingSeconds: asFiniteNumber(raw.timingSeconds) }
      : {}),
    ...(detailPreset === "senior_brief" && asFiniteNumber(raw.answerChangeCount) !== undefined
      ? { answerChangeCount: asFiniteNumber(raw.answerChangeCount) }
      : {}),
  };

  if (detailPreset !== "senior_brief") {
    return base;
  }

  const prompt = asString(raw.prompt, 2400);
  const chosenChoiceId =
    raw.chosenChoiceId === "A" ||
    raw.chosenChoiceId === "B" ||
    raw.chosenChoiceId === "C" ||
    raw.chosenChoiceId === "D" ||
    raw.chosenChoiceId === "E"
      ? raw.chosenChoiceId
      : undefined;
  const chosenChoiceText = asString(raw.chosenChoiceText, 800);
  const correctChoiceId =
    raw.correctChoiceId === "A" ||
    raw.correctChoiceId === "B" ||
    raw.correctChoiceId === "C" ||
    raw.correctChoiceId === "D" ||
    raw.correctChoiceId === "E"
      ? raw.correctChoiceId
      : undefined;
  const correctChoiceText = asString(raw.correctChoiceText, 800);
  const explanation = asString(raw.explanation, 2400);

  let allChoices: ShareMistakeEvidence["allChoices"];
  if (Array.isArray(raw.allChoices)) {
    const parsedChoices: NonNullable<ShareMistakeEvidence["allChoices"]> = [];
    for (const item of raw.allChoices.slice(0, 5)) {
      if (
        isRecord(item) &&
        (item.id === "A" ||
          item.id === "B" ||
          item.id === "C" ||
          item.id === "D" ||
          item.id === "E") &&
        typeof item.text === "string"
      ) {
        parsedChoices.push({ id: item.id, text: item.text.slice(0, 800) });
      }
    }
    if (parsedChoices.length > 0) {
      allChoices = parsedChoices;
    }
  }

  return {
    ...base,
    ...(prompt !== undefined ? { prompt } : {}),
    ...(chosenChoiceId !== undefined ? { chosenChoiceId } : {}),
    ...(chosenChoiceText !== undefined ? { chosenChoiceText } : {}),
    ...(correctChoiceId !== undefined ? { correctChoiceId } : {}),
    ...(correctChoiceText !== undefined ? { correctChoiceText } : {}),
    ...(explanation !== undefined ? { explanation } : {}),
    ...(allChoices !== undefined ? { allChoices } : {}),
  };
}

export function validateAndMinimizeHostedShareRequest(
  raw: unknown
): HostedShareValidationResult {
  if (!isRecord(raw)) {
    return { ok: false, code: "invalid_payload" };
  }

  if (raw.consentAccepted !== true) {
    return { ok: false, code: "consent_required" };
  }

  const rawTtl = raw.ttlDays === undefined ? 14 : raw.ttlDays;
  if (rawTtl !== 7 && rawTtl !== 14) {
    return { ok: false, code: "invalid_ttl" };
  }
  const ttlDays: HostedShareTtlDays = rawTtl;

  const rawPacket = raw.packet;
  if (!isRecord(rawPacket)) {
    return { ok: false, code: "invalid_packet" };
  }

  const detailPreset = rawPacket.detailPreset;
  if (detailPreset !== "safe_summary" && detailPreset !== "senior_brief") {
    return { ok: false, code: "invalid_packet" };
  }

  if (detailPreset === "senior_brief" && raw.seniorBriefDetailConsent !== true) {
    return { ok: false, code: "detail_consent_required" };
  }

  const createdAt = asString(rawPacket.createdAt, 64);
  if (
    rawPacket.version !== 1 ||
    !createdAt ||
    !isSupportedAppName(rawPacket.appName) ||
    !isRecord(rawPacket.candidateContext) ||
    !isRecord(rawPacket.attempt) ||
    !isRecord(rawPacket.score) ||
    !Array.isArray(rawPacket.topics) ||
    !isRecord(rawPacket.confidence) ||
    !Array.isArray(rawPacket.confidence.rows) ||
    !Array.isArray(rawPacket.priorityMistakes) ||
    !isRecord(rawPacket.correctSummary) ||
    !isRecord(rawPacket.nextPlan)
  ) {
    return { ok: false, code: "invalid_packet" };
  }

  const reviewerPrompts = asStringArray(rawPacket.reviewerPrompts, 16, 400);
  const caveats = asStringArray(rawPacket.caveats, 16, 400);
  const correctTags = asStringArray(rawPacket.correctSummary.conceptTags, 16, 80);

  if (!reviewerPrompts || !caveats || !correctTags) {
    return { ok: false, code: "invalid_packet" };
  }

  const ctx = rawPacket.candidateContext;
  const targetRoleOrAssessment = asString(ctx.targetRoleOrAssessment, 240);
  const feedbackRequest = asString(ctx.feedbackRequest, 600);
  const displayLabel = asString(ctx.displayLabel, 120);
  const testConditions = ctx.testConditions;
  if (
    targetRoleOrAssessment === undefined ||
    feedbackRequest === undefined ||
    displayLabel === undefined ||
    (testConditions !== "timed_uninterrupted" &&
      testConditions !== "timed_interrupted" &&
      testConditions !== "untimed_or_paused" &&
      testConditions !== "practice_learning")
  ) {
    return { ok: false, code: "invalid_packet" };
  }

  const rawAttempt = rawPacket.attempt;
  const mode = rawAttempt.mode;
  const feedbackMode = rawAttempt.feedbackMode;
  const startedAt = asString(rawAttempt.startedAt, 64);
  const submittedAt = asString(rawAttempt.submittedAt, 64);
  const durationSeconds = asFiniteNumber(rawAttempt.durationSeconds);
  const totalQuestions = asFiniteNumber(rawAttempt.totalQuestions);
  const answeredCount = asFiniteNumber(rawAttempt.answeredCount);
  const unansweredCount = asFiniteNumber(rawAttempt.unansweredCount);
  const autoSubmitted = rawAttempt.autoSubmitted;

  if (
    (mode !== "full_mock" && mode !== "topic_drill") ||
    (feedbackMode !== "exam" && feedbackMode !== "practice") ||
    !startedAt ||
    !submittedAt ||
    durationSeconds === undefined ||
    totalQuestions === undefined ||
    answeredCount === undefined ||
    unansweredCount === undefined ||
    typeof autoSubmitted !== "boolean"
  ) {
    return { ok: false, code: "invalid_packet" };
  }

  const rawScore = rawPacket.score;
  const correctCount = asFiniteNumber(rawScore.correctCount);
  const scoreTotalCount = asFiniteNumber(rawScore.totalCount);
  const percent = asFiniteNumber(rawScore.percent);
  const wrongCount = asFiniteNumber(rawScore.wrongCount);
  const scoreUnansweredCount = asFiniteNumber(rawScore.unansweredCount);
  const highConfidenceWrongCount = asFiniteNumber(rawScore.highConfidenceWrongCount);

  if (
    correctCount === undefined ||
    scoreTotalCount === undefined ||
    percent === undefined ||
    wrongCount === undefined ||
    scoreUnansweredCount === undefined ||
    highConfidenceWrongCount === undefined
  ) {
    return { ok: false, code: "invalid_packet" };
  }

  const correctSummaryCount = asFiniteNumber(rawPacket.correctSummary.count);
  const lowConfidenceCorrectCount = asFiniteNumber(
    rawPacket.correctSummary.lowConfidenceCorrectCount
  );
  const weakestDrill = asString(rawPacket.nextPlan.weakestDrill, 400);
  const reviewFocus = asString(rawPacket.nextPlan.reviewFocus, 400);
  const frameworkRefresh = asString(rawPacket.nextPlan.frameworkRefresh, 400);
  const nextMock = asString(rawPacket.nextPlan.nextMock, 400);

  if (
    correctSummaryCount === undefined ||
    lowConfidenceCorrectCount === undefined ||
    weakestDrill === undefined ||
    reviewFocus === undefined ||
    frameworkRefresh === undefined ||
    nextMock === undefined
  ) {
    return { ok: false, code: "invalid_packet" };
  }

  const minimizedMistakes: ShareMistakeEvidence[] = [];
  for (const item of rawPacket.priorityMistakes.slice(0, 30)) {
    const clean = minimizeMistake(item, detailPreset);
    if (!clean) {
      return { ok: false, code: "invalid_packet" };
    }
    minimizedMistakes.push(clean);
  }

  const topics: ShareReviewPacket["topics"] = [];
  for (const item of rawPacket.topics.slice(0, 12)) {
    if (!isRecord(item)) return { ok: false, code: "invalid_packet" };
    const topic = item.topic;
    const label = asString(item.label, 120);
    const correct = asFiniteNumber(item.correct);
    const total = asFiniteNumber(item.total);
    const tPercent = asFiniteNumber(item.percent);
    const wrong = asFiniteNumber(item.wrong);
    const tUnanswered = asFiniteNumber(item.unanswered);
    const confidentWrong = asFiniteNumber(item.confidentWrong);
    const missedConceptTags = asStringArray(item.missedConceptTags, 10, 80);
    const sampleSizeCaveat = asString(item.sampleSizeCaveat, 300);
    if (
      (topic !== "product_analytics" &&
        topic !== "data_literacy" &&
        topic !== "chart_interpretation" &&
        topic !== "inductive_reasoning" &&
        topic !== "data_interpretation" &&
        topic !== "ab_testing") ||
      !label ||
      correct === undefined ||
      total === undefined ||
      tPercent === undefined ||
      wrong === undefined ||
      tUnanswered === undefined ||
      confidentWrong === undefined ||
      !missedConceptTags ||
      !sampleSizeCaveat
    ) {
      return { ok: false, code: "invalid_packet" };
    }
    topics.push({
      topic,
      label,
      correct,
      total,
      percent: tPercent,
      wrong,
      unanswered: tUnanswered,
      confidentWrong,
      missedConceptTags,
      sampleSizeCaveat,
    });
  }

  const rows: ShareReviewPacket["confidence"]["rows"] = [];
  for (const row of rawPacket.confidence.rows.slice(0, 5)) {
    if (!isRecord(row)) return { ok: false, code: "invalid_packet" };
    if (
      (row.confidence !== 1 && row.confidence !== 2 && row.confidence !== 3) ||
      (row.label !== "Guessing" && row.label !== "Unsure" && row.label !== "Confident") ||
      asFiniteNumber(row.correct) === undefined ||
      asFiniteNumber(row.wrong) === undefined ||
      asFiniteNumber(row.unanswered) === undefined
    ) {
      return { ok: false, code: "invalid_packet" };
    }
    rows.push({
      confidence: row.confidence,
      label: row.label,
      correct: row.correct as number,
      wrong: row.wrong as number,
      unanswered: row.unanswered as number,
    });
  }

  const falseConfidenceCount = asFiniteNumber(rawPacket.confidence.falseConfidenceCount);
  const hiddenStrengthCount = asFiniteNumber(rawPacket.confidence.hiddenStrengthCount);
  const knownGapCount = asFiniteNumber(rawPacket.confidence.knownGapCount);
  if (
    falseConfidenceCount === undefined ||
    hiddenStrengthCount === undefined ||
    knownGapCount === undefined
  ) {
    return { ok: false, code: "invalid_packet" };
  }

  const rawTiming = rawPacket.timing;
  let timing: ShareReviewPacket["timing"];
  if (detailPreset === "senior_brief" && isRecord(rawTiming) && rawTiming.hasTiming === true) {
    timing = rawTiming as ShareReviewPacket["timing"];
  }

  const minimizedPacket: ShareReviewPacket = {
    version: 1,
    createdAt,
    appName: rawPacket.appName,
    detailPreset,
    candidateContext: {
      identityMode: ctx.identityMode === "display_label" ? "display_label" : "anonymous",
      displayLabel,
      targetRoleOrAssessment,
      feedbackRequest,
      testConditions,
      ...(asString(ctx.deadline, 120) ? { deadline: asString(ctx.deadline, 120) } : {}),
      ...(asString(ctx.targetCompanyOrProductArea, 200)
        ? { targetCompanyOrProductArea: asString(ctx.targetCompanyOrProductArea, 200) }
        : {}),
      ...(asString(ctx.selfAssessment, 600)
        ? { selfAssessment: asString(ctx.selfAssessment, 600) }
        : {}),
      ...(asString(ctx.seniorQuestion, 600)
        ? { seniorQuestion: asString(ctx.seniorQuestion, 600) }
        : {}),
    },
    attempt: {
      mode,
      feedbackMode,
      ...(typeof rawAttempt.topicFilter === "string"
        ? { topicFilter: rawAttempt.topicFilter as ShareReviewPacket["attempt"]["topicFilter"] }
        : {}),
      startedAt,
      submittedAt,
      durationSeconds,
      ...(asFiniteNumber(rawAttempt.timeLimitSeconds) !== undefined
        ? { timeLimitSeconds: asFiniteNumber(rawAttempt.timeLimitSeconds) }
        : {}),
      totalQuestions,
      answeredCount,
      unansweredCount,
      autoSubmitted,
    },
    score: {
      correctCount,
      totalCount: scoreTotalCount,
      percent,
      wrongCount,
      unansweredCount: scoreUnansweredCount,
      highConfidenceWrongCount,
      ...(typeof rawScore.weakestTopic === "string"
        ? { weakestTopic: rawScore.weakestTopic as ShareReviewPacket["score"]["weakestTopic"] }
        : {}),
      ...(asString(rawScore.weakestTopicLabel, 120)
        ? { weakestTopicLabel: asString(rawScore.weakestTopicLabel, 120) }
        : {}),
    },
    topics,
    confidence: {
      rows,
      falseConfidenceCount,
      hiddenStrengthCount,
      knownGapCount,
    },
    ...(timing ? { timing } : {}),
    priorityMistakes: minimizedMistakes,
    correctSummary: {
      count: correctSummaryCount,
      lowConfidenceCorrectCount,
      conceptTags: correctTags,
    },
    nextPlan: {
      weakestDrill,
      reviewFocus,
      frameworkRefresh,
      nextMock,
    },
    reviewerPrompts,
    caveats,
  };

  return {
    ok: true,
    packet: minimizedPacket,
    detailPreset,
    ttlDays,
  };
}
