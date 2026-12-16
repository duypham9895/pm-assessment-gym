import { APP_NAME, isSupportedAppName, type SupportedAppName } from "./branding";
import { formatLocaleDateTime, formatLocaleDuration } from "./i18n/format";
import type { Locale } from "./i18n/types";
import {
  getConfidenceName,
  getDifficultyLabel,
  getFeedbackModeLabel,
  getModeLabel,
  getPriorityReasonLabel,
  getTestConditionOptions,
  getTopicLabel,
  localizeShareReportStrings,
} from "./i18n/ui";
import { TOPIC_ORDER } from "./questions";
import { buildTimingSummary, type TimingSummary } from "./questionTiming";
import type {
  ChoiceId,
  Confidence,
  Question,
  QuestionReview,
  QuestionTimingMap,
  SessionMode,
  Topic,
  Attempt,
} from "./types";

export type ShareDetailPreset = "senior_brief" | "safe_summary";

export type ShareCandidateContext = {
  identityMode: "anonymous" | "display_label";
  displayLabel?: string;
  targetRoleOrAssessment: string;
  feedbackRequest: string;
  testConditions:
    | "timed_uninterrupted"
    | "timed_interrupted"
    | "untimed_or_paused"
    | "practice_learning";
  deadline?: string;
  targetCompanyOrProductArea?: string;
  selfAssessment?: string;
  seniorQuestion?: string;
};

export type ShareReportOptions = {
  detailPreset: ShareDetailPreset;
};

export type ShareReviewPacket = {
  version: 1;
  createdAt: string;
  appName: SupportedAppName;
  detailPreset: ShareDetailPreset;
  candidateContext: ShareCandidateContext & { displayLabel: string };
  attempt: {
    mode: SessionMode;
    feedbackMode: "exam" | "practice";
    topicFilter?: Topic;
    startedAt: string;
    submittedAt: string;
    durationSeconds: number;
    timeLimitSeconds?: number;
    totalQuestions: number;
    answeredCount: number;
    unansweredCount: number;
    autoSubmitted: boolean;
  };
  score: {
    correctCount: number;
    totalCount: number;
    percent: number;
    wrongCount: number;
    unansweredCount: number;
    highConfidenceWrongCount: number;
    weakestTopic?: Topic;
    weakestTopicLabel?: string;
  };
  topics: ShareTopicDiagnostic[];
  confidence: ShareConfidenceDiagnostic;
  timing?: TimingSummary;
  priorityMistakes: ShareMistakeEvidence[];
  correctSummary: ShareCorrectSummary;
  nextPlan: ShareNextPlan;
  reviewerPrompts: string[];
  caveats: string[];
};

export type ShareTopicDiagnostic = {
  topic: Topic;
  label: string;
  correct: number;
  total: number;
  percent: number;
  wrong: number;
  unanswered: number;
  confidentWrong: number;
  missedConceptTags: string[];
  sampleSizeCaveat: string;
};

export type ShareConfidenceDiagnostic = {
  rows: Array<{
    confidence: Confidence;
    label: "Guessing" | "Unsure" | "Confident";
    correct: number;
    wrong: number;
    unanswered: number;
  }>;
  falseConfidenceCount: number;
  hiddenStrengthCount: number;
  knownGapCount: number;
};

export type ShareMistakeEvidence = {
  questionId: string;
  attemptQuestionNumber: number;
  topic: Topic;
  topicLabel: string;
  difficulty: Question["difficulty"];
  conceptTags: string[];
  estimatedSeconds: number;
  confidence?: Confidence;
  prompt?: string;
  chosenChoiceId?: ChoiceId;
  chosenChoiceText?: string;
  correctChoiceId?: ChoiceId;
  correctChoiceText?: string;
  explanation?: string;
  allChoices?: Array<{ id: ChoiceId; text: string }>;
  priorityReason: "confident_wrong" | "unanswered" | "wrong";
  timingSeconds?: number;
  answerChangeCount?: number;
};

export type ShareCorrectSummary = {
  count: number;
  lowConfidenceCorrectCount: number;
  conceptTags: string[];
};

export type ShareNextPlan = {
  weakestDrill: string;
  reviewFocus: string;
  frameworkRefresh: string;
  nextMock: string;
};

export type ParseShareReviewPacketResult =
  | { ok: true; packet: ShareReviewPacket }
  | { ok: false; message: string };

function testConditionLabel(
  condition: ShareCandidateContext["testConditions"],
  locale: Locale
): string {
  return (
    getTestConditionOptions(locale).find((opt) => opt.value === condition)?.label ?? condition
  );
}

function confidenceText(confidence: Confidence) {
  if (confidence === 1) return "Guessing" as const;
  if (confidence === 3) return "Confident" as const;
  return "Unsure" as const;
}

export function getDefaultShareContext(
  attempt: Attempt,
  locale: Locale = "en"
): ShareCandidateContext {
  const copy = localizeShareReportStrings(locale);
  return {
    identityMode: "anonymous",
    displayLabel: "",
    targetRoleOrAssessment: copy.defaultTarget,
    feedbackRequest: copy.defaultFeedbackRequest,
    testConditions:
      attempt.feedbackMode === "practice" ? "practice_learning" : "timed_uninterrupted",
    deadline: "",
    targetCompanyOrProductArea: "",
    selfAssessment: "",
    seniorQuestion: "",
  };
}

function getChoiceText(question: Question, choiceId?: ChoiceId) {
  if (!choiceId) return undefined;
  return question.choices.find((choice) => choice.id === choiceId)?.text;
}

function uniqueByFrequency(tags: string[]) {
  const counts = new Map<string, number>();
  for (const tag of tags) {
    counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);
}

function getTimeLimit(attempt: Attempt) {
  return attempt.timeLimitSeconds ?? (attempt.mode === "full_mock" ? 30 * 60 : attempt.questionIds.length * 90);
}

function buildTopicDiagnostics(
  reviews: QuestionReview[],
  attempt: Attempt,
  locale: Locale
) {
  const copy = localizeShareReportStrings(locale);
  return TOPIC_ORDER.flatMap((topic) => {
    const topicReviews = reviews.filter((review) => review.topic === topic);
    const score = attempt.score.topicBreakdown[topic];
    if (!score || topicReviews.length === 0) return [];

    const wrongReviews = topicReviews.filter((review) => !review.isCorrect);
    const unanswered = wrongReviews.filter((review) => !review.chosenChoiceId).length;
    const missedConceptTags = uniqueByFrequency(
      wrongReviews.flatMap((review) => review.conceptTags)
    ).slice(0, 5);

    return [
      {
        topic,
        label: getTopicLabel(topic, locale),
        correct: score.correct,
        total: score.total,
        percent: score.percent,
        wrong: score.total - score.correct,
        unanswered,
        confidentWrong: wrongReviews.filter((review) => review.confidence === 3).length,
        missedConceptTags,
        sampleSizeCaveat:
          attempt.mode === "full_mock"
            ? copy.topicCaveatMock(score.total)
            : copy.topicCaveatDrill(score.total),
      },
    ];
  });
}

function buildConfidenceDiagnostic(reviews: QuestionReview[]): ShareConfidenceDiagnostic {
  const rows = ([1, 2, 3] as Confidence[]).map((confidence) => {
    const matching = reviews.filter((review) => (review.confidence ?? 2) === confidence);
    return {
      confidence,
      label: confidenceText(confidence),
      correct: matching.filter((review) => review.isCorrect).length,
      wrong: matching.filter((review) => !review.isCorrect && review.chosenChoiceId).length,
      unanswered: matching.filter((review) => !review.chosenChoiceId).length,
    };
  });

  return {
    rows,
    falseConfidenceCount: reviews.filter(
      (review) => review.confidence === 3 && !review.isCorrect && review.chosenChoiceId
    ).length,
    hiddenStrengthCount: reviews.filter(
      (review) => review.isCorrect && (review.confidence === 1 || review.confidence === 2)
    ).length,
    knownGapCount: reviews.filter(
      (review) => !review.isCorrect && review.chosenChoiceId && review.confidence !== 3
    ).length,
  };
}

function priorityReason(review: QuestionReview): ShareMistakeEvidence["priorityReason"] {
  if (!review.chosenChoiceId) return "unanswered";
  return review.confidence === 3 ? "confident_wrong" : "wrong";
}

function priorityRank(reason: ShareMistakeEvidence["priorityReason"]) {
  if (reason === "confident_wrong") return 0;
  if (reason === "unanswered") return 1;
  return 2;
}

function buildPriorityMistakes({
  reviews,
  questions,
  questionTimings,
  weakestTopic,
  detailPreset,
  locale,
}: {
  reviews: QuestionReview[];
  questions: Question[];
  questionTimings?: QuestionTimingMap;
  weakestTopic?: Topic;
  detailPreset: ShareDetailPreset;
  locale: Locale;
}): ShareMistakeEvidence[] {
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const indexById = new Map(questions.map((question, index) => [question.id, index + 1]));
  const includeDetails = detailPreset === "senior_brief";

  return reviews
    .filter((review) => !review.isCorrect)
    .flatMap((review): ShareMistakeEvidence[] => {
      const question = questionById.get(review.questionId);
      if (!question) return [];
      const reason = priorityReason(review);
      const timing = questionTimings?.[review.questionId];
      const mistake: ShareMistakeEvidence = {
        questionId: review.questionId,
        attemptQuestionNumber: indexById.get(review.questionId) ?? 0,
        topic: review.topic,
        topicLabel: getTopicLabel(review.topic, locale),
        difficulty: question.difficulty,
        conceptTags: review.conceptTags,
        estimatedSeconds: question.estimatedSeconds,
        confidence: review.confidence,
        ...(includeDetails
          ? {
              prompt: review.prompt,
              chosenChoiceId: review.chosenChoiceId,
              chosenChoiceText: getChoiceText(question, review.chosenChoiceId),
              correctChoiceId: review.correctChoiceId,
              correctChoiceText: getChoiceText(question, review.correctChoiceId),
              explanation: review.explanation,
              allChoices: question.choices,
            }
          : {}),
        priorityReason: reason,
        timingSeconds: timing?.totalVisibleSeconds,
        answerChangeCount: timing?.answerChangeCount,
      };
      return [mistake];
    })
    .sort((a, b) => {
      const rankDelta = priorityRank(a.priorityReason) - priorityRank(b.priorityReason);
      if (rankDelta !== 0) return rankDelta;
      if (a.topic === weakestTopic && b.topic !== weakestTopic) return -1;
      if (a.topic !== weakestTopic && b.topic === weakestTopic) return 1;
      return (b.confidence ?? 0) - (a.confidence ?? 0) || a.attemptQuestionNumber - b.attemptQuestionNumber;
    });
}

function buildNextPlan(
  attempt: Attempt,
  topics: ShareTopicDiagnostic[],
  locale: Locale
): ShareNextPlan {
  const copy = localizeShareReportStrings(locale);
  const weakestLabel = attempt.score.weakestTopic
    ? getTopicLabel(attempt.score.weakestTopic, locale)
    : copy.weakestTopicFallback;
  const topMissedTags = uniqueByFrequency(
    topics.flatMap((topic) => topic.missedConceptTags)
  ).slice(0, 2);

  return {
    weakestDrill: attempt.score.weakestTopic
      ? copy.weakestDrill(weakestLabel)
      : copy.holdBaselineDrill,
    reviewFocus: topMissedTags.length
      ? copy.reviewFocusWithTags(topMissedTags)
      : copy.reviewFocusFallback,
    frameworkRefresh: copy.frameworkRefresh(weakestLabel),
    nextMock: copy.nextMock,
  };
}

export function buildShareReviewPacket({
  attempt,
  questions,
  reviews,
  context,
  options,
  createdAt = new Date().toISOString(),
  locale = "en",
}: {
  attempt: Attempt;
  questions: Question[];
  reviews: QuestionReview[];
  context: ShareCandidateContext;
  options: ShareReportOptions;
  createdAt?: string;
  locale?: Locale;
}): ShareReviewPacket {
  const copy = localizeShareReportStrings(locale);
  const answeredCount = reviews.filter((review) => review.chosenChoiceId).length;
  const unansweredCount = reviews.length - answeredCount;
  const timeLimitSeconds = getTimeLimit(attempt);
  const topics = buildTopicDiagnostics(reviews, attempt, locale);
  const confidence = buildConfidenceDiagnostic(reviews);
  const displayLabel =
    context.identityMode === "display_label" && context.displayLabel?.trim()
      ? context.displayLabel.trim()
      : copy.anonymous;
  const timing = buildTimingSummary({
    questions,
    reviews,
    questionTimings: attempt.questionTimings,
    durationSeconds: attempt.durationSeconds,
    timeLimitSeconds,
    locale,
  });

  const correctReviews = reviews.filter((review) => review.isCorrect);
  const correctSummary = {
    count: correctReviews.length,
    lowConfidenceCorrectCount: correctReviews.filter(
      (review) => review.confidence === 1 || review.confidence === 2
    ).length,
    conceptTags: uniqueByFrequency(correctReviews.flatMap((review) => review.conceptTags)).slice(
      0,
      8
    ),
  };
  const nextPlan = buildNextPlan(attempt, topics, locale);
  const caveats = [
    copy.caveatNotHiring,
    copy.caveatSmallSample,
    ...(attempt.feedbackMode === "practice" ? [copy.caveatPracticeMode] : []),
    options.detailPreset === "senior_brief" ? copy.caveatSeniorBrief : copy.caveatSafeSummary,
    timing.pacingCaveat,
  ];

  return {
    version: 1,
    createdAt,
    appName: APP_NAME,
    detailPreset: options.detailPreset,
    candidateContext: {
      ...context,
      displayLabel,
    },
    attempt: {
      mode: attempt.mode,
      feedbackMode: attempt.feedbackMode,
      topicFilter: attempt.topicFilter,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
      durationSeconds: attempt.durationSeconds,
      timeLimitSeconds,
      totalQuestions: attempt.score.totalCount,
      answeredCount,
      unansweredCount,
      autoSubmitted: Boolean(timeLimitSeconds && attempt.durationSeconds >= timeLimitSeconds),
    },
    score: {
      correctCount: attempt.score.correctCount,
      totalCount: attempt.score.totalCount,
      percent: attempt.score.percent,
      wrongCount: attempt.score.totalCount - attempt.score.correctCount,
      unansweredCount,
      highConfidenceWrongCount: confidence.falseConfidenceCount,
      weakestTopic: attempt.score.weakestTopic,
      weakestTopicLabel: attempt.score.weakestTopic
        ? getTopicLabel(attempt.score.weakestTopic, locale)
        : undefined,
    },
    topics,
    confidence,
    timing: timing.hasTiming ? timing : undefined,
    priorityMistakes: buildPriorityMistakes({
      reviews,
      questions,
      questionTimings: attempt.questionTimings,
      weakestTopic: attempt.score.weakestTopic,
      detailPreset: options.detailPreset,
      locale,
    }),
    correctSummary,
    nextPlan,
    reviewerPrompts: copy.reviewerPrompts,
    caveats,
  };
}

function escapeTableCell(value: string) {
  return value.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function listItem(label: string, value?: string) {
  return value?.trim() ? `- ${label}: ${value.trim()}` : undefined;
}

function renderTimingMarkdown(timing: TimingSummary | undefined, locale: Locale) {
  if (!timing) return "";
  const copy = localizeShareReportStrings(locale);
  const isVi = locale === "vi";

  const slowest = timing.slowestMisses.length
    ? timing.slowestMisses
        .map((item) =>
          isVi
            ? `- Câu ${item.attemptQuestionNumber} ${item.topicLabel}: xem ${formatLocaleDuration(
                item.totalVisibleSeconds,
                "vi"
              )}, ${item.answerChangeCount} lần đổi đáp án`
            : `- Q${item.attemptQuestionNumber} ${item.topicLabel}: ${formatLocaleDuration(
                item.totalVisibleSeconds,
                "en"
              )} visible, ${item.answerChangeCount} answer change${
                item.answerChangeCount === 1 ? "" : "s"
              }`
        )
        .join("\n")
    : isVi
      ? "- Không ghi nhận tín hiệu kẹt giờ ở câu sai."
      : "- No missed-question timing signal.";
  const overInvested = timing.overInvestedQuestions.length
    ? timing.overInvestedQuestions
        .map((item) =>
          isVi
            ? `- Câu ${item.attemptQuestionNumber} ${item.topicLabel}: ${formatLocaleDuration(
                item.totalVisibleSeconds,
                "vi"
              )} so với mục tiêu ${item.estimatedSeconds} giây`
            : `- Q${item.attemptQuestionNumber} ${item.topicLabel}: ${formatLocaleDuration(
                item.totalVisibleSeconds,
                "en"
              )} vs ${item.estimatedSeconds}s target`
        )
        .join("\n")
    : isVi
      ? "- Không có câu nào vượt ngưỡng thời gian mục tiêu."
      : "- No major over-invested questions.";

  return `## ${copy.timingHeading}
- ${
    isVi ? "Tín hiệu hết giờ khi chưa xong" : "Unanswered/time-expired signal"
  }: ${
    timing.unansweredTimeExpired
      ? isVi
        ? "Hết giờ khi vẫn còn câu chưa trả lời"
        : "Time expired with unanswered questions"
      : isVi
        ? "Không có câu bỏ trống do hết giờ"
        : "No time-expired unanswered signal"
  }
- ${isVi ? "Lưu ý nhịp độ" : "Pacing caveat"}: ${timing.pacingCaveat}

### ${copy.slowestMissedHeading}
${slowest}

### ${copy.overInvestedHeading}
${overInvested}
`;
}

export function renderShareReviewMarkdown(
  packet: ShareReviewPacket,
  locale: Locale = "en"
): string {
  const copy = localizeShareReportStrings(locale);
  const isVi = locale === "vi";
  const detailLabel =
    packet.detailPreset === "senior_brief"
      ? isVi
        ? "Bản đầy đủ cho Mentor"
        : "Senior Brief"
      : isVi
        ? "Tóm tắt an toàn"
        : "Safe Summary";
  const topTags = packet.topics.flatMap((topic) => topic.missedConceptTags).slice(0, 5);
  const topicRows = packet.topics
    .map(
      (topic) =>
        `| ${escapeTableCell(getTopicLabel(topic.topic, locale))} | ${topic.correct} | ${topic.total} | ${topic.percent}% | ${topic.confidentWrong} | ${escapeTableCell(
          topic.missedConceptTags.join(", ") || copy.none
        )} |`
    )
    .join("\n");
  const confidenceRows = packet.confidence.rows
    .map(
      (row) =>
        `| ${getConfidenceName(row.confidence, locale)} | ${row.correct} | ${row.wrong} | ${row.unanswered} |`
    )
    .join("\n");
  const mistakes = packet.priorityMistakes.length
    ? packet.priorityMistakes
        .map((mistake, index) => {
          const lines = [
            `### ${index + 1}. ${isVi ? "Câu " : "Q"}${mistake.attemptQuestionNumber} ${getTopicLabel(
              mistake.topic,
              locale
            )} - ${getPriorityReasonLabel(mistake.priorityReason, locale)}`,
            `- ${isVi ? "Độ khó" : "Difficulty"}: ${getDifficultyLabel(mistake.difficulty, locale)}`,
            `- ${isVi ? "Thẻ" : "Tags"}: ${mistake.conceptTags.join(", ") || copy.none}`,
            `- ${isVi ? "Mức tự tin" : "Confidence"}: ${
              mistake.confidence
                ? getConfidenceName(mistake.confidence, locale)
                : copy.unanswered
            }`,
            mistake.timingSeconds !== undefined
              ? isVi
                ? `- Thời gian xem: ${formatLocaleDuration(mistake.timingSeconds, "vi")}, ${mistake.answerChangeCount ?? 0} lần đổi đáp án`
                : `- Timing: ${formatLocaleDuration(mistake.timingSeconds, "en")} visible, ${mistake.answerChangeCount ?? 0} answer changes`
              : undefined,
            mistake.prompt ? `- ${isVi ? "Đề bài" : "Prompt"}: ${mistake.prompt}` : undefined,
            mistake.chosenChoiceId
              ? `- ${isVi ? "Đáp án đã chọn" : "My answer"}: ${mistake.chosenChoiceId}. ${mistake.chosenChoiceText ?? copy.omitted}`
              : `- ${isVi ? "Đáp án đã chọn" : "My answer"}: ${copy.unanswered}`,
            mistake.correctChoiceId
              ? `- ${isVi ? "Đáp án đúng" : "Correct answer"}: ${mistake.correctChoiceId}. ${mistake.correctChoiceText ?? copy.omitted}`
              : undefined,
            mistake.explanation
              ? `- ${isVi ? "Giải thích" : "Explanation"}: ${mistake.explanation}`
              : undefined,
            `- ${isVi ? "Ghi chú góp ý từ mentor" : "Senior feedback notes"}:`,
          ].filter(Boolean);
          return lines.join("\n");
        })
        .join("\n\n")
    : isVi
      ? "Không có câu sai ưu tiên trong lượt làm bài này."
      : "No priority mistakes in this attempt.";

  const contextLines = [
    listItem(isVi ? "Ứng viên" : "Candidate", packet.candidateContext.displayLabel),
    listItem(isVi ? "Mục tiêu" : "Target", packet.candidateContext.targetRoleOrAssessment),
    listItem(isVi ? "Yêu cầu góp ý" : "Feedback request", packet.candidateContext.feedbackRequest),
    listItem(
      isVi ? "Điều kiện làm bài" : "Test conditions",
      testConditionLabel(packet.candidateContext.testConditions, locale)
    ),
    listItem(isVi ? "Hạn chót" : "Deadline", packet.candidateContext.deadline),
    listItem(
      isVi ? "Công ty / mảng mục tiêu" : "Target company / product area",
      packet.candidateContext.targetCompanyOrProductArea
    ),
    listItem(isVi ? "Tự đánh giá" : "Self-assessment", packet.candidateContext.selfAssessment),
    listItem(
      isVi ? "Câu hỏi riêng cho mentor" : "Specific senior question",
      packet.candidateContext.seniorQuestion
    ),
  ]
    .filter(Boolean)
    .join("\n");

  const modeDisplay = getModeLabel(packet.attempt.mode, locale);
  const feedbackDisplay = getFeedbackModeLabel(packet.attempt.feedbackMode, locale);
  const topicFilterSuffix = packet.attempt.topicFilter
    ? ` - ${getTopicLabel(packet.attempt.topicFilter, locale)}`
    : "";
  const weakestDisplay = packet.attempt.mode === "full_mock" || packet.score.weakestTopic
    ? packet.score.weakestTopic
      ? getTopicLabel(packet.score.weakestTopic, locale)
      : packet.score.weakestTopicLabel ?? copy.none
    : copy.none;

  return `# ${copy.packetHeading}

${copy.detailPresetLine}: ${detailLabel}

## ${copy.candidateContextHeading}
${contextLines}

## ${copy.attemptSummaryHeading}
- ${isVi ? "Chế độ" : "Mode"}: ${modeDisplay}${topicFilterSuffix}
- ${isVi ? "Hiển thị đáp án" : "Feedback mode"}: ${feedbackDisplay}
- ${isVi ? "Bắt đầu" : "Started"}: ${formatLocaleDateTime(packet.attempt.startedAt, locale)}
- ${isVi ? "Nộp bài" : "Submitted"}: ${formatLocaleDateTime(packet.attempt.submittedAt, locale)}
- ${isVi ? "Thời lượng" : "Duration"}: ${formatLocaleDuration(packet.attempt.durationSeconds, locale)} / ${formatLocaleDuration(packet.attempt.timeLimitSeconds ?? packet.attempt.durationSeconds, locale)}
- ${isVi ? "Số câu" : "Questions"}: ${packet.attempt.totalQuestions} ${isVi ? "tổng" : "total"}, ${packet.attempt.answeredCount} ${isVi ? "đã trả lời" : "answered"}, ${packet.attempt.unansweredCount} ${isVi ? "bỏ trống" : "unanswered"}
- ${isVi ? "Điểm số" : "Score"}: ${packet.score.correctCount}/${packet.score.totalCount} (${packet.score.percent}%)
- ${isVi ? "Chủ đề yếu nhất" : "Weakest topic"}: ${weakestDisplay}
- ${isVi ? "Tự nộp khi hết giờ" : "Auto-submitted at timer zero"}: ${packet.attempt.autoSubmitted ? copy.yes : copy.no}

## ${copy.seniorTriageHeading}
- ${isVi ? "Tín hiệu rủi ro cao nhất" : "Highest-risk signal"}: ${
    isVi
      ? `${packet.score.highConfidenceWrongCount} câu tự tin nhưng sai`
      : `${packet.score.highConfidenceWrongCount} confident wrong answer${packet.score.highConfidenceWrongCount === 1 ? "" : "s"}`
  }
- ${isVi ? "Rủi ro chủ đề chính" : "Main topic risk"}: ${
    packet.score.weakestTopic
      ? getTopicLabel(packet.score.weakestTopic, locale)
      : packet.score.weakestTopicLabel ?? (isVi ? "Chưa nổi bật chủ đề yếu nào" : "No weak topic stood out")
  }
- ${isVi ? "Nhóm khái niệm chính bỏ sót" : "Main concept tags"}: ${
    topTags.length ? topTags.join(", ") : isVi ? "Chưa lặp lại thẻ nào" : "No repeated missed tags"
  }
- ${isVi ? "Đề xuất bước kế tiếp" : "Suggested next action"}: ${packet.nextPlan.weakestDrill}

## ${copy.topicBreakdownHeading}
| ${isVi ? "Chủ đề" : "Topic"} | ${isVi ? "Đúng" : "Correct"} | ${isVi ? "Tổng" : "Total"} | ${isVi ? "Tỷ lệ" : "Percent"} | ${isVi ? "Tự tin sai" : "Confident wrong"} | ${isVi ? "Thẻ bỏ sót" : "Missed tags"} |
| --- | ---: | ---: | ---: | ---: | --- |
${topicRows}

## ${copy.confidenceHeading}
| ${isVi ? "Độ tự tin" : "Confidence"} | ${isVi ? "Đúng" : "Correct"} | ${isVi ? "Sai" : "Wrong"} | ${isVi ? "Bỏ trống" : "Unanswered"} |
| --- | ---: | ---: | ---: |
${confidenceRows}

${renderTimingMarkdown(packet.timing, locale)}
## ${copy.priorityMistakesHeading}

${mistakes}

## ${copy.correctSummaryHeading}
- ${isVi ? "Số câu đúng" : "Correct answers"}: ${packet.correctSummary.count}
- ${isVi ? "Số câu đúng ở mức tự tin thấp" : "Low-confidence correct answers"}: ${packet.correctSummary.lowConfidenceCorrectCount}
- ${isVi ? "Thẻ của các câu đúng" : "Correct-answer tags"}: ${packet.correctSummary.conceptTags.join(", ") || copy.none}

## ${copy.nextPlanHeading}
- ${packet.nextPlan.weakestDrill}
- ${packet.nextPlan.reviewFocus}
- ${packet.nextPlan.frameworkRefresh}
- ${packet.nextPlan.nextMock}

## ${copy.reviewerPromptsHeading}
${packet.reviewerPrompts.map((prompt) => `- ${prompt}`).join("\n")}

## ${copy.caveatsHeading}
${packet.caveats.map((caveat) => `- ${caveat}`).join("\n")}

## ${copy.appImportHeading}
\`\`\`json
${JSON.stringify(packet, null, 2)}
\`\`\`
`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isShareReviewPacket(value: unknown): value is ShareReviewPacket {
  return (
    isRecord(value) &&
    value.version === 1 &&
    isSupportedAppName(value.appName) &&
    isRecord(value.candidateContext) &&
    isRecord(value.attempt) &&
    isRecord(value.score) &&
    Array.isArray(value.topics) &&
    Array.isArray(value.priorityMistakes) &&
    Array.isArray(value.reviewerPrompts) &&
    Array.isArray(value.caveats)
  );
}

function tryParsePacket(raw: string): ShareReviewPacket | null {
  try {
    const parsed = JSON.parse(raw);
    return isShareReviewPacket(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function parseShareReviewPacketText(text: string): ParseShareReviewPacketResult {
  const trimmed = text.trim();
  const direct = tryParsePacket(trimmed);
  if (direct) return { ok: true, packet: direct };

  const jsonBlocks = [...trimmed.matchAll(/```json\s*([\s\S]*?)```/gi)].map((match) =>
    match[1].trim()
  );
  for (const block of jsonBlocks.reverse()) {
    const parsed = tryParsePacket(block);
    if (parsed) return { ok: true, packet: parsed };
  }

  return {
    ok: false,
    message: `This review packet could not be read. Paste Markdown or JSON generated by ${APP_NAME}.`,
  };
}
