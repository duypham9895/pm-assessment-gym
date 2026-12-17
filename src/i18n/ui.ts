import type { AppRoute } from "../routes";
import { APP_NAME, APP_TAGLINE } from "../branding";
import type { TimingSummary } from "../questionTiming";
import type {
  ShareCandidateContext,
  ShareMistakeEvidence,
} from "../shareReport";
import type { ShortcutDefinition } from "../shortcuts";
import type {
  ChoiceId,
  Confidence,
  FeedbackMode,
  Question,
  SessionMode,
  Topic,
} from "../types";
import { formatLocaleDuration } from "./format";
import type { Locale } from "./types";

export const APP_TAGLINE_VI =
  "Luyện đề bấm giờ, giải case thanh toán, vá lỗ hổng kiến thức và ôn khung tư duy cho bài đánh giá PM";

export function getAppTagline(locale: Locale): string {
  return locale === "vi" ? APP_TAGLINE_VI : APP_TAGLINE;
}

export const TOPIC_LABELS_VI: Record<Topic, string> = {
  product_analytics: "Phân tích Sản phẩm",
  data_literacy: "Tư duy Dữ liệu",
  chart_interpretation: "Đọc hiểu Biểu đồ",
  inductive_reasoning: "Suy luận Quy nạp",
  data_interpretation: "Diễn giải Số liệu",
  ab_testing: "Kiểm định A/B",
};

export const TOPIC_LABELS_EN: Record<Topic, string> = {
  product_analytics: "Product Analytics",
  data_literacy: "Data Literacy",
  chart_interpretation: "Chart Interpretation",
  inductive_reasoning: "Inductive Reasoning",
  data_interpretation: "Data Interpretation",
  ab_testing: "A/B Testing",
};

export function getTopicLabel(topic: Topic, locale: Locale): string {
  return locale === "vi" ? TOPIC_LABELS_VI[topic] : TOPIC_LABELS_EN[topic];
}

export function getModeLabel(mode: SessionMode, locale: Locale): string {
  if (locale === "vi") {
    return mode === "full_mock" ? "Đề thi tổng hợp" : "Luyện theo chủ đề";
  }
  return mode === "full_mock" ? "Full Mock" : "Topic Drill";
}

export function getFeedbackModeLabel(mode: FeedbackMode, locale: Locale): string {
  if (locale === "vi") {
    return mode === "exam" ? "Thi bấm giờ" : "Luyện tập";
  }
  return mode === "exam" ? "Exam" : "Practice";
}

export function getDifficultyLabel(
  difficulty: Question["difficulty"],
  locale: Locale
): string {
  if (locale === "vi") {
    if (difficulty === "easy") return "Dễ";
    if (difficulty === "hard") return "Khó";
    return "Trung bình";
  }
  return difficulty[0].toUpperCase() + difficulty.slice(1);
}

export function getConfidenceLabel(confidence: Confidence | undefined, locale: Locale): string {
  if (locale === "vi") {
    if (confidence === 1) return "1 Đoán mò";
    if (confidence === 3) return "3 Chắc chắn";
    return "2 Phân vân";
  }
  if (confidence === 1) return "1 Guessing";
  if (confidence === 3) return "3 Confident";
  return "2 Unsure";
}

export function getConfidenceName(confidence: Confidence, locale: Locale): string {
  if (locale === "vi") {
    if (confidence === 1) return "Đoán mò";
    if (confidence === 3) return "Chắc chắn";
    return "Phân vân";
  }
  if (confidence === 1) return "Guessing";
  if (confidence === 3) return "Confident";
  return "Unsure";
}

export function getFrameworkCue(topic: Topic | undefined, locale: Locale): string {
  if (locale === "vi") {
    const cues: Record<Topic, string> = {
      product_analytics: "Cây chỉ số (Metric Trees)",
      data_literacy: "Tỷ lệ nền (Base Rates)",
      chart_interpretation: "Đọc hiểu Biểu đồ",
      inductive_reasoning: "Độ mạnh bằng chứng",
      data_interpretation: "Nghịch lý Simpson",
      ab_testing: "Kiểm định A/B",
    };
    return topic ? cues[topic] : "Cây chỉ số (Metric Trees)";
  }
  const cues: Record<Topic, string> = {
    product_analytics: "Metric Trees",
    data_literacy: "Base Rates",
    chart_interpretation: "Chart Reading",
    inductive_reasoning: "Evidence Strength",
    data_interpretation: "Simpson's Paradox",
    ab_testing: "A/B Testing",
  };
  return topic ? cues[topic] : "Metric Trees";
}

export function getShortcutDefinitionsVi(): readonly ShortcutDefinition[] {
  const answers: Array<{ choiceId: ChoiceId; digit: number }> = [
    { choiceId: "A", digit: 1 },
    { choiceId: "B", digit: 2 },
    { choiceId: "C", digit: 3 },
    { choiceId: "D", digit: 4 },
    { choiceId: "E", digit: 5 },
  ];
  return [
    ...answers.map(({ choiceId, digit }) => ({
      id: `answer-${choiceId}`,
      group: "Answers" as const,
      label: `Chọn đáp án ${choiceId}`,
      keys: String(digit),
      description: `Chọn phương án ${choiceId}.`,
      printable: true,
    })),
    {
      id: "confidence-1",
      group: "Confidence",
      label: "Đoán mò",
      keys: "Shift+1",
      description: "Đánh dấu mức độ chắc chắn cho câu hiện tại.",
      printable: true,
    },
    {
      id: "confidence-2",
      group: "Confidence",
      label: "Phân vân",
      keys: "Shift+2",
      description: "Đánh dấu mức độ chắc chắn cho câu hiện tại.",
      printable: true,
    },
    {
      id: "confidence-3",
      group: "Confidence",
      label: "Chắc chắn",
      keys: "Shift+3",
      description: "Đánh dấu mức độ chắc chắn cho câu hiện tại.",
      printable: true,
    },
    {
      id: "answer-previous",
      group: "Move through answers",
      label: "Đáp án trước",
      keys: "ArrowUp",
      description: "Chuyển focus lên phương án phía trên.",
      printable: false,
    },
    {
      id: "answer-next",
      group: "Move through answers",
      label: "Đáp án tiếp",
      keys: "ArrowDown",
      description: "Chuyển focus xuống phương án phía dưới.",
      printable: false,
    },
    {
      id: "question-previous",
      group: "Questions",
      label: "Câu trước",
      keys: "ArrowLeft",
      description: "Quay lại câu hỏi trước đó.",
      printable: false,
    },
    {
      id: "question-next",
      group: "Questions",
      label: "Câu tiếp theo",
      keys: "ArrowRight",
      description: "Đi tới câu hỏi tiếp theo.",
      printable: false,
    },
    {
      id: "next-unanswered",
      group: "Unanswered questions",
      label: "Câu chưa làm tiếp theo",
      keys: "Shift+ArrowRight",
      description: "Nhảy thẳng tới câu chưa trả lời kế tiếp.",
      printable: false,
    },
    {
      id: "help",
      group: "Standard controls",
      label: "Bảng phím tắt",
      keys: "?",
      description: "Mở bảng hướng dẫn phím tắt.",
      printable: true,
    },
  ];
}

export function getShortcutGroupLabel(
  group: ShortcutDefinition["group"],
  locale: Locale
): string {
  if (locale !== "vi") return group;
  const map: Record<ShortcutDefinition["group"], string> = {
    Answers: "Chọn đáp án",
    Confidence: "Mức độ chắc chắn",
    "Move through answers": "Di chuyển giữa các lựa chọn",
    Questions: "Chuyển câu hỏi",
    "Unanswered questions": "Câu chưa làm",
    "Standard controls": "Điều khiển chung",
  };
  return map[group];
}

export function localizeRouteTitle(
  route: AppRoute,
  locale: Locale,
  caseTitle: (caseId: Extract<AppRoute, { kind: "caseDetail" }>["caseId"]) => string
): string {
  if (locale !== "vi") {
    if (route.kind === "home") return APP_NAME;
    if (route.kind === "frameworks") return `Frameworks | ${APP_NAME}`;
    if (route.kind === "sharedReview") return `Shared Review | ${APP_NAME}`;
    if (route.kind === "results") return `Results | ${APP_NAME}`;
    if (route.kind === "caseLibrary") return `Case Interview | ${APP_NAME}`;
    if (route.kind === "caseDetail") {
      return `${caseTitle(route.caseId)} · Case Interview | ${APP_NAME}`;
    }
    const feedbackLabel = route.feedbackMode === "exam" ? "Exam" : "Practice";
    if (route.mode === "full_mock") {
      return `Full Mock - ${feedbackLabel} | ${APP_NAME}`;
    }
    return `${getTopicLabel(route.topic ?? "product_analytics", "en")} Drill - ${feedbackLabel} | ${APP_NAME}`;
  }

  if (route.kind === "home") return APP_NAME;
  if (route.kind === "frameworks") return `Khung tư duy | ${APP_NAME}`;
  if (route.kind === "sharedReview") return `Đọc gói kết quả | ${APP_NAME}`;
  if (route.kind === "results") return `Kết quả | ${APP_NAME}`;
  if (route.kind === "caseLibrary") return `Phỏng vấn Case | ${APP_NAME}`;
  if (route.kind === "caseDetail") {
    return `${caseTitle(route.caseId)} · Phỏng vấn Case | ${APP_NAME}`;
  }
  const feedbackLabel = getFeedbackModeLabel(route.feedbackMode, "vi");
  if (route.mode === "full_mock") {
    return `Đề thi tổng hợp - ${feedbackLabel} | ${APP_NAME}`;
  }
  return `Luyện ${getTopicLabel(route.topic ?? "product_analytics", "vi")} - ${feedbackLabel} | ${APP_NAME}`;
}

export const UI_COPY = {
  en: {
    skipLink: "Skip to main content",
    noQuestionsAlert: "No questions are available for this mode yet.",
    themeLight: "Light theme",
    themeDark: "Dark theme",
    themeLabel: (isLight: boolean) => `Theme: ${isLight ? "Light" : "Dark"}`,
    themeAria: (label: string, next: string) => `${label}. Switch to ${next} theme.`,
    themeTitle: (label: string, next: string) => `${label} - click for ${next}`,
    missingResultTitle: "Result unavailable",
    missingResultBody: "That result is not available on this device. Results are stored locally.",
    missingResultCta: "Back home",
    unknownLinkTitle: "Link unavailable",
    unknownLinkBody: "That link is not available. Choose a practice mode to continue.",
    unknownLinkCta: "Choose practice mode",
    shortcutsTitle: "Keyboard shortcuts",
    shortcutsSubtitle: "Control printable shortcuts without turning off arrow-key navigation.",
    shortcutsControlLabel: "Keyboard shortcuts",
    on: "On",
    off: "Off",
    close: "Close",
    headerReviewPacket: "Review packet",
    headerFrameworks: "Frameworks",
    quickLaunchAria: "Quick launch actions",
    quickBaselineEyebrow: "Diagnose baseline",
    quickBaselineTitle: "Full mock · Exam",
    quickRepairEyebrow: "Repair weakest topic",
    quickRepairEmpty: "Run baseline first",
    quickFrameworksEyebrow: "Recall frameworks",
    quickFrameworksTitle: "Skim decision rules",
    modeLabel: "Mode",
    feedbackLabel: "Feedback",
    topicLabel: "Topic",
    selectedSummaryAria: "Selected session summary",
    fullMockSummaryCopy: (count: number) =>
      `${count} mixed questions, 30 minutes, best for a readiness baseline.`,
    topicDrillSummaryCopy: (topicLabel: string) =>
      `10 focused ${topicLabel} questions with a per-question pace target.`,
    examFeedbackCopy:
      "Exam feedback waits until submit, so the session feels closer to the real assessment.",
    practiceFeedbackCopy:
      "Practice feedback explains each answer immediately, so it is better for learning loops.",
    why21Aria: "Why the full mock uses 21 questions",
    why21Title: "Why 21?",
    why21Body:
      "It is the smallest clean six-skill mix: 4/3/4/3/4/3. Twenty questions underweights one skill, while 30 turns this into a longer endurance mock. Twenty-one keeps the 30-minute baseline focused at about 85 seconds per question.",
    startFullMock: "Start full mock",
    startTopicDrill: "Start topic drill",
    nextBestActionAria: "Recommended next action",
    nextBestActionLabel: "Next best action",
    repairPrefix: "Repair",
    latestScoreCopy: (modeText: string, percent: number) =>
      `Your latest ${modeText.toLowerCase()} scored ${percent}%. Drill the weakest topic while the mistakes are still fresh.`,
    startPracticeDrill: "Start practice drill",
    validatePressureTitle: "Validate with pressure",
    validatePressureBody:
      "No weak topic is standing out from the latest attempt. Run another exam-style mock to check consistency.",
    startExamMock: "Start exam mock",
    setBaselineTitle: "Set your baseline",
    setBaselineBody:
      "Start with a full mock in Exam mode. The result will tell you which topic to drill first.",
    startBaselineMock: "Start baseline mock",
    refreshFrameworks: "Refresh frameworks",
    bankStripAria: "Question bank coverage",
    originalQuestionsLabel: "original questions",
    perTopicLabel: "per topic",
    mockLengthLabel: "mock length",
    drillCapLabel: "drill cap",
    caseHomeHeading: "Case Interview",
    caseHomeActive: (title: string) => `In progress in this tab: ${title}`,
    resumeCaseInterview: "Resume Case Interview",
    latestAttemptsHeading: "Latest Attempts",
    latestAttemptsRecent: (count: number) => `${Math.min(count, 3)} most recent`,
    noHistoryYet: "No history yet",
    latestAttemptsEmptyHeading: "No attempts yet.",
    latestAttemptsEmptyBody:
      "Start with a Full Mock in Exam mode to set your baseline. After submitting, the weakest topic surfaces here so you know what to drill next.",
    weakestCol: "Weakest",
    noneText: "None",
    drillButton: "Drill",
    mockButton: "Mock",
    coverageHeading: "Practice Coverage",
    coverageSubheading: "Balanced across the PM assessment skills",
    howScoringWorksHeading: "How Scoring Works",
    howScoringWorksSubheading: "Score and confidence measure different things",
    scoreGuideTitle: "Score",
    scoreGuideBody:
      "Your score is the number of correct answers divided by the total questions. Unanswered questions count as incorrect.",
    confidenceGuideTitle: "Confidence",
    confidenceGuideBody:
      "Confidence does not change the score. Confident misses rise to the top because they are the easiest mistakes to repeat.",
    weaknessGuideTitle: "Topic weakness",
    weaknessGuideBody:
      "The weakest topic is the area with the most wrong answers, using percentage and question count as tie breakers.",
    answeredProgress: (answered: number, total: number, pct: number) =>
      `${answered}/${total} answered · ${pct}%`,
    timeRemainingAria: (timer: string) => `Time remaining ${timer}`,
    submit: "Submit",
    jumpToQuestionAria: "Jump to question",
    navPillAria: (index: number, state: "current" | "answered" | "unanswered") =>
      `Question ${index}, ${state}`,
    unansweredHeading: (count: number) => `${count} unanswered`,
    unansweredList: (nums: number[]) => `Q${nums.join(", Q")}`,
    goToFirstUnanswered: "Go to first unanswered",
    stayHere: "Stay here",
    submitAnyway: "Submit anyway",
    questionIndexMeta: (current: number, total: number) => `Q${current} / ${total}`,
    estimatedTimeAria: "Estimated time",
    estimatedTimeText: (sec: number) => `${sec}s target`,
    answerChoicesAria: "Answer choices",
    choiceAriaShortcut: (id: ChoiceId, index: number, text: string) =>
      `Choice ${id}. Select answer ${id}. Keyboard shortcut ${index}. ${text}`,
    choiceAriaPlain: (id: ChoiceId, text: string) => `Choice ${id}: ${text}`,
    correct: "Correct",
    incorrect: "Incorrect",
    correctAnswerPrefix: "Correct answer",
    unansweredText: "Unanswered",
    unknownChoiceText: "Unknown choice",
    shortcutsButton: "Shortcuts",
    showShortcutsAria: "Show keyboard shortcuts.",
    keyboardTipBody:
      "Use 1-5 to answer, Shift+1-3 for confidence, and arrows to move between questions.",
    gotIt: "Got it",
    confidenceHeading: "Confidence",
    confidenceRatingAria: "Confidence rating",
    confidenceAriaShortcut: (label: string, keys: string) =>
      `Set confidence to ${label}. Keyboard shortcut ${keys}.`,
    confidenceAriaPlain: (label: string) => `Set confidence to ${label}.`,
    previous: "Previous",
    previousAria: "Go to previous question. Keyboard shortcut Left Arrow.",
    nextUnanswered: "Next unanswered",
    nextUnansweredAria: "Jump to next unanswered question. Keyboard shortcut Shift Right Arrow.",
    allAnswered: "All answered",
    next: "Next",
    nextAria: "Go to next question. Keyboard shortcut Right Arrow.",
    resultsTitle: "Results",
    scoreLabel: "Score",
    weakestTopicLabel: "Weakest topic",
    wrongCountText: (count: number) => `${count} wrong`,
    next10Title: "Next 10 Minutes",
    next10FixRisk: "Fix risk, then drill",
    next10ProtectBaseline: "Protect the baseline",
    confidenceSummaryAria: "Confidence calibration summary",
    falseConfidence: "False confidence",
    luckyCorrect: "Lucky correct",
    needsDrill: "Needs drill",
    drillTopicTitle: (topicLabel: string) => `Drill ${topicLabel}`,
    runAnotherExamMockTitle: "Run another exam mock",
    drillWeakestCopy:
      "Use Practice mode for one focused set. Treat this as the best next drill, not a permanent diagnosis.",
    noWeakTopicCopy:
      "No weak topic stood out. Re-test under pressure to make sure the score holds.",
    startDrill: "Start drill",
    startMock: "Start mock",
    fixConfidentMissesTitle: (count: number) =>
      `Fix ${count} confident miss${count === 1 ? "" : "es"}`,
    reviewMissesByRiskTitle: "Review misses by risk",
    fixConfidentMissesCopy:
      "Confident wrong answers are the easiest mistakes to repeat, so they stay first in review.",
    wrongSortedByRiskCopy:
      "Wrong answers are already sorted by confidence so the riskiest mistakes come first.",
    noMistakesCopy: "No mistakes to review in this attempt.",
    highRiskMetric: (count: number) => `${count} high-risk`,
    refreshCueTitle: (cue: string) => `Refresh ${cue}`,
    skimChecklistCopy: (unanswered: number) =>
      `Skim one checklist before the next timed session${
        unanswered ? `, then revisit ${unanswered} unanswered item${unanswered === 1 ? "" : "s"}` : ""
      }.`,
    howCalculatedTitle: "How This Score Was Calculated",
    howCalculatedSub: "Confidence is used for review priority",
    howCalculatedBody:
      "Score = correct answers / total questions. Confidence does not change the percentage; confident misses appear first because they are the highest learning risk.",
    topicBreakdownTitle: "Topic Breakdown",
    questionsCountText: (count: number) => `${count} questions`,
    topicBreakdownAria: "Topic breakdown",
    colTopic: "Topic",
    colCorrect: "Correct",
    colCorrectShort: "OK",
    colTotal: "Total",
    colTotalShort: "All",
    colPercent: "Percent",
    colPercentShort: "%",
    mistakesToFixTitle: "Mistakes To Fix",
    mistakesToFixSub: (falseConf: number, correct: number) =>
      `${falseConf} false-confidence · ${correct} correct`,
    noWrongAnswersBody:
      "No wrong answers in this attempt. Run another mock or refresh frameworks to keep the recall sharp.",
    luckyCorrectReviewTitle: "Lucky Correct Review",
    luckyCorrectSub: (count: number) => `${count} correct with low confidence`,
    noLuckyCorrectBody:
      "No low-confidence correct answers in this attempt. Your correct answers were marked confident.",
    drillWeakestTopicCta: "Drill weakest topic",
    startAnotherMockCta: "Start another full mock",
    shareForReviewCta: "Share for review",
    yourAnswerLabel: "Your answer",
    pacingTitle: "Pacing Review",
    pacingSub: "Local per-question timing",
    slowestMissedLabel: "Slowest missed",
    slowestMissedEmpty: "No missed-question pacing signal.",
    overInvestedLabel: "Over-invested",
    overInvestedLine: (num: number, duration: string, targetSec: number) =>
      `Q${num} took ${duration} against a ${targetSec}s target.`,
    overInvestedEmpty: "No question crossed the over-investment threshold.",
    unansweredExpiredLabel: "Unanswered/time-expired signal",
    unansweredExpiredYes: "Time expired with unanswered questions.",
    unansweredExpiredNo: "No time-expired unanswered signal.",
    pacingCaveatUnavailable:
      "Timing is available for attempts submitted after pacing tracking was added.",
    pacingCaveatExpired:
      "Pacing signal: time expired with unanswered questions, so separate concept gaps from completion strategy.",
    pacingCaveatOverInvested:
      "Pacing signal: a few questions took materially longer than their target, so check whether the time bought accuracy.",
    pacingCaveatNormal:
      "Pacing signal: no major over-invested or time-expired pattern appears in this attempt.",
    shareDialogTitle: "Share review packet",
    shareDialogSub:
      "Copy a clean result summary now, or add senior context for deeper coaching.",
    readyToCopyTitle: "Ready to copy",
    readyToCopySub:
      "Includes score, weakest topic, confidence risk, pacing signal, and next drill.",
    copyPacket: "Copy packet",
    copiedPacket: "Review packet copied. Share it with a trusted reviewer.",
    copyFailed: "Copy failed. Select the preview text and copy it manually.",
    detailPresetLabel: "Detail preset",
    safeSummary: "Safe Summary",
    seniorBrief: "Senior Brief",
    detailPresetHelp:
      "Safe Summary omits full prompts and answer text. Senior Brief can include missed question prompts, correct answers, and explanations. Share only with a trusted reviewer.",
    seniorContextTitle: "Senior context",
    seniorContextSub: "Add a target role and feedback ask when you want more specific coaching.",
    hideSeniorContext: "Hide senior context",
    addSeniorContext: "Add senior context",
    targetRoleLabel: "Target role or assessment",
    targetRolePlaceholder: "Senior PM analytical screen, Meta-style PM interview",
    testConditionsLabel: "Test conditions",
    feedbackRequestLabel: "Feedback request",
    feedbackRequestPlaceholder:
      "Tell me whether my misses are mostly metrics, statistics, or product judgment.",
    shareIdentityLabel: "Share identity",
    anonymousCandidate: "Anonymous candidate",
    displayLabelOption: "Use my name or label",
    displayLabelTitle: "Display label",
    displayLabelPlaceholder: "Edward, E.P., Candidate",
    deadlineLabel: "Interview date or deadline",
    companyAreaLabel: "Target company / product area",
    companyAreaPlaceholder: "Growth, marketplace, analytics-heavy PM",
    selfAssessmentLabel: "My self-assessment",
    seniorQuestionLabel: "Specific question for senior",
    markdownPreviewLabel: "Markdown preview",
    cancel: "Cancel",
    sharedReviewTitle: "Shared Review",
    sharedReviewSub: "Local packet review for senior coaching",
    reviewPacketLabel: "Review packet",
    renderReviewButton: "Render review",
    parsePacketError:
      "This review packet could not be read. Paste Markdown or JSON generated by PM Bench.",
    contextHeading: "Context",
    candidateLabel: "Candidate",
    targetLabel: "Target",
    attemptLabel: "Attempt",
    confidentWrongText: (count: number) => `${count} confident wrong`,
    confidenceCalibrationHeading: "Confidence Calibration",
    falseConfidenceSignals: (count: number) => `${count} false-confidence signals`,
    colConfidence: "Confidence",
    colWrong: "Wrong",
    colWrongShort: "Wrong",
    colUnanswered: "Unanswered",
    colUnansweredShort: "Miss",
    priorityMistakesHeading: "Priority Mistakes",
    reviewItemsCount: (count: number) => `${count} review items`,
    noPriorityMistakesImported: "No priority mistakes were included in this packet.",
    tagsLabel: "Tags",
    timingLabel: "Timing",
    notIncluded: "Not included",
    reviewerPromptsHeading: "Reviewer Prompts",
    useForDebrief: "Use for the debrief",
    frameworksTitle: "Frameworks",
    frameworksSub: "Fast PM mental models for assessment practice",
    frameworkSectionsAria: "Framework sections",
    jumpTo: "Jump to",
    discoveryPulse: {
      heading: "Calibration feedback & upcoming tools",
      subcopy: "Help prioritize new Senior and AI PM cases. Anonymous, no account required.",
      roleLabel: "Target role",
      roleOptions: [
        { value: "technical_pm", label: "Technical PM" },
        { value: "ai_pm", label: "AI PM" },
        { value: "senior_pm", label: "Senior / Lead PM" },
        { value: "apm_mid_pm", label: "APM / Mid PM" },
        { value: "mentor_reviewer", label: "Mentor / Hiring Reviewer" },
      ],
      gapLabel: "Hardest interview gap right now",
      gapOptions: [
        { value: "product_strategy", label: "Product strategy & tradeoffs" },
        { value: "ai_evals_cogs", label: "AI evals, latency & unit economics" },
        { value: "pricing_monetization", label: "Pricing, monetization & P&L" },
        { value: "customer_discovery", label: "Customer discovery & framing" },
        { value: "product_analytics", label: "Product analytics & experimentation" },
        { value: "roadmap_prioritization", label: "Roadmap prioritization under constraints" },
      ],
      noteLabel: "Optional note (no personal or company data)",
      notePlaceholder: "Which realistic PM scenario or guardrail felt most missing?",
      submitButton: "Send feedback",
      submittingButton: "Saving...",
      savedStatus: "Saved. Thank you for shaping the next case pack.",
      errorStatus: "Could not send right now. Your practice data remains local.",
      sprintHeading: "Interview Sprint Pass (14-day pilot preview)",
      sprintDesc:
        "Rubric-grounded AI critique on your case drafts plus 14-day private hosted mentor review links.",
      sprintButton: "Preview Sprint Pass ($19 / 14 days)",
      sprintRecordedStatus:
        "Early-access interest recorded. Core mocks and cases stay free; AI rubric critique opens after pilot calibration.",
      sprintIncludes: [
        "AI rubric check with quote guard across all 9 PM cases",
        "40 evaluations included over 14 days",
        "14-day expiring private mentor review links",
      ],
      wtpPrompt: "Which 14-day pass price feels fair once live?",
      wtpOptions: [
        { value: "usd_9", label: "$9 / 14d" },
        { value: "usd_19", label: "$19 / 14d" },
        { value: "usd_29", label: "$29 / 14d" },
        { value: "free_only", label: "Free only" },
      ],
      wtpSavedStatus: "Price feedback noted anonymously.",
      passCodeLabel: "Already have a Concierge pass code?",
      passCodePlaceholder: "Paste code (saved for this browser tab)",
      passCodeSaveButton: "Save pass code",
      passCodeSavedStatus: "Pass code saved for Case Review in this tab.",
      checkoutCta: "Get Interview Sprint Pass",
    },
    hostedShare: {
      sectionTitle: "Optional private review link",
      sectionSub:
        "Creates an expiring private link with non-indexable headers. Copying the packet above stays the default.",
      ttlLabel: "Link expiration",
      ttl14: "14 days",
      ttl7: "7 days",
      consentSafe:
        "I consent to upload this Safe Summary (without question prompts, answer text, explanations, or timing details) to a private expiring link.",
      consentSeniorBrief:
        "I explicitly consent to upload prompts, chosen answers, correct answers, explanations, and timing details in this Senior Brief to a private expiring link.",
      createButton: "Create private link",
      creatingButton: "Creating link...",
      createdUrlLabel: "Private review link",
      copyLinkButton: "Copy link",
      copiedLink: "Private review link copied.",
      expiresPrefix: "Expires",
      revokeButton: "Revoke link",
      revokingButton: "Revoking...",
      revokedStatus: "Link revoked and removed.",
      unavailableStatus:
        "Hosted links are unavailable on this environment right now. Copy the packet above instead.",
      createErrorStatus: "Could not create the private link. Your local packet remains intact.",
      revokeErrorStatus: "Could not revoke the link right now. Please try again.",
      loadingBanner: "Loading private review packet...",
      unavailableBanner:
        "This private review link is unavailable, expired, or was revoked. You can still paste a copied packet below.",
      activeBanner: (expiresLabel: string) =>
        `Private review link · expires ${expiresLabel} · creator can revoke at any time`,
    },
  },
  vi: {
    skipLink: "Bỏ qua đến nội dung chính",
    noQuestionsAlert: "Hiện chưa có câu hỏi nào cho chế độ luyện tập này.",
    themeLight: "Giao diện sáng",
    themeDark: "Giao diện tối",
    themeLabel: (isLight: boolean) => `Giao diện: ${isLight ? "Sáng" : "Tối"}`,
    themeAria: (label: string, next: string) =>
      `${label}. Chuyển sang giao diện ${next === "dark" ? "tối" : "sáng"}.`,
    themeTitle: (label: string, next: string) =>
      `${label}, bấm để đổi sang ${next === "dark" ? "tối" : "sáng"}`,
    missingResultTitle: "Không tìm thấy kết quả",
    missingResultBody:
      "Kết quả này không còn trên thiết bị hiện tại. Dữ liệu chỉ lưu cục bộ trên trình duyệt.",
    missingResultCta: "Về trang chủ",
    unknownLinkTitle: "Liên kết không hợp lệ",
    unknownLinkBody: "Đường dẫn này không tồn tại. Hãy chọn một chế độ luyện tập để tiếp tục.",
    unknownLinkCta: "Chọn chế độ luyện tập",
    shortcutsTitle: "Phím tắt bàn phím",
    shortcutsSubtitle: "Bật hoặc tắt phím tắt chữ số mà không ảnh hưởng phím mũi tên điều hướng.",
    shortcutsControlLabel: "Phím tắt bàn phím",
    on: "Bật",
    off: "Tắt",
    close: "Đóng",
    headerReviewPacket: "Đọc gói kết quả",
    headerFrameworks: "Khung tư duy",
    quickLaunchAria: "Lối tắt bắt đầu nhanh",
    quickBaselineEyebrow: "Đo trình độ nền",
    quickBaselineTitle: "Đề thi tổng hợp · Bấm giờ",
    quickRepairEyebrow: "Củng cố chủ đề yếu nhất",
    quickRepairEmpty: "Làm bài nền trước",
    quickFrameworksEyebrow: "Ôn khung tư duy",
    quickFrameworksTitle: "Xem nhanh quy tắc",
    modeLabel: "Chế độ bài thi",
    feedbackLabel: "Hiển thị đáp án",
    topicLabel: "Chủ đề",
    selectedSummaryAria: "Tóm tắt cấu hình đã chọn",
    fullMockSummaryCopy: (count: number) =>
      `${count} câu tổng hợp trong 30 phút, phù hợp để đo năng lực nền.`,
    topicDrillSummaryCopy: (topicLabel: string) =>
      `10 câu chuyên sâu chủ đề ${topicLabel} có mốc thời gian mục tiêu từng câu.`,
    examFeedbackCopy:
      "Chế độ Thi bấm giờ chỉ chấm khi nộp bài, mô phỏng sát áp lực kỳ thi tuyển dụng thật.",
    practiceFeedbackCopy:
      "Chế độ Luyện tập giải thích ngay sau mỗi câu chọn, phù hợp để học sửa lỗi từng bước.",
    why21Aria: "Vì sao đề thi tổng hợp gồm 21 câu",
    why21Title: "Vì sao là 21 câu?",
    why21Body:
      "Đây là bộ đề gọn nhất phủ cân 6 nhóm kỹ năng theo tỷ lệ 4/3/4/3/4/3. Đề 20 câu sẽ làm hụt một kỹ năng, còn 30 câu lại thiên về kiểm tra sức bền. 21 câu giữ bài thi nền 30 phút tập trung ở nhịp khoảng 85 giây mỗi câu.",
    startFullMock: "Bắt đầu đề tổng hợp",
    startTopicDrill: "Bắt đầu luyện chủ đề",
    nextBestActionAria: "Bước gợi ý tiếp theo",
    nextBestActionLabel: "Khuyến nghị tiếp theo",
    repairPrefix: "Củng cố",
    latestScoreCopy: (modeText: string, percent: number) =>
      `Lượt ${modeText.toLowerCase()} gần nhất đạt ${percent}%. Luyện lại ngay chủ đề yếu nhất trong lúc lỗi sai vẫn còn nhớ rõ.`,
    startPracticeDrill: "Luyện ngay chủ đề này",
    validatePressureTitle: "Kiểm chứng dưới áp lực thời gian",
    validatePressureBody:
      "Chưa lộ rõ chủ đề yếu nào ở lượt làm gần nhất. Hãy chạy thêm một đề bấm giờ nữa để kiểm tra độ ổn định.",
    startExamMock: "Làm đề thi bấm giờ",
    setBaselineTitle: "Đo mốc năng lực nền",
    setBaselineBody:
      "Hãy bắt đầu bằng một Đề thi tổng hợp ở chế độ Thi bấm giờ. Kết quả sẽ chỉ ra chủ đề bạn cần ưu tiên sửa trước.",
    startBaselineMock: "Làm đề nền ngay",
    refreshFrameworks: "Ôn lại Khung tư duy",
    bankStripAria: "Quy mô ngân hàng câu hỏi",
    originalQuestionsLabel: "câu hỏi gốc",
    perTopicLabel: "mỗi chủ đề",
    mockLengthLabel: "câu / đề tổng hợp",
    drillCapLabel: "câu / lượt chuyên đề",
    caseHomeHeading: "Phỏng vấn Case",
    caseHomeActive: (title: string) => `Đang làm dở trong tab này: ${title}`,
    resumeCaseInterview: "Làm tiếp Phỏng vấn Case",
    latestAttemptsHeading: "Lượt làm gần đây",
    latestAttemptsRecent: (count: number) => `${Math.min(count, 3)} lượt mới nhất`,
    noHistoryYet: "Chưa có lịch sử",
    latestAttemptsEmptyHeading: "Chưa có lượt làm bài nào.",
    latestAttemptsEmptyBody:
      "Bắt đầu với một Đề thi tổng hợp ở chế độ Thi bấm giờ để đo mức nền. Sau khi nộp bài, chủ đề yếu nhất sẽ hiện ở đây.",
    weakestCol: "Điểm yếu nhất",
    noneText: "Không có",
    drillButton: "Luyện",
    mockButton: "Thi thử",
    coverageHeading: "Phạm vi chủ đề luyện tập",
    coverageSubheading: "Phân bổ cân đối theo 6 nhóm kỹ năng phân tích PM",
    howScoringWorksHeading: "Cách tính điểm & tự đánh giá",
    howScoringWorksSubheading: "Điểm số và độ chắc chắn đo hai khía cạnh khác nhau",
    scoreGuideTitle: "Điểm số",
    scoreGuideBody:
      "Điểm bằng số câu đúng chia cho tổng số câu. Câu bỏ trống tính là trả lời sai.",
    confidenceGuideTitle: "Mức độ chắc chắn",
    confidenceGuideBody:
      "Độ chắc chắn không cộng hay trừ điểm. Những câu chọn \"Chắc chắn\" nhưng sai được đẩy lên đầu vì đó là lỗi dễ lặp lại nhất.",
    weaknessGuideTitle: "Chủ đề yếu nhất",
    weaknessGuideBody:
      "Chủ đề yếu nhất là phần có số câu sai nhiều nhất, xét thêm tỷ lệ phần trăm và tổng số câu nếu bằng nhau.",
    answeredProgress: (answered: number, total: number, pct: number) =>
      `Đã chọn ${answered}/${total} câu · ${pct}%`,
    timeRemainingAria: (timer: string) => `Thời gian còn lại ${timer}`,
    submit: "Nộp bài",
    jumpToQuestionAria: "Chuyển nhanh tới câu hỏi",
    navPillAria: (index: number, state: "current" | "answered" | "unanswered") => {
      const stateLabel =
        state === "current" ? "đang xem" : state === "answered" ? "đã chọn" : "chưa làm";
      return `Câu ${index}, ${stateLabel}`;
    },
    unansweredHeading: (count: number) => `Còn ${count} câu chưa trả lời`,
    unansweredList: (nums: number[]) => `Câu ${nums.join(", Câu ")}`,
    goToFirstUnanswered: "Tới câu chưa làm đầu tiên",
    stayHere: "Ở lại làm tiếp",
    submitAnyway: "Vẫn nộp bài",
    questionIndexMeta: (current: number, total: number) => `Câu ${current} / ${total}`,
    estimatedTimeAria: "Thời gian mục tiêu",
    estimatedTimeText: (sec: number) => `Mục tiêu ${sec} giây`,
    answerChoicesAria: "Các phương án lựa chọn",
    choiceAriaShortcut: (id: ChoiceId, index: number, text: string) =>
      `Phương án ${id}. Phím tắt ${index}. ${text}`,
    choiceAriaPlain: (id: ChoiceId, text: string) => `Phương án ${id}: ${text}`,
    correct: "Chính xác",
    incorrect: "Chưa đúng",
    correctAnswerPrefix: "Đáp án đúng",
    unansweredText: "Chưa trả lời",
    unknownChoiceText: "Không xác định",
    shortcutsButton: "Phím tắt",
    showShortcutsAria: "Mở bảng phím tắt.",
    keyboardTipBody:
      "Dùng phím 1-5 chọn đáp án, Shift+1-3 chọn mức chắc chắn và phím mũi tên để chuyển câu.",
    gotIt: "Đã hiểu",
    confidenceHeading: "Mức độ chắc chắn",
    confidenceRatingAria: "Đánh giá mức độ chắc chắn",
    confidenceAriaShortcut: (label: string, keys: string) =>
      `Chọn mức ${label}. Phím tắt ${keys}.`,
    confidenceAriaPlain: (label: string) => `Chọn mức ${label}.`,
    previous: "Câu trước",
    previousAria: "Quay lại câu trước. Phím tắt mũi tên trái.",
    nextUnanswered: "Câu chưa làm tiếp",
    nextUnansweredAria: "Nhảy tới câu chưa trả lời kế tiếp. Phím tắt Shift mũi tên phải.",
    allAnswered: "Đã làm hết",
    next: "Câu tiếp",
    nextAria: "Đi tới câu tiếp theo. Phím tắt mũi tên phải.",
    resultsTitle: "Kết quả bài làm",
    scoreLabel: "Điểm đạt được",
    weakestTopicLabel: "Chủ đề yếu nhất",
    wrongCountText: (count: number) => `${count} câu sai`,
    next10Title: "Kế hoạch 10 phút tiếp theo",
    next10FixRisk: "Xử lý điểm hổng, rồi luyện tập",
    next10ProtectBaseline: "Giữ vững phong độ nền",
    confidenceSummaryAria: "Tóm tắt hiệu chỉnh độ tự tin",
    falseConfidence: "Tự tin sai",
    luckyCorrect: "Đúng nhờ may mắn",
    needsDrill: "Cần luyện thêm",
    drillTopicTitle: (topicLabel: string) => `Luyện ${topicLabel}`,
    runAnotherExamMockTitle: "Làm thêm một đề bấm giờ",
    drillWeakestCopy:
      "Dùng chế độ Luyện tập cho một bộ câu ngắn. Coi kết quả này là hướng ôn tốt nhất trước mắt, không phải đánh giá cố định.",
    noWeakTopicCopy:
      "Chưa có chủ đề nào tụt hẳn xuống. Hãy thi lại dưới áp lực thời gian để xác nhận độ ổn định.",
    startDrill: "Bắt đầu luyện",
    startMock: "Thi thử ngay",
    fixConfidentMissesTitle: (count: number) => `Sửa ngay ${count} câu tự tin nhưng sai`,
    reviewMissesByRiskTitle: "Xem lại lỗi theo mức rủi ro",
    fixConfidentMissesCopy:
      "Những câu chọn chắc chắn nhưng sai là bẫy tư duy dễ lặp lại nhất, nên hệ thống đưa lên đầu danh sách chữa bài.",
    wrongSortedByRiskCopy:
      "Các câu sai đã sắp theo mức độ tự tin để lỗi rủi ro nhất hiện ra trước.",
    noMistakesCopy: "Không có câu sai nào trong lượt làm bài này.",
    highRiskMetric: (count: number) => `${count} rủi ro cao`,
    refreshCueTitle: (cue: string) => `Ôn nhanh ${cue}`,
    skimChecklistCopy: (unanswered: number) =>
      `Đọc lướt lại một checklist trước lượt thi bấm giờ tới${
        unanswered ? `, đồng thời xem lại ${unanswered} câu đã bỏ trống` : ""
      }.`,
    howCalculatedTitle: "Cách tính điểm lượt làm này",
    howCalculatedSub: "Độ chắc chắn dùng để sắp thứ tự chữa bài",
    howCalculatedBody:
      "Điểm = số câu đúng / tổng số câu. Độ chắc chắn không ảnh hưởng phần trăm điểm; các câu chắc chắn sai nằm trên cùng vì mang rủi ro nhầm lẫn cao nhất.",
    topicBreakdownTitle: "Chi tiết theo Chủ đề",
    questionsCountText: (count: number) => `${count} câu hỏi`,
    topicBreakdownAria: "Bảng điểm theo chủ đề",
    colTopic: "Chủ đề",
    colCorrect: "Số câu đúng",
    colCorrectShort: "Đúng",
    colTotal: "Tổng câu",
    colTotalShort: "Tổng",
    colPercent: "Tỷ lệ",
    colPercentShort: "%",
    mistakesToFixTitle: "Các câu cần chữa ngay",
    mistakesToFixSub: (falseConf: number, correct: number) =>
      `${falseConf} câu tự tin sai · ${correct} câu đúng`,
    noWrongAnswersBody:
      "Không có câu sai nào ở lượt này. Hãy làm thêm một đề bấm giờ hoặc ôn lại khung tư duy để giữ phản xạ sắc.",
    luckyCorrectReviewTitle: "Câu đúng nhưng chưa chắc chắn",
    luckyCorrectSub: (count: number) => `${count} câu đúng ở mức độ tự tin thấp`,
    noLuckyCorrectBody:
      "Mọi câu trả lời đúng của bạn ở lượt này đều đi kèm mức tự tin cao.",
    drillWeakestTopicCta: "Luyện chủ đề yếu nhất",
    startAnotherMockCta: "Làm đề tổng hợp mới",
    shareForReviewCta: "Xuất gói gửi review",
    yourAnswerLabel: "Câu trả lời của bạn",
    pacingTitle: "Nhịp phân bổ thời gian",
    pacingSub: "Đo cục bộ thời gian hiển thị từng câu",
    slowestMissedLabel: "Câu sai tốn thời gian nhất",
    slowestMissedEmpty: "Không ghi nhận dấu hiệu kẹt giờ ở câu sai.",
    overInvestedLabel: "Câu vượt ngưỡng thời gian mục tiêu",
    overInvestedLine: (num: number, duration: string, targetSec: number) =>
      `Câu ${num} mất ${duration} so với mục tiêu ${targetSec} giây.`,
    overInvestedEmpty: "Không có câu nào vượt ngưỡng thời gian dự kiến.",
    unansweredExpiredLabel: "Tín hiệu hết giờ khi chưa xong",
    unansweredExpiredYes: "Hết giờ khi vẫn còn câu bỏ trống.",
    unansweredExpiredNo: "Không có câu bỏ trống do hết giờ.",
    pacingCaveatUnavailable:
      "Số liệu nhịp độ áp dụng cho các lượt nộp bài sau khi bật tính năng đo thời gian từng câu.",
    pacingCaveatExpired:
      "Tín hiệu nhịp độ: hết giờ khi vẫn còn câu chưa trả lời, cần tách rõ phần hổng kiến thức với chiến thuật phân bổ thời gian.",
    pacingCaveatOverInvested:
      "Tín hiệu nhịp độ: một số câu mất thời gian vượt đáng kể so với mục tiêu, hãy kiểm tra xem việc nghĩ kỹ đó có đổi lại được đáp án đúng không.",
    pacingCaveatNormal:
      "Tín hiệu nhịp độ: chưa thấy dấu hiệu sa lầy hay bỏ trống do hụt giờ rõ rệt ở lượt này.",
    shareDialogTitle: "Xuất gói kết quả gửi review",
    shareDialogSub:
      "Sao chép bản tóm tắt gọn ngay, hoặc bổ sung bối cảnh để mentor góp ý trúng trọng tâm hơn.",
    readyToCopyTitle: "Sẵn sàng sao chép",
    readyToCopySub:
      "Gồm điểm số, chủ đề yếu nhất, rủi ro lệch tự tin, tín hiệu nhịp độ và gợi ý luyện tiếp.",
    copyPacket: "Sao chép gói kết quả",
    copiedPacket: "Đã sao chép gói kết quả. Hãy gửi cho người hướng dẫn đáng tin cậy.",
    copyFailed: "Không tự sao chép được. Hãy chọn vùng xem trước và copy thủ công.",
    detailPresetLabel: "Mức chi tiết",
    safeSummary: "Tóm tắt an toàn",
    seniorBrief: "Bản chi tiết",
    detailPresetHelp:
      "Bản Tóm tắt an toàn ẩn đề bài và nội dung đáp án. Bản đầy đủ kèm cả đề câu sai, đáp án đúng và giải thích; chỉ chia sẻ cho mentor tin cậy.",
    seniorContextTitle: "Bối cảnh gửi mentor",
    seniorContextSub: "Điền mục tiêu vị trí và câu hỏi cần góp ý để nhận phản hồi sát hơn.",
    hideSeniorContext: "Ẩn phần bối cảnh",
    addSeniorContext: "Thêm bối cảnh cho mentor",
    targetRoleLabel: "Vị trí hoặc bài đánh giá mục tiêu",
    targetRolePlaceholder: "Senior PM analytical screen, phỏng vấn PM thiên về dữ liệu",
    testConditionsLabel: "Điều kiện làm bài",
    feedbackRequestLabel: "Nội dung nhờ góp ý",
    feedbackRequestPlaceholder:
      "Nhờ chỉ ra lỗi sai của tôi chủ yếu nằm ở định nghĩa chỉ số, thống kê hay tư duy sản phẩm.",
    shareIdentityLabel: "Danh tính hiển thị",
    anonymousCandidate: "Ứng viên ẩn danh",
    displayLabelOption: "Dùng tên hoặc biệt danh của tôi",
    displayLabelTitle: "Tên hiển thị",
    displayLabelPlaceholder: "Ví dụ: Duy, Minh P., Ứng viên",
    deadlineLabel: "Ngày phỏng vấn hoặc hạn chót",
    companyAreaLabel: "Công ty mục tiêu / mảng sản phẩm",
    companyAreaPlaceholder: "Growth, sàn TMĐT, PM thiên về analytics",
    selfAssessmentLabel: "Tự đánh giá của tôi",
    seniorQuestionLabel: "Câu hỏi cụ thể gửi mentor",
    markdownPreviewLabel: "Bản xem trước Markdown",
    cancel: "Hủy",
    sharedReviewTitle: "Đọc gói kết quả",
    sharedReviewSub: "Mở gói đánh giá cục bộ phục vụ buổi góp ý cùng mentor",
    reviewPacketLabel: "Dán gói kết quả (Markdown hoặc JSON)",
    renderReviewButton: "Hiển thị bản phân tích",
    parsePacketError:
      "Không đọc được gói kết quả này. Hãy dán đúng nội dung Markdown hoặc JSON xuất từ PM Bench.",
    contextHeading: "Bối cảnh bài làm",
    candidateLabel: "Ứng viên",
    targetLabel: "Mục tiêu",
    attemptLabel: "Lượt làm bài",
    confidentWrongText: (count: number) => `${count} câu tự tin sai`,
    confidenceCalibrationHeading: "Hiệu chỉnh độ tự tin",
    falseConfidenceSignals: (count: number) => `${count} tín hiệu tự tin sai`,
    colConfidence: "Mức tự tin",
    colWrong: "Sai",
    colWrongShort: "Sai",
    colUnanswered: "Bỏ trống",
    colUnansweredShort: "Trống",
    priorityMistakesHeading: "Các câu sai ưu tiên chữa",
    reviewItemsCount: (count: number) => `${count} câu cần xem`,
    noPriorityMistakesImported: "Gói này không có câu sai ưu tiên nào.",
    tagsLabel: "Nhóm khái niệm",
    timingLabel: "Thời gian xem",
    notIncluded: "Không đính kèm",
    reviewerPromptsHeading: "Câu hỏi gợi ý cho buổi debrief",
    useForDebrief: "Dùng khi trao đổi trực tiếp",
    frameworksTitle: "Khung tư duy",
    frameworksSub: "Tóm tắt nhanh các mô hình tư duy PM phục vụ luyện tập",
    frameworkSectionsAria: "Mục lục khung tư duy",
    jumpTo: "Đi nhanh tới",
    discoveryPulse: {
      heading: "Góp ý lộ trình luyện tập & công cụ sắp mở",
      subcopy: "Giúp ưu tiên các bài case Senior PM và AI PM tiếp theo. Ẩn danh, không cần tài khoản.",
      roleLabel: "Vị trí đang hướng tới",
      roleOptions: [
        { value: "technical_pm", label: "Technical PM" },
        { value: "ai_pm", label: "AI PM" },
        { value: "senior_pm", label: "Senior / Lead PM" },
        { value: "apm_mid_pm", label: "APM / Mid PM" },
        { value: "mentor_reviewer", label: "Mentor / Người phỏng vấn" },
      ],
      gapLabel: "Khâu đang cần luyện sâu nhất",
      gapOptions: [
        { value: "product_strategy", label: "Chiến lược sản phẩm & đánh đổi (Strategy)" },
        { value: "ai_evals_cogs", label: "Đánh giá AI (Evals), độ trễ & chi phí token" },
        { value: "pricing_monetization", label: "Định giá (Pricing), kiếm tiền & bài toán P&L" },
        { value: "customer_discovery", label: "Khám phá khách hàng & đặt đúng vấn đề" },
        { value: "product_analytics", label: "Product Analytics & kiểm định A/B" },
        { value: "roadmap_prioritization", label: "Ưu tiên Roadmap dưới ràng buộc cứng" },
      ],
      noteLabel: "Ghi chú thêm (không ghi dữ liệu cá nhân hay công ty)",
      notePlaceholder: "Bạn muốn thêm bài case hoặc tiêu chí phản biện nào tiếp theo?",
      submitButton: "Gửi góp ý ẩn danh",
      submittingButton: "Đang lưu...",
      savedStatus: "Đã ghi nhận. Cảm ơn bạn đã góp ý cho bộ case tiếp theo.",
      errorStatus: "Chưa gửi được lúc này. Dữ liệu luyện tập vẫn an toàn trên máy bạn.",
      sprintHeading: "Interview Sprint Pass (thử nghiệm gói ôn cấp tốc 14 ngày)",
      sprintDesc:
        "Chấm phản biện nháp case theo rubric bằng AI kèm link riêng tư 14 ngày gửi mentor xem bài.",
      sprintButton: "Xem gói Sprint Pass ($19 / 14 ngày)",
      sprintRecordedStatus:
        "Đã ghi nhận nhu cầu dùng thử. Các bài thi và case cốt lõi vẫn miễn phí; tính năng AI chấm theo rubric sẽ mở ngay sau đợt hiệu chuẩn.",
      sprintIncludes: [
        "Gợi ý chấm theo rubric kèm lọc trích dẫn thật cho cả 9 bài case PM",
        "Hạn mức 40 lượt đánh giá trong 14 ngày",
        "Link xem bài riêng tư gửi mentor có thời hạn 14 ngày",
      ],
      wtpPrompt: "Mức giá gói 14 ngày nào hợp lý nhất khi mở chính thức?",
      wtpOptions: [
        { value: "usd_9", label: "$9 / 14 ngày" },
        { value: "usd_19", label: "$19 / 14 ngày" },
        { value: "usd_29", label: "$29 / 14 ngày" },
        { value: "free_only", label: "Chỉ dùng miễn phí" },
      ],
      wtpSavedStatus: "Đã ghi nhận ẩn danh mức giá ưu tiên của bạn.",
      passCodeLabel: "Đã có mã dùng thử Concierge?",
      passCodePlaceholder: "Dán mã (lưu ngay cho tab đang mở)",
      passCodeSaveButton: "Lưu mã",
      passCodeSavedStatus: "Đã lưu mã dùng thử cho phần Đánh giá Case trong tab này.",
      checkoutCta: "Mở Interview Sprint Pass",
    },
    hostedShare: {
      sectionTitle: "Link xem bài riêng tư (tùy chọn)",
      sectionSub:
        "Tạo đường dẫn có thời hạn và chặn công cụ tìm kiếm. Sao chép gói kết quả ở trên vẫn là cách mặc định.",
      ttlLabel: "Thời hạn của link",
      ttl14: "14 ngày",
      ttl7: "7 ngày",
      consentSafe:
        "Tôi đồng ý lưu bản Tóm tắt an toàn này (không kèm đề bài, nội dung đáp án, giải thích hay thời gian từng câu) lên link riêng tư có thời hạn.",
      consentSeniorBrief:
        "Tôi đồng ý lưu đầy đủ đề bài, đáp án đã chọn, đáp án đúng, giải thích và thời gian từng câu trong Bản chi tiết này lên link riêng tư có thời hạn.",
      createButton: "Tạo link riêng tư",
      creatingButton: "Đang tạo link...",
      createdUrlLabel: "Đường dẫn xem bài riêng tư",
      copyLinkButton: "Sao chép link",
      copiedLink: "Đã sao chép link xem bài riêng tư.",
      expiresPrefix: "Hết hạn",
      revokeButton: "Thu hồi link",
      revokingButton: "Đang thu hồi...",
      revokedStatus: "Đã thu hồi và xóa gói xem bài.",
      unavailableStatus:
        "Tính năng lưu link hiện chưa khả dụng trên môi trường này. Bạn hãy dùng nút Sao chép gói kết quả ở trên.",
      createErrorStatus: "Chưa tạo được link lúc này. Gói kết quả trên máy vẫn nguyên vẹn.",
      revokeErrorStatus: "Chưa thu hồi được link lúc này. Bạn thử lại sau ít giây.",
      loadingBanner: "Đang tải gói xem bài riêng tư...",
      unavailableBanner:
        "Link xem bài riêng tư này không tồn tại, đã hết hạn hoặc đã bị thu hồi. Bạn vẫn có thể dán gói kết quả thủ công bên dưới.",
      activeBanner: (expiresLabel: string) =>
        `Link xem bài riêng tư · hết hạn ${expiresLabel} · người tạo có thể thu hồi bất kỳ lúc nào`,
    },
  },
} as const;

export function getTestConditionOptions(locale: Locale): Array<{
  value: ShareCandidateContext["testConditions"];
  label: string;
}> {
  if (locale === "vi") {
    return [
      { value: "timed_uninterrupted", label: "Bấm giờ liên tục, không ngắt quãng" },
      { value: "timed_interrupted", label: "Có bấm giờ nhưng bị ngắt quãng" },
      { value: "untimed_or_paused", label: "Không bấm giờ hoặc tạm dừng" },
      { value: "practice_learning", label: "Làm ở chế độ Luyện tập / học hỏi" },
    ];
  }
  return [
    { value: "timed_uninterrupted", label: "Timed and uninterrupted" },
    { value: "timed_interrupted", label: "Timed but interrupted" },
    { value: "untimed_or_paused", label: "Untimed or paused" },
    { value: "practice_learning", label: "Practice / learning pass" },
  ];
}

export function getPriorityReasonLabel(
  reason: ShareMistakeEvidence["priorityReason"],
  locale: Locale
): string {
  if (locale !== "vi") return reason.replace(/_/g, " ");
  if (reason === "confident_wrong") return "tự tin sai";
  if (reason === "unanswered") return "bỏ trống";
  return "trả lời sai";
}

export function localizeShareReportStrings(locale: Locale) {
  if (locale === "en") {
    return {
      defaultTarget: "PM analytical assessment practice",
      defaultFeedbackRequest:
        "Review my PM reasoning risk and the next practice step I should take.",
      anonymous: "Anonymous candidate",
      weakestTopicFallback: "the weakest visible topic",
      weakestDrill: (label: string) =>
        `Drill ${label} in Practice mode, then return to a timed mock.`,
      holdBaselineDrill: "Run another Full Mock Exam to check whether the baseline holds.",
      reviewFocusWithTags: (tags: string[]) => `Senior review focus: ${tags.join(", ")}.`,
      reviewFocusFallback:
        "Senior review focus: explain the reasoning behind the highest-risk misses.",
      frameworkRefresh: (label: string) =>
        `Refresh the ${label} checklist before the next timed set.`,
      nextMock: "Retake a Full Mock Exam after one focused drill and review pass.",
      topicCaveatMock: (n: number) =>
        `${n}-question topic sample; treat as a signal, not a diagnosis.`,
      topicCaveatDrill: (n: number) =>
        `${n}-question drill sample; use with the missed prompts and tags.`,
      reviewerPrompts: [
        "What is the highest-risk reasoning pattern you see?",
        "Which one PM habit should I practice next?",
        "Which missed question best represents my real interview risk?",
        "Would you change my next drill plan?",
        "What would you ask me in a live debrief?",
      ],
      caveatNotHiring: "This is a practice artifact, not a validated hiring score.",
      caveatSmallSample: "Topic subscores use small samples; treat them as review signals.",
      caveatPracticeMode:
        "Practice mode results are less exam-like because feedback appears during the attempt.",
      caveatSeniorBrief:
        "This packet may include question content and answer explanations. Share only with a trusted reviewer.",
      caveatSafeSummary:
        "Safe Summary omits full prompts, answer text, and explanations.",
      packetHeading: `${APP_NAME} Review Packet`,
      detailPresetLine: "Detail preset",
      candidateContextHeading: "Candidate Context",
      attemptSummaryHeading: "Attempt Summary",
      seniorTriageHeading: "Senior Triage",
      topicBreakdownHeading: "Topic Breakdown",
      confidenceHeading: "Confidence Calibration",
      timingHeading: "Timing Review",
      slowestMissedHeading: "Slowest Missed Questions",
      overInvestedHeading: "Over-Invested Questions",
      priorityMistakesHeading: "Priority Mistakes",
      correctSummaryHeading: "Correct Answer Summary",
      nextPlanHeading: "Next Plan",
      reviewerPromptsHeading: "Reviewer Prompts",
      caveatsHeading: "Caveats",
      appImportHeading: "App Import Data",
      yes: "Yes",
      no: "No",
      none: "None",
      omitted: "Answer text omitted",
      unanswered: "Unanswered",
      timingUnavailable: UI_COPY.en.pacingCaveatUnavailable,
      timingExpired: UI_COPY.en.pacingCaveatExpired,
      timingOverInvested: UI_COPY.en.pacingCaveatOverInvested,
      timingNormal: UI_COPY.en.pacingCaveatNormal,
    };
  }

  return {
    defaultTarget: "Luyện đánh giá tư duy phân tích PM",
    defaultFeedbackRequest:
      "Góp ý giúp tôi rủi ro lập luận lớn nhất và bước luyện tập kế tiếp cần ưu tiên.",
    anonymous: "Ứng viên ẩn danh",
    weakestTopicFallback: "chủ đề yếu nhất hiện có",
    weakestDrill: (label: string) =>
      `Luyện lại chủ đề ${label} ở chế độ Luyện tập rồi quay lại làm đề bấm giờ.`,
    holdBaselineDrill:
      "Làm thêm một Đề thi tổng hợp bấm giờ để kiểm tra độ ổn định của điểm nền.",
    reviewFocusWithTags: (tags: string[]) =>
      `Trọng tâm mentor cần rà: ${tags.join(", ")}.`,
    reviewFocusFallback:
      "Trọng tâm mentor cần rà: giải thích mạch suy luận đằng sau những câu sai tự tin cao.",
    frameworkRefresh: (label: string) =>
      `Đọc lướt lại checklist ${label} trước lượt thi bấm giờ kế tiếp.`,
    nextMock:
      "Làm lại một Đề thi tổng hợp sau khi hoàn thành một lượt luyện chuyên đề và chữa bài.",
    topicCaveatMock: (n: number) =>
      `Mẫu câu nhỏ theo chủ đề (${n} câu); coi đây là tín hiệu rà soát chứ chưa phải chẩn đoán tuyệt đối.`,
    topicCaveatDrill: (n: number) =>
      `Mẫu luyện chuyên đề (${n} câu); đọc kết hợp với đề bài sai và các nhóm khái niệm bỏ sót.`,
    reviewerPrompts: [
      "Lối tư duy hay lỗi lập luận nào trong bài làm mang rủi ro cao nhất?",
      "Một thói quen phản xạ PM nào tôi nên ưu tiên rèn ngay tiếp theo?",
      "Câu làm sai nào phản ánh sát nhất rủi ro khi tôi đi phỏng vấn thật?",
      "Nếu điều chỉnh kế hoạch luyện tập tiếp theo của tôi, anh/chị sẽ sửa ở đâu?",
      "Trong buổi debrief trực tiếp, anh/chị sẽ hỏi vặn lại tôi câu gì?",
    ],
    caveatNotHiring:
      "Đây là kết quả luyện tập cá nhân, không phải điểm đánh giá tuyển dụng chính thức.",
    caveatSmallSample:
      "Điểm từng chủ đề dựa trên số câu nhỏ; hãy xem như tín hiệu định hướng ôn tập.",
    caveatPracticeMode:
      "Kết quả chế độ Luyện tập ít giống điều kiện thi thật vì giải thích hiện ngay sau từng câu.",
    caveatSeniorBrief:
      "Gói này có thể chứa nguyên văn câu hỏi và giải thích đáp án. Chỉ chia sẻ cho người hướng dẫn tin cậy.",
    caveatSafeSummary:
      "Chế độ Tóm tắt an toàn đã lược bỏ nguyên văn đề bài, nội dung lựa chọn và phần giải thích.",
    packetHeading: `Gói kết quả đánh giá ${APP_NAME}`,
    detailPresetLine: "Mức chi tiết",
    candidateContextHeading: "Bối cảnh ứng viên",
    attemptSummaryHeading: "Tóm tắt lượt làm bài",
    seniorTriageHeading: "Điểm rà soát ưu tiên",
    topicBreakdownHeading: "Chi tiết theo chủ đề",
    confidenceHeading: "Hiệu chỉnh độ tự tin",
    timingHeading: "Đánh giá nhịp độ thời gian",
    slowestMissedHeading: "Câu sai tốn nhiều thời gian nhất",
    overInvestedHeading: "Câu vượt ngưỡng thời gian mục tiêu",
    priorityMistakesHeading: "Các câu sai ưu tiên chữa",
    correctSummaryHeading: "Tóm tắt các câu đúng",
    nextPlanHeading: "Kế hoạch luyện tập kế tiếp",
    reviewerPromptsHeading: "Câu hỏi gợi ý cho buổi review",
    caveatsHeading: "Lưu ý quan trọng",
    appImportHeading: "Dữ liệu nhập lại vào ứng dụng",
    yes: "Có",
    no: "Không",
    none: "Không có",
    omitted: "Đã lược nội dung phương án",
    unanswered: "Bỏ trống",
    timingUnavailable: UI_COPY.vi.pacingCaveatUnavailable,
    timingExpired: UI_COPY.vi.pacingCaveatExpired,
    timingOverInvested: UI_COPY.vi.pacingCaveatOverInvested,
    timingNormal: UI_COPY.vi.pacingCaveatNormal,
  };
}

export function formatTimingCaveat(
  summary: Pick<TimingSummary, "hasTiming" | "unansweredTimeExpired" | "overInvestedQuestions">,
  locale: Locale
): string {
  const copy = localizeShareReportStrings(locale);
  if (!summary.hasTiming) return copy.timingUnavailable;
  if (summary.unansweredTimeExpired) return copy.timingExpired;
  if (summary.overInvestedQuestions.length > 0) return copy.timingOverInvested;
  return copy.timingNormal;
}

export function formatTimingLineShort(
  item: { attemptQuestionNumber: number; topicLabel: string; totalVisibleSeconds: number },
  locale: Locale
): string {
  return locale === "vi"
    ? `Câu ${item.attemptQuestionNumber} ${item.topicLabel}, ${formatLocaleDuration(item.totalVisibleSeconds, "vi")}`
    : `Q${item.attemptQuestionNumber} ${item.topicLabel}, ${formatLocaleDuration(item.totalVisibleSeconds, "en")}`;
}
