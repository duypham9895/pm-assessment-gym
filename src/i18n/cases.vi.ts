import { CASE_BY_ID, CASE_SPECS } from "../cases/catalog";
import {
  deriveAiEvalGateMetrics,
  deriveAiPricingMetrics,
  deriveCheckoutMetrics,
  deriveCommercialMarginMetrics,
  deriveDiscoverySignalMetrics,
  deriveDuplicateChargeMetrics,
  deriveRetryMetrics,
  deriveRoadmapConstraintMetrics,
  deriveStrategyCannibalizationMetrics,
} from "../cases/math";
import { CASE_COPY } from "../cases/messages";
import type { ReducerErrorCode } from "../cases/reducer";
import {
  SKILL_LABELS,
  type CaseId,
  type CaseRun,
  type CaseSpec,
  type Level,
  type Skill,
} from "../cases/types";
import {
  formatLocaleInt,
  formatLocalePair,
  formatLocalePercent,
  formatLocalePercentagePoints,
} from "./format";
import type { Locale } from "./types";

const checkoutMetrics = deriveCheckoutMetrics();
const retryMetrics = deriveRetryMetrics();
const duplicateMetrics = deriveDuplicateChargeMetrics();
const discoveryMetrics = deriveDiscoverySignalMetrics();
const roadmapMetrics = deriveRoadmapConstraintMetrics();
const aiEvalMetrics = deriveAiEvalGateMetrics();
const aiPricingMetrics = deriveAiPricingMetrics();
const strategyMetrics = deriveStrategyCannibalizationMetrics();
const commercialMetrics = deriveCommercialMarginMetrics();

export const CASE_COPY_VI = {
  librarySummary:
    "Hỏi thêm dữ kiện, đưa ra khuyến nghị ban đầu rồi tự điều chỉnh lại sau câu hỏi phản biện. Đây là không gian luyện tư duy có hướng dẫn, không phải hệ thống chấm điểm tự động.",
  tabStorageNotice:
    "Tiến trình làm bài chỉ lưu cục bộ ngay trong tab trình duyệt này (sessionStorage), không tải lên máy chủ và không gộp vào lịch sử bài thi trắc nghiệm.",
  candidateInstruction:
    "Nêu rõ khuyến nghị của bạn, bằng chứng đi kèm và điều kiện nào sẽ khiến bạn đổi quyết định.",
  privacyReminder:
    "Chỉ dùng ví dụ giả định. Tuyệt đối không nhập dữ liệu cá nhân, thông tin công ty đang làm việc hay dữ liệu khách hàng thật.",
  emptyAnswer: "Hãy viết khuyến nghị của bạn trước khi tiếp tục.",
  emptyTransfer: "Hãy viết câu trả lời hoặc bấm bỏ qua câu hỏi này.",
  noStance: "Hãy chọn phương án hành động sát với quyết định của bạn nhất.",
  unknownCase: "Bài case hoặc bản xem lại này hiện không có trong tab đang mở.",
  incompatibleCase:
    "Nội dung bài case vừa được cập nhật phiên bản mới. Hãy bắt đầu lượt làm mới theo bản hiện hành.",
  storageUnavailable:
    "Tiến trình hiện chỉ giữ trong bộ nhớ tạm. Nếu tải lại hoặc đóng trang, dữ liệu sẽ mất.",
  malformedRecord: "Không khôi phục được lượt làm bài đã lưu trước đó.",
  aiFallback: "Chế độ tự luyện có hướng dẫn vẫn sẵn sàng. Bài viết của bạn vẫn được giữ nguyên.",
  measurementHintBlocked:
    "Gợi ý ở bước thu thập dữ kiện trước câu trả lời đầu đã chạm đúng phần đo lường. Ở tiêu chí này, bạn chỉ chọn được mức \"Nêu được sau gợi ý / phản biện\", \"Chưa nêu được\" hoặc \"Chưa tự chấm\".",
  invalidQuoteEmpty: "Hãy bôi đen hoặc nhập nguyên văn một đoạn từ bài trả lời đã nộp của bạn.",
  invalidQuoteMissingFromSource:
    "Đoạn trích dẫn bằng chứng phải khớp nguyên văn với nội dung trong phần trả lời đã nộp.",
  invalidNotYetMissing:
    "Hãy ghi rõ thiếu sót so với tiêu chí trước khi lưu mức \"Chưa nêu được\".",
  clearStorageFailed:
    "Không xóa được dữ liệu phiên đã lưu trong tab trình duyệt này. Trạng thái tạm trong bộ nhớ đã được xóa sạch.",
} as const;

export function getCaseCopy(locale: Locale) {
  return locale === "vi" ? CASE_COPY_VI : CASE_COPY;
}

export function localizeCaseError(
  code: ReducerErrorCode | undefined,
  fallback: string | undefined,
  locale: Locale
): string | undefined {
  if (locale !== "vi") return fallback;
  switch (code) {
    case "run_mismatch":
    case "invalid_stage":
    case "unknown_fact":
      return CASE_COPY_VI.unknownCase;
    case "version_mismatch":
      return CASE_COPY_VI.incompatibleCase;
    case "empty_answer":
      return CASE_COPY_VI.emptyAnswer;
    case "empty_transfer":
      return CASE_COPY_VI.emptyTransfer;
    case "no_stance":
    case "unknown_stance":
      return CASE_COPY_VI.noStance;
    case "measurement_hint_blocked":
      return CASE_COPY_VI.measurementHintBlocked;
    case "invalid_quote_empty":
      return CASE_COPY_VI.invalidQuoteEmpty;
    case "invalid_quote_missing":
    case "invalid_source":
      return CASE_COPY_VI.invalidQuoteMissingFromSource;
    case "invalid_not_yet_missing":
      return CASE_COPY_VI.invalidNotYetMissing;
    default:
      return fallback;
  }
}

export function localizePersistenceError(
  persistenceError: string | undefined,
  locale: Locale
): string | undefined {
  if (!persistenceError || locale !== "vi") return persistenceError;
  if (persistenceError === CASE_COPY.storageUnavailable) {
    return CASE_COPY_VI.storageUnavailable;
  }
  if (persistenceError === CASE_COPY.clearStorageFailed) {
    return CASE_COPY_VI.clearStorageFailed;
  }
  return persistenceError;
}

export const SKILL_LABELS_VI: Record<Skill, string> = {
  measurement: "Đo lường & đơn vị tính",
  inference: "Giới hạn suy luận nhân quả",
  decision: "Quyết định trước mắt & ngưỡng bảo vệ",
};

export function getSkillLabel(skill: Skill, locale: Locale): string {
  return locale === "vi" ? SKILL_LABELS_VI[skill] : SKILL_LABELS[skill];
}

export const LEVEL_LABELS_VI: Record<Level, string> = {
  unassessed: "Chưa tự chấm",
  independent: "Tự nêu được độc lập",
  after_prompt: "Nêu được sau gợi ý / phản biện",
  not_yet: "Chưa nêu được",
};

export const LEVEL_LABELS_EN: Record<Level, string> = {
  unassessed: "Not assessed",
  independent: "Demonstrated independently",
  after_prompt: "Demonstrated after prompt",
  not_yet: "Not yet demonstrated",
};

export function getLevelLabel(level: Level, locale: Locale): string {
  return locale === "vi" ? LEVEL_LABELS_VI[level] : LEVEL_LABELS_EN[level];
}

export function getDifficultyLabel(difficulty: "medium" | "hard", locale: Locale): string {
  if (locale === "vi") {
    return difficulty === "hard" ? "Khó" : "Trung bình";
  }
  return difficulty === "hard" ? "Hard" : "Medium";
}

export function getStageLabel(stage: CaseRun["stage"], locale: Locale): string {
  if (locale === "vi") {
    if (stage === "investigate") return "Thu thập dữ kiện";
    if (stage === "revise") return "Phản biện & chỉnh sửa";
    if (stage === "transfer") return "Câu hỏi vận dụng";
    return "Đối chiếu bài giải";
  }
  if (stage === "investigate") return "Investigate";
  if (stage === "revise") return "Defend & revise";
  if (stage === "transfer") return "Transfer";
  return "Review";
}

export const CASE_UI = {
  en: {
    libraryTitle: "Case Interview",
    backHome: "Back home",
    unavailableHeading: "Case unavailable",
    dismiss: "Dismiss",
    storageNoticeHeading: "Storage notice",
    recoveryNoticeHeading: "Recovery notice",
    storageScopeAria: "Storage scope",
    paymentsCasesHeading: "Guided PM cases",
    guidedPracticeBadge: "Guided practice sequence",
    notStartedStatus: "Not started in this tab",
    inProgressPrefix: "In progress",
    completedRunsSuffix: (count: number) =>
      `${count} completed ${count === 1 ? "run" : "runs"} in this tab`,
    olderVersionStatus: "Saved attempt from an older case version",
    reviewButton: "Review",
    resumeCaseButton: "Resume case",
    viewCaseButton: "View case",
    tabLocalControlsTitle: "Tab-local data controls",
    tabLocalControlsDesc:
      "Clearing case data erases active drafts, completed runs, and self-ratings in this tab without affecting timed MCQ history.",
    clearCaseDataButton: "Clear case data",
    clearModalTitle: "Clear all case data in this tab?",
    clearModalBody:
      "This permanently removes your active case draft, self-review ratings, and saved case completions in this tab. Timed mock attempts and framework notes stay untouched.",
    cancel: "Cancel",
    confirmClear: "Confirm clear",
    caseLibraryButton: "Case library",
    incompatibleHeading: "Incompatible saved case",
    discardSavedRecord: "Discard saved record",
    anotherCaseHeading: "Another case is in progress in this tab",
    anotherCaseBody:
      "Finish or discard your active attempt before starting this case. Opening an earlier review does not discard your active draft.",
    resumeCurrentCase: "Resume current case",
    discardAndStart: "Discard and start",
    howWorksHeading: "How this exercise works",
    howWorksSteps: [
      "Ask Engineering or Analytics for missing facts before locking a decision.",
      "Choose the closest operational stance and write your provisional recommendation.",
      "Respond to one follow-up challenge, then tackle a transfer question.",
      "Compare your initial and revised answers against the rubric.",
    ],
    tryAgain: "Try again",
    startCase: "Start case",
    replaceModalTitle: "Discard active case and start this one?",
    replaceModalBody:
      "Your unfinished draft and requested facts in the other case will be removed. Completed reviews stay untouched.",
    stepMeta: (stepNumber: number, label: string) => `Step ${stepNumber} of 4 · ${label}`,
    discardCase: "Discard case",
    stepperAria: "Case interview steps",
    incidentBriefHeading: "Incident brief",
    metricsRegionAria: "Starting metrics table",
    askHeading: "Ask for information",
    requestedCounter: (revealed: number, total: number) => `${revealed}/${total} requested`,
    requestedBadge: "Requested",
    revealedFactsAria: "Revealed case facts",
    phaseInitial: "Initial phase",
    phaseRevision: "Revision phase",
    getHintButton: "Get a hint",
    hintTitle: (phaseLabel: string) => `Hint (${phaseLabel})`,
    announcedFact: (q: string, r: string) => `Revealed information for ${q}: ${r}`,
    focusedFact: (q: string) => `Focused existing answer for ${q}.`,
    announcedHint: (hint: string) => `Hint revealed: ${hint}`,
    initialHeading: "Initial recommendation",
    stanceLegend: "Closest operational stance",
    yourRecLabel: "Your recommendation",
    yourRecPlaceholder:
      "Write your recommendation, the evidence behind it, and what would change your mind.",
    submitRecButton: "Submit recommendation",
    reviseHeading: "Defend and revise",
    lockedInitialStance: "Locked initial stance",
    followUpChallenge: "Follow-up challenge",
    revisedRecLabel: "Revised recommendation",
    revisedRecHelp:
      "Answer the challenge and update your decision, or defend your original call with stronger evidence.",
    revisedRecPlaceholder: "Write your revised recommendation in English or Vietnamese.",
    submitRevisionButton: "Submit revision",
    transferHeading: "Transfer question",
    transferLabel: "Your transfer response",
    transferPlaceholder: "Explain the principle or measurement you would apply here.",
    skipQuestion: "Skip this question",
    submitResponse: "Submit response",
    discardModalTitle: "Discard this active attempt?",
    discardModalBody:
      "Your current draft and requested facts for this case will be removed. Completed reviews and timed MCQ attempts stay untouched.",
    confirmDiscard: "Confirm discard",
    reviewMetaPrefix: "Case Review",
    caseBriefButton: "Case brief",
    beforeAfterHeading: "Decision before and after",
    completedInTabBadge: "Completed in this tab",
    completedRunBadge: "Completed run",
    selectedStanceLabel: "Selected stance",
    challengeLabel: "Challenge",
    noneText: "None",
    factsBeforeInitialHeading: (n: number) => `Facts requested before initial decision (${n})`,
    factsBeforeInitialEmpty: "No facts requested before initial submission.",
    factsDuringRevisionHeading: (n: number) => `Facts requested during revision (${n})`,
    factsDuringRevisionEmpty: "No additional facts requested during revision.",
    unusedFactsHeading: (n: number) => `Unused facts (${n})`,
    unusedFactsEmpty: "All authored facts were requested.",
    hintUsedLabel: "Hint used",
    hintDuringInitial: "During initial investigation",
    hintDuringRevision: "During revision",
    noHintUsed: "No hint used",
    unsupportedLeapHeading: "Unsupported leap to avoid",
    rubricHeading: "Check your answer against the rubric",
    selfReviewSourceBadge: "Source: Self-review",
    rubricHelp: (unassessedLabel: string) =>
      `Rate each criterion honestly against your own words. Leaving a criterion as "${unassessedLabel}" never counts as a failure.`,
    savedStatusPrefix: "Saved",
    selfRatingForPrefix: "Self-rating for",
    blockedByInitialHintSuffix: " (blocked by initial hint)",
    measurementHintNote:
      "Initial measurement hint recorded; only post-prompt or not-yet levels apply.",
    quoteSourceLabel: "Quote source",
    initialTextOption: "Initial text",
    revisionTextOption: "Revision text",
    selectablePassagesAria: (skillLabel: string) => `Selectable passages for ${skillLabel}`,
    supportingPassageFromInitial: "Supporting passage from initial response",
    supportingPassageFromRevision: "Supporting passage from revision response",
    quotePlaceholder: "Paste or tap a passage from your answer",
    highlightSelectionError:
      "Highlight a phrase in your submitted text first, or tap a sentence below.",
    useSelectedText: "Use selected text",
    saveRating: "Save rating",
    missingElementLabel: "Missing element against this criterion",
    missingElementPlaceholder: "Name the calculation, limit, or guardrail you missed",
    workedHeading: "Worked reasoning & calculations",
    referenceMathBadge: "Reference math",
    defensibleAnswerHeading: "One defensible answer",
    altAnswersHeading: "Acceptable alternatives",
    transferCheckHeading: "Transfer check",
    transferSelfCheckLabel: "Transfer self-check",
    appliedRule: "Applied the rule",
    needsMoreWork: "Needs more work",
    skippedTransferCopy: "Skipped, no transfer evidence was recorded for this run.",
    whatToLookForHeading: "What to look for",
    nextStepHeading: "Next step",
    sameVersionHeading: (version: number) => `Same-version comparison in this tab (v${version})`,
    criteriaToRevisitLabel: "Criteria to revisit",
    recommendedNextPrefix: "Recommended next case",
    recommendTargetSkill: (skillLabel: string) => `Targets ${skillLabel} from your self-review.`,
    recommendUntried: "Next untried case in the guided sequence.",
    recommendCatalogCycle: "Next case in the catalog cycle.",
    blockedTryAgainTitle: "Open Case brief to discard or finish your active case first.",
    viewNextCase: "View next case",
    aiSuggestHeading: "AI rubric suggestion (optional)",
    aiSuggestDesc:
      "Runs a quote-grounded check against your submitted drafts without changing self-review unless applied.",
    aiPassCodeLabel: "Sprint Pass code (optional)",
    aiPassCodePlaceholder: "Leave blank unless a pilot pass code is required",
    aiSuggestButton: "Get AI rubric suggestion",
    aiSuggestLoading: "Checking against rubric...",
    aiPassRequiredError:
      "A valid Interview Sprint Pass code is required for live AI rubric suggestions.",
    aiPassExpiredError:
      "This Interview Sprint Pass code has expired after its 14-day window.",
    aiPassQuotaError:
      "This Interview Sprint Pass code has reached its 40-evaluation limit.",
    aiSuggestionPreviewBadge: "AI suggestion",
    aiSavedSuggestionSuffix: " (AI suggestion)",
    aiApplyButton: "Apply suggestion",
    aiAppliedNote: "Applied",
    aiCostPrefix: "Est. inference cost",
    aiFilteredQuotesNote: (n: number) =>
      `${n} unverified model quote(s) rejected automatically.`,
  },
  vi: {
    libraryTitle: "Phỏng vấn Case",
    backHome: "Về trang chủ",
    unavailableHeading: "Không mở được bài case",
    dismiss: "Đóng thông báo",
    storageNoticeHeading: "Lưu ý lưu trữ",
    recoveryNoticeHeading: "Thông báo khôi phục",
    storageScopeAria: "Phạm vi lưu trữ dữ liệu",
    paymentsCasesHeading: "Các bài Case Quyết định PM",
    guidedPracticeBadge: "Chuỗi luyện tập có hướng dẫn",
    notStartedStatus: "Chưa bắt đầu trong tab này",
    inProgressPrefix: "Đang làm dở",
    completedRunsSuffix: (count: number) => `Đã hoàn thành ${count} lượt trong tab này`,
    olderVersionStatus: "Bản lưu từ phiên bản case cũ hơn",
    reviewButton: "Xem lại",
    resumeCaseButton: "Làm tiếp",
    viewCaseButton: "Mở bài case",
    tabLocalControlsTitle: "Quản lý dữ liệu cục bộ trên tab",
    tabLocalControlsDesc:
      "Xóa dữ liệu case sẽ xóa bản nháp đang mở, các lượt đã hoàn thành và tự đánh giá trong tab này mà không đụng tới lịch sử làm đề trắc nghiệm.",
    clearCaseDataButton: "Xóa dữ liệu case",
    clearModalTitle: "Xóa toàn bộ dữ liệu case trong tab này?",
    clearModalBody:
      "Thao tác này xóa vĩnh viễn bản nháp đang dở, phần tự chấm theo tiêu chí và lịch sử hoàn thành case trong tab hiện tại. Lịch sử thi trắc nghiệm và ghi chú framework vẫn được giữ nguyên.",
    cancel: "Hủy",
    confirmClear: "Xác nhận xóa",
    caseLibraryButton: "Thư viện Case",
    incompatibleHeading: "Bản lưu không tương thích",
    discardSavedRecord: "Xóa bản lưu cũ",
    anotherCaseHeading: "Đang có một bài case khác làm dở trong tab này",
    anotherCaseBody:
      "Hãy hoàn tất hoặc hủy lượt đang làm dở trước khi mở bài case này. Việc mở lại kết quả đánh giá cũ không làm mất bản nháp hiện tại.",
    resumeCurrentCase: "Làm tiếp bài đang dở",
    discardAndStart: "Hủy bài cũ và bắt đầu mới",
    howWorksHeading: "Cách luyện bài tập này",
    howWorksSteps: [
      "Hỏi đội Engineering hoặc Analytics lấy thêm dữ kiện còn thiếu trước khi chốt quyết định.",
      "Chọn phương án hành động sát nhất và viết khuyến nghị tạm thời kèm bằng chứng.",
      "Trả lời một câu hỏi phản biện trực diện, rồi giải quyết câu hỏi vận dụng sang tình huống tương tự.",
      "Tự đối chiếu bài viết trước và sau phản biện với thang tiêu chí chuẩn.",
    ],
    tryAgain: "Luyện lại",
    startCase: "Bắt đầu làm case",
    replaceModalTitle: "Hủy bài case đang làm dở để bắt đầu bài này?",
    replaceModalBody:
      "Bản nháp chưa hoàn thành và các dữ kiện bạn đã mở ở bài case kia sẽ mất. Các lượt đã hoàn thành trước đó vẫn giữ nguyên.",
    stepMeta: (stepNumber: number, label: string) => `Bước ${stepNumber} / 4 · ${label}`,
    discardCase: "Hủy lượt đang làm",
    stepperAria: "Các bước giải bài case",
    incidentBriefHeading: "Bối cảnh sự cố",
    metricsRegionAria: "Bảng số liệu ban đầu",
    askHeading: "Hỏi thêm dữ kiện",
    requestedCounter: (revealed: number, total: number) => `Đã hỏi ${revealed}/${total}`,
    requestedBadge: "Đã mở",
    revealedFactsAria: "Các dữ kiện đã được cung cấp",
    phaseInitial: "Vòng trả lời đầu",
    phaseRevision: "Vòng phản biện",
    getHintButton: "Xem gợi ý",
    hintTitle: (phaseLabel: string) => `Gợi ý (${phaseLabel})`,
    announcedFact: (q: string, r: string) => `Đã mở dữ kiện cho câu hỏi ${q}: ${r}`,
    focusedFact: (q: string) => `Đã chuyển tới câu trả lời sẵn có cho mục ${q}.`,
    announcedHint: (hint: string) => `Đã mở gợi ý: ${hint}`,
    initialHeading: "Khuyến nghị ban đầu",
    stanceLegend: "Phương án hành động sát nhất",
    yourRecLabel: "Khuyến nghị của bạn",
    yourRecPlaceholder:
      "Nêu rõ khuyến nghị, số liệu hoặc bằng chứng làm căn cứ và điều kiện nào sẽ khiến bạn đổi quyết định.",
    submitRecButton: "Gửi khuyến nghị",
    reviseHeading: "Phản biện và chỉnh sửa",
    lockedInitialStance: "Phương án đã chọn lúc đầu",
    followUpChallenge: "Câu hỏi phản biện",
    revisedRecLabel: "Khuyến nghị sau khi rà lại",
    revisedRecHelp:
      "Trả lời thẳng vào câu phản biện để cập nhật quyết định, hoặc bảo vệ quan điểm ban đầu bằng lập luận chặt hơn.",
    revisedRecPlaceholder: "Viết phần điều chỉnh hoặc bảo vệ lập luận bằng tiếng Việt hoặc tiếng Anh.",
    submitRevisionButton: "Gửi bản chỉnh sửa",
    transferHeading: "Câu hỏi vận dụng",
    transferLabel: "Câu trả lời vận dụng của bạn",
    transferPlaceholder: "Giải thích nguyên tắc hoặc chỉ số bạn sẽ áp dụng trong tình huống này.",
    skipQuestion: "Bỏ qua câu này",
    submitResponse: "Gửi câu trả lời",
    discardModalTitle: "Hủy lượt làm case hiện tại?",
    discardModalBody:
      "Bản nháp hiện tại và danh sách dữ kiện đã mở cho lượt này sẽ bị xóa. Lịch sử case đã xong và bài thi trắc nghiệm không bị ảnh hưởng.",
    confirmDiscard: "Xác nhận hủy",
    reviewMetaPrefix: "Đánh giá Case",
    caseBriefButton: "Tóm tắt đề bài",
    beforeAfterHeading: "Quyết định trước và sau phản biện",
    completedInTabBadge: "Đã hoàn thành trong tab này",
    completedRunBadge: "Lượt đã hoàn thành",
    selectedStanceLabel: "Phương án đã chọn",
    challengeLabel: "Phản biện đặt ra",
    noneText: "Chưa chọn",
    factsBeforeInitialHeading: (n: number) => `Dữ kiện đã hỏi trước khi chốt ban đầu (${n})`,
    factsBeforeInitialEmpty: "Bạn chưa hỏi dữ kiện nào trước khi nộp bài lần đầu.",
    factsDuringRevisionHeading: (n: number) => `Dữ kiện hỏi thêm ở vòng phản biện (${n})`,
    factsDuringRevisionEmpty: "Bạn không hỏi thêm dữ kiện mới ở vòng phản biện.",
    unusedFactsHeading: (n: number) => `Dữ kiện chưa hỏi tới (${n})`,
    unusedFactsEmpty: "Bạn đã khai thác toàn bộ dữ kiện của bài.",
    hintUsedLabel: "Gợi ý đã dùng",
    hintDuringInitial: "Trong vòng thu thập dữ kiện đầu",
    hintDuringRevision: "Trong vòng phản biện",
    noHintUsed: "Không dùng gợi ý",
    unsupportedLeapHeading: "Bước nhảy suy luận cần tránh",
    rubricHeading: "Tự chấm bài theo thang tiêu chí",
    selfReviewSourceBadge: "Nguồn: Tự đánh giá",
    rubricHelp: (unassessedLabel: string) =>
      `Chấm trung thực từng tiêu chí dựa trên đúng câu chữ bạn đã viết. Giữ trạng thái "${unassessedLabel}" không bao giờ bị tính là trượt.`,
    savedStatusPrefix: "Đã lưu",
    selfRatingForPrefix: "Tự chấm tiêu chí",
    blockedByInitialHintSuffix: " (đã khóa do dùng gợi ý ở vòng đầu)",
    measurementHintNote:
      "Bạn đã mở gợi ý liên quan tới đo lường ở vòng đầu nên tiêu chí này chỉ chọn được mức sau gợi ý hoặc chưa nêu được.",
    quoteSourceLabel: "Trích từ bài",
    initialTextOption: "Bài viết đầu",
    revisionTextOption: "Bản chỉnh sửa",
    selectablePassagesAria: (skillLabel: string) => `Các câu có sẵn để chọn cho tiêu chí ${skillLabel}`,
    supportingPassageFromInitial: "Đoạn bằng chứng trích nguyên văn từ bài viết đầu",
    supportingPassageFromRevision: "Đoạn bằng chứng trích nguyên văn từ bản chỉnh sửa",
    quotePlaceholder: "Dán hoặc chạm chọn một câu bên trên từ bài làm của bạn",
    highlightSelectionError:
      "Hãy bôi đen một cụm từ trong bài bạn đã nộp trước, hoặc chạm chọn nhanh một câu ở bên trên.",
    useSelectedText: "Lấy đoạn vừa bôi đen",
    saveRating: "Lưu đánh giá",
    missingElementLabel: "Điểm còn thiếu so với tiêu chí này",
    missingElementPlaceholder: "Ghi rõ phép tính, giới hạn suy luận hoặc guardrail bạn đã bỏ sót",
    workedHeading: "Chuỗi lập luận & phép tính chuẩn",
    referenceMathBadge: "Toán tham chiếu",
    defensibleAnswerHeading: "Một phương án trả lời vững",
    altAnswersHeading: "Hướng tiếp cận thay thế hợp lệ",
    transferCheckHeading: "Kiểm tra câu vận dụng",
    transferSelfCheckLabel: "Tự rà câu vận dụng",
    appliedRule: "Đã áp dụng đúng nguyên tắc",
    needsMoreWork: "Cần rèn thêm",
    skippedTransferCopy: "Đã bỏ qua, chưa ghi nhận câu trả lời vận dụng trong lượt này.",
    whatToLookForHeading: "Điểm mấu chốt cần nắm",
    nextStepHeading: "Bước luyện tiếp theo",
    sameVersionHeading: (version: number) => `So sánh các lượt cùng phiên bản (v${version})`,
    criteriaToRevisitLabel: "Tiêu chí cần ôn lại",
    recommendedNextPrefix: "Bài case gợi ý tiếp theo",
    recommendTargetSkill: (skillLabel: string) =>
      `Tập trung vào nhóm kỹ năng ${skillLabel} theo kết quả tự chấm vừa rồi.`,
    recommendUntried: "Bài case tiếp theo bạn chưa làm trong chuỗi luyện tập.",
    recommendCatalogCycle: "Bài case kế tiếp trong danh sách luyện tập.",
    blockedTryAgainTitle: "Mở trang Tóm tắt đề bài để làm tiếp hoặc hủy bài case đang dở trước.",
    viewNextCase: "Mở bài tiếp theo",
    aiSuggestHeading: "Gợi ý chấm theo rubric bằng AI (tùy chọn)",
    aiSuggestDesc:
      "Đối chiếu bài bạn đã nộp theo 3 tiêu chí rubric với trích dẫn nguyên văn; chỉ lưu khi bạn bấm áp dụng.",
    aiPassCodeLabel: "Mã Sprint Pass (tùy chọn)",
    aiPassCodePlaceholder: "Bỏ trống nếu không yêu cầu mã dùng thử",
    aiSuggestButton: "Lấy gợi ý chấm bằng AI",
    aiSuggestLoading: "Đang đối chiếu với rubric...",
    aiPassRequiredError:
      "Cần mã Interview Sprint Pass hợp lệ để chạy gợi ý chấm AI trực tiếp.",
    aiPassExpiredError:
      "Mã Interview Sprint Pass này đã hết hạn sử dụng 14 ngày.",
    aiPassQuotaError:
      "Mã Interview Sprint Pass này đã dùng hết hạn mức 40 lượt đánh giá.",
    aiSuggestionPreviewBadge: "Gợi ý AI",
    aiSavedSuggestionSuffix: " (Gợi ý AI)",
    aiApplyButton: "Áp dụng gợi ý",
    aiAppliedNote: "Đã áp dụng",
    aiCostPrefix: "Chi phí suy luận ước tính",
    aiFilteredQuotesNote: (n: number) =>
      `Đã tự động loại ${n} trích dẫn không khớp nguyên văn.`,
  },
} as const;

export const CASE_SPECS_VI: readonly CaseSpec[] = [
  {
    id: "checkout-mix",
    version: 1,
    title: "Có nên rollback bản cập nhật checkout không?",
    difficulty: "medium",
    skill: "phân tích nguyên nhân gốc rễ",
    briefSummary:
      "Bản cập nhật checkout hôm qua ghi nhận tỷ lệ thanh toán thành công giảm từ 91% xuống 83%. Kiểm tra cơ cấu lượt thử, hỏi Engineering lấy thêm bối cảnh còn thiếu, bảo vệ quyết định tạm thời trước phản biện rồi điều chỉnh lại.",
    promptParagraphs: [
      "Bạn là PM phụ trách luồng checkout của một ứng dụng mua sắm. Hôm qua, đội ngũ đã phát hành trải nghiệm checkout mới. Dashboard cho thấy tỷ lệ thanh toán thành công giảm từ 91% xuống 83%. Đội Engineering có thể rollback bản cập nhật ngay bây giờ. Incident lead đang chờ khuyến nghị từ bạn.",
    ],
    startingTable: {
      headers: [
        "Loại thẻ",
        "Trước phát hành: thành công / lượt thử",
        "Sau phát hành: thành công / lượt thử",
      ],
      rows: [
        [
          "Thẻ đã lưu",
          formatLocalePair(checkoutMetrics.before.saved, "vi"),
          formatLocalePair(checkoutMetrics.after.saved, "vi"),
        ],
        [
          "Thẻ nhập mới",
          formatLocalePair(checkoutMetrics.before.new, "vi"),
          formatLocalePair(checkoutMetrics.after.new, "vi"),
        ],
        [
          "Tổng cộng",
          formatLocalePair(checkoutMetrics.before.total, "vi"),
          formatLocalePair(checkoutMetrics.after.total, "vi"),
        ],
      ],
    },
    tableNote:
      "Đây là dữ liệu giả định từ hai cửa sổ quan sát có độ dài bằng nhau. Mỗi dòng đếm số lượt thử thanh toán (payment attempt), không phải số người mua duy nhất. Hiện tại dashboard này là bằng chứng duy nhất bạn có.",
    taskHeading: "Phần trả lời · Gợi ý cấu trúc 5 phút",
    taskQuestions: [
      "Điều gì đã thay đổi? Chỉ ra các con số làm căn cứ cho giải thích của bạn.",
      "Bạn sẽ nhờ Engineering kiểm tra hạng mục nào đầu tiên? Nêu rõ kết quả kiểm tra có thể làm thay đổi quyết định của bạn ra sao.",
      "Cập nhật ngắn gọn cho incident lead: đội ngũ nên làm gì ngay lúc này, và điều kiện nào sẽ kích hoạt một quyết định khác?",
    ],
    facts: [
      {
        id: "unit",
        question: "Hệ thống định nghĩa một lượt thử (attempt) ra sao?",
        response:
          "Mỗi lần người dùng gửi yêu cầu thanh toán tính là một lượt. Hiện chưa có dữ liệu tách theo người mua duy nhất.",
      },
      {
        id: "release",
        question: "Có nhóm đối chứng (control group) để so sánh không?",
        response:
          "Hiện chỉ có dữ liệu hai khung thời gian trước và sau phát hành, không có nhóm đối chứng.",
      },
      {
        id: "eligibility",
        question: "Có kiểm tra được khả năng hiển thị tùy chọn thẻ đã lưu không?",
        response:
          "Dữ liệu về điều kiện đủ để dùng thẻ đã lưu (eligibility) và việc tùy chọn này có hiển thị trên màn hình hay không chưa được nối với dữ liệu thanh toán.",
      },
      {
        id: "segments",
        question: "Có tách số liệu theo phiên bản app hoặc thiết bị được không?",
        response:
          "Chưa có bảng tách theo chiều dữ liệu đó. Hãy nêu rõ bạn muốn so sánh giữa hai nhóm nào.",
      },
    ],
    hint: "Tính tỷ lệ thành công của từng dòng, rồi tính tỷ trọng số lượt thử của mỗi dòng trên tổng cộng.",
    stances: [
      {
        id: "rollback",
        label: "Rollback ngay lập tức",
        defaultChallengeId: "rollback",
      },
      {
        id: "close",
        label: "Đóng sự cố",
        defaultChallengeId: "close",
      },
      {
        id: "investigate",
        label: "Giữ sự cố ở trạng thái mở",
        defaultChallengeId: "investigate",
      },
    ],
    challenges: {
      rollback: "Điều kiện nào phải đúng thì việc rollback mới thực sự khắc phục được hiện tượng này?",
      close:
        "Tỷ lệ thành công ở cả hai nhóm thẻ đều ổn định. Điều đó đã đủ để loại trừ lỗi từ bản phát hành chưa?",
      investigate:
        "Phép so sánh nào có thể làm bạn đổi quyết định sớm nhất, và bạn làm gì trong lúc chờ kết quả?",
    },
    transferQuestion:
      "Tỷ lệ chuyển đổi chung của một sàn thương mại điện tử đi xuống trong khi tỷ lệ chuyển đổi trên cả mobile và desktop đều giữ nguyên. Bạn sẽ kiểm tra điều gì trước khi kết luận giao diện mới gây lỗi?",
    transferAnchor:
      "Kiểm tra sự dịch chuyển cơ cấu thiết bị (device mix) và xem liệu chính bản thiết kế mới hoặc hệ thống tracking có làm đổi cơ cấu đó hay không. Không cần thêm số liệu phụ.",
    rubric: {
      measurement: "Nêu đúng tỷ lệ hai phân khúc, dịch chuyển cơ cấu (mix shift) và mẫu số là lượt thử",
      inference: "Giải thích được về mặt số học không đồng nghĩa loại trừ lỗi bản phát hành",
      decision: "Hành động trước mắt, kiểm tra tỷ lệ hiển thị cho người dùng đủ điều kiện và ngưỡng chuyển hướng xử lý",
    },
    unsupportedLeap:
      "Khẳng định bản phát hành vô hại, hoặc kết luận lượng người mua thanh toán thành công sụt giảm dù chưa có mẫu số theo người dùng hoặc phiên mua hàng.",
    reasoningSteps: [
      `Tỷ lệ thành công của thẻ đã lưu giữ nguyên ở mức ${formatLocalePercent(checkoutMetrics.savedBeforeRate, "vi")} trước và ${formatLocalePercent(checkoutMetrics.savedAfterRate, "vi")} sau phát hành (${formatLocalePercentagePoints(checkoutMetrics.savedDeltaPp, "vi")}).`,
      `Tỷ lệ thành công của thẻ nhập mới cũng giữ nguyên ở mức ${formatLocalePercent(checkoutMetrics.newBeforeRate, "vi")} trước và ${formatLocalePercent(checkoutMetrics.newAfterRate, "vi")} sau phát hành (${formatLocalePercentagePoints(checkoutMetrics.newDeltaPp, "vi")}).`,
      `Cơ cấu lượt thử dịch chuyển mạnh: tỷ trọng thẻ nhập mới tăng từ ${formatLocalePercent(checkoutMetrics.newBeforeShare, "vi")} lên ${formatLocalePercent(checkoutMetrics.newAfterShare, "vi")} tổng số lượt thử (${formatLocalePercentagePoints(checkoutMetrics.newShareDeltaPp, "vi")}).`,
      `Do thẻ nhập mới có tỷ lệ thành công thấp hơn thẻ đã lưu 20 điểm phần trăm, tỷ lệ thành công gộp bị kéo giảm từ ${formatLocalePercent(checkoutMetrics.combinedBeforeRate, "vi")} xuống ${formatLocalePercent(checkoutMetrics.combinedAfterRate, "vi")} (${formatLocalePercentagePoints(checkoutMetrics.combinedDeltaPp, "vi")}).`,
      "Dịch chuyển cơ cấu giải thích trọn vẹn con số giảm về mặt toán học, nhưng chưa trả lời vì sao cơ cấu đổi. Một lỗi UI vẫn có thể làm ẩn tùy chọn thẻ đã lưu với người dùng đủ điều kiện, đồng thời số lượt thử không tương đương số khách hàng duy nhất.",
    ],
    defensibleAnswer:
      "Tôi giữ sự cố ở trạng thái mở và tạm dừng mở rộng rollout trong lúc kiểm tra tỷ lệ hiển thị tùy chọn thẻ đã lưu ở nhóm người dùng đủ điều kiện theo từng phiên bản app. Dịch chuyển cơ cấu giải thích con số giảm gộp, nhưng chính bản phát hành mới có thể đã gây ra dịch chuyển đó. Nếu mức hiển thị trên bản mới tụt giảm và luồng cũ vẫn ổn định, tôi sẽ rollback phần thay đổi liên quan và theo dõi đà hồi phục.",
    acceptableAlternatives:
      "Chọn rollback có khả năng đảo ngược đi kèm ước lượng mức độ ảnh hưởng hợp lý cũng thuyết phục. Riêng câu trả lời hời hợt kiểu \"tỷ lệ từng nhánh không đổi nên đóng sự cố\" là không đạt.",
  },
  {
    id: "payment-retry",
    version: 1,
    title: "Có nên tắt tính năng tự động thử lại (auto-retry) không?",
    difficulty: "medium",
    skill: "định nghĩa chỉ số & suy luận nhân quả",
    briefSummary:
      "Tính năng tự động thử lại vừa bật lên thì tỷ lệ thành công trên dashboard giảm từ 90% xuống 80%. Đội Vận hành muốn tắt ngay trong hôm nay. Hãy hỏi rõ định nghĩa chỉ số và số liệu đếm trước khi chốt phương án.",
    promptParagraphs: [
      "Đội ngũ của bạn vừa bật tính năng tự động thử lại (auto-retry) cho các giao dịch thẻ thanh toán thất bại. Tỷ lệ thành công trên dashboard giảm từ 90% xuống 80%. Bộ phận Vận hành muốn tắt retry ngay trong hôm nay. Bạn khuyến nghị gì, và kiểm tra hạng mục nào đầu tiên?",
    ],
    facts: [
      {
        id: "definition",
        question: "Dashboard tính tỷ lệ thành công theo công thức nào?",
        response:
          "Tổng số lượt thử thanh toán thành công chia cho tổng số lượt thử, tính cả các lượt thử lại.",
      },
      {
        id: "windows",
        question: "Hai mốc đang so sánh gồm những đơn hàng nào?",
        response:
          "Hai ngày liên tiếp; mỗi ngày có 1.000 đơn hàng riêng biệt bắt đầu thanh toán. Mỗi đơn được quan sát trong 24 giờ. Không có nhóm đối chứng.",
      },
      {
        id: "before",
        question: "Số liệu nền trước khi bật tính năng là bao nhiêu?",
        response:
          "1.000 lượt thử ban đầu; 900 lượt thành công. Không có lượt thử lại. Tổng cộng 900 đơn hàng riêng biệt thanh toán thành công.",
      },
      {
        id: "after",
        question: "Sau khi bật auto-retry, các con số diễn biến ra sao?",
        response:
          "1.000 lượt thử ban đầu; 900 lượt thành công. 100 đơn còn lại phát sinh thêm 150 lượt thử lại. Có 20 lượt thử lại thành công trên 20 đơn hàng khác nhau. Hệ thống dừng thử lại ngay khi ghi nhận thành công.",
      },
      {
        id: "recon",
        question: "Đã nắm thông tin về tình trạng trừ tiền trùng (duplicate debit) chưa?",
        response:
          "Chưa có dữ liệu đối soát (reconciliation). Chưa thể xác nhận cũng như chưa loại trừ được khả năng trừ tiền hai lần.",
      },
      {
        id: "cost",
        question: "Chi phí xử lý và độ trễ (latency) bị tác động thế nào?",
        response:
          "Chưa có số đo chi phí hoặc độ trễ. Hãy nêu rõ phép so sánh bạn cần kiểm tra.",
      },
    ],
    hint: "Cùng một đơn hàng có thể lặp lại bao nhiêu lần trong phép tính của dashboard này?",
    stances: [
      {
        id: "disable",
        label: "Tắt ngay lập tức",
        defaultChallengeId: "disable",
      },
      {
        id: "expand",
        label: "Mở rộng rollout",
        defaultChallengeId: "expand_safe",
        whenAllFactsRevealed: {
          factIds: ["before", "after"],
          challengeId: "expand_counts_known",
        },
      },
      {
        id: "hold",
        label: "Giữ nguyên phạm vi và kiểm tra tiếp",
        defaultChallengeId: "hold",
      },
    ],
    challenges: {
      disable:
        "Hệ quả nào đủ sức thuyết phục để tắt tính năng ngay cả khi số đơn hàng hoàn tất tăng thêm?",
      expand_safe:
        "Phép so sánh nào mới đủ cơ sở hỗ trợ kết luận nhân quả về đợt rollout này?",
      expand_counts_known:
        "Dựa vào đâu để biết chắc 20 đơn hàng vớt lại được là giá trị tăng thêm thực sự (incremental)?",
      hold: "Trong lúc chờ kết quả đối soát bạn sẽ làm gì, và tín hiệu nào làm bạn thay đổi quyết định?",
    },
    transferQuestion:
      "Sau khi bật tính năng gửi lại mã OTP, tỷ lệ thành công trên mỗi lần nhập mã giảm xuống. Bạn cần đo thêm chỉ số nào?",
    transferAnchor:
      "Đo số phiên đăng nhập hoàn tất chia cho tổng số phiên đăng nhập đủ điều kiện đã bắt đầu trong cùng khung thời gian quan sát. Không gộp chung mỗi lần nhập thử mã OTP với một phiên đăng nhập.",
    rubric: {
      measurement: "Tách bạch lượt thử (attempt) với đơn hàng (order); nêu đúng cả tỷ lệ theo lượt thử (80%) lẫn tỷ lệ theo đơn hàng (90% lên 92%)",
      inference: "So sánh hai ngày liên tiếp chưa chứng minh mức tăng nhân quả; tách riêng rủi ro chưa rõ",
      decision: "Hành động với phạm vi rollout, guardrail chống trừ tiền trùng và tiêu chí dừng hoặc mở rộng",
    },
    unsupportedLeap:
      "Coi số đếm qua hai ngày liên tiếp là bằng chứng tăng trưởng nhân quả hoặc mặc nhiên cho rằng không có ca trừ tiền trùng trước khi hoàn tất đối soát.",
    reasoningSteps: [
      `Mỗi đơn hàng có một lượt thử đầu tiên. Mốc nền: ${formatLocaleInt(retryMetrics.beforeSuccesses, "vi")} / ${formatLocaleInt(retryMetrics.beforeAttempts, "vi")} = ${formatLocalePercent(retryMetrics.beforePerAttemptRate, "vi")} trên cả lượt thử lẫn đơn hàng riêng biệt.`,
      `Sau khi bật auto-retry: ${formatLocaleInt(retryMetrics.afterSuccesses, "vi")} / ${formatLocaleInt(retryMetrics.afterAttempts, "vi")} = ${formatLocalePercent(retryMetrics.afterPerAttemptRate, "vi")} tính trên mỗi lượt thử (${formatLocalePercentagePoints(retryMetrics.perAttemptDeltaPp, "vi")}).`,
      `Tính theo từng đơn hàng riêng biệt trong cửa sổ ${retryMetrics.observationHours} giờ: ${formatLocaleInt(retryMetrics.afterSuccesses, "vi")} / ${formatLocaleInt(retryMetrics.afterOrders, "vi")} = ${formatLocalePercent(retryMetrics.afterPerOrderRate, "vi")} (${formatLocalePercentagePoints(retryMetrics.perOrderDeltaPp, "vi")}).`,
      "Quan sát thấy 20 ca thử lại thành công qua hai ngày liên tiếp không có nhóm đối chứng chưa tạo thành ước lượng nhân quả, và việc chưa thấy khiếu nại trừ trùng không chứng minh quá trình quyết toán (settlement) đã an toàn.",
    ],
    defensibleAnswer:
      "Giữ nguyên phạm vi hiện tại, chưa mở rộng rollout. Dashboard đang đếm theo lượt thử; tỷ lệ hoàn tất trên mỗi đơn hàng tăng từ 90% lên 92%, nhưng so sánh giữa hai ngày khác nhau chưa phải thử nghiệm có đối chứng. Cần kiểm tra rủi ro trừ tiền trùng, chi phí retry và thời gian hoàn tất thanh toán. Ngắt ngay cơ chế retry tự động nếu phát hiện trừ tiền trùng hoặc tác động xấu thực tế. Nếu đối soát sạch, chạy đối chiếu tập đơn đủ điều kiện với một nhóm holdout phù hợp trước khi nhân rộng.",
    acceptableAlternatives:
      "Có thể chấp nhận phương án tạm dừng có chọn lọc nếu ứng viên giải thích thuyết phục vì sao rủi ro lớn hơn lợi ích và nêu rõ điều kiện bật lại an toàn.",
  },
  {
    id: "duplicate-charge",
    version: 1,
    title: "Chúng ta có đang trừ tiền khách hàng hai lần không?",
    difficulty: "hard",
    skill: "xử lý sự cố vận hành",
    briefSummary:
      "CSKH nhận 12 phản ánh nghi bị trừ tiền hai lần sau bản cập nhật checkout và Vận hành muốn hoàn tiền ngay cả 12 ca. Hãy phân loại từng ca, xác định biên độ tỷ lệ sự cố sát thực tế và kiểm soát rủi ro đang phát sinh.",
    promptParagraphs: [
      "Bộ phận CSKH nhận 12 phản ánh của khách nghi bị trừ tiền hai lần sau một bản cập nhật checkout. Đội Vận hành muốn hoàn tiền ngay cho toàn bộ 12 trường hợp. Bạn là PM trực sự cố. Bạn làm gì đầu tiên và thông báo với khách hàng ra sao?",
    ],
    facts: [
      {
        id: "scope",
        question: "Quy mô tập đơn hàng liên quan là bao nhiêu?",
        response:
          "Cửa sổ quan sát ghi nhận 10.000 đơn hàng hoàn tất. 12 phản ánh ứng với 12 đơn hàng riêng biệt trong cửa sổ đó. Hệ thống chưa hoàn tất đối soát toàn bộ.",
      },
      {
        id: "status",
        question: "Những trường hợp nào đã được xác minh cụ thể?",
        response:
          "5 đơn hàng có hai khoản ghi nợ đã quyết toán (settled debit) cho một giao dịch mua. 3 đơn có một khoản đã quyết toán kèm một lệnh ủy quyền đang treo (pending authorization). 4 đơn còn lại chưa xác minh xong.",
      },
      {
        id: "path",
        question: "Các ca xác nhận lỗi có tập trung ở luồng nào không?",
        response:
          "Toàn bộ các ca xác nhận trừ tiền trùng đều đi qua luồng checkout mới. Chưa có số liệu tổng lưu lượng (exposure) theo từng luồng. Riêng chi tiết này chưa đủ kết luận nguyên nhân.",
      },
      {
        id: "previous",
        question: "Trước đó đã có xử lý hoàn hay hủy giao dịch nào chưa?",
        response:
          "Hiện chưa có danh sách xác nhận các lệnh hoàn tiền (refund) hoặc hủy ủy quyền (reversal) đã thực hiện trước đó. Người phụ trách vận hành có thẩm quyền có thể tra soát phần này.",
      },
      {
        id: "controls",
        question: "Đội ngũ có thể bật tắt nút điều khiển nào ngay lúc này?",
        response:
          "Engineering có thể tạm dừng lưu lượng mới đi vào luồng vừa sửa trong khi vẫn giữ luồng cũ hoạt động bình thường. CSKH có thể gửi cập nhật riêng cho từng trạng thái ca.",
      },
    ],
    hint: "Những phản ánh nào chứng minh chắc chắn có hai khoản trừ tiền thật đã quyết toán, còn ca nào mới chỉ nhìn giống vậy?",
    stances: [
      {
        id: "all",
        label: "Hoàn tiền toàn bộ 12 phản ánh",
        defaultChallengeId: "all",
      },
      {
        id: "wait",
        label: "Chờ điều tra xong toàn bộ",
        defaultChallengeId: "wait",
      },
      {
        id: "triage",
        label: "Khoanh vùng và xử lý theo từng trạng thái",
        defaultChallengeId: "triage",
      },
    ],
    challenges: {
      all: "Sẽ ra sao nếu một số giao dịch tưởng như bị trừ hai lần thực chất không bao giờ quyết toán hoặc đã hủy ủy quyền từ trước?",
      wait: "Bạn chặn rủi ro phát sinh thêm ca mới bằng cách nào, và hỗ trợ khách hàng đã có bằng chứng trừ tiền trùng ra sao?",
      triage:
        "Cần bằng chứng nào trước khi chạy từng phương án xử lý, và điều kiện gì cho phép mở lại luồng mới?",
    },
    transferQuestion:
      "Một đơn hàng nhận tới hai thông báo giao vận. Điều đó đã chứng minh hai kiện hàng được gửi đi chưa?",
    transferAnchor:
      "Cần đối chiếu ở cấp đơn hàng thông qua mã vận đơn riêng biệt và bằng chứng bàn giao vật lý thực tế thay vì chỉ đếm số tin nhắn thông báo.",
    rubric: {
      measurement:
        "Tách rạch ròi số ca phản ánh, ca trừ trùng đã quyết toán, lệnh tạm giữ (hold) và ca chưa rõ; chốt mẫu số trước khi nêu tỷ lệ",
      inference:
        "Ca lỗi dồn vào một luồng chưa phải chứng cứ nhân quả; phân biệt cận dưới đã xác minh với tỷ lệ sự cố cuối cùng",
      decision:
        "Khoanh vùng ngăn lỗi mới, kiểm tra lịch sử hoàn/hủy, cập nhật khách theo đúng từng nhóm và tiêu chí mở lại luồng",
    },
    unsupportedLeap:
      "Kết luận luồng mới gây lỗi chỉ dựa vào việc các ca tập trung ở đó khi thiếu số lượng exposure theo từng luồng, lấy số ca phản ánh làm tỷ lệ sự cố cuối cùng, hoặc cam kết mốc thời gian hoàn tiền chưa được kiểm chứng.",
    reasoningSteps: [
      `12 đơn phản ánh phân rã thành ${duplicateMetrics.confirmedDouble} ca xác nhận trừ hai lần đã quyết toán + ${duplicateMetrics.holdOnly} lệnh ủy quyền đang treo (hold) + ${duplicateMetrics.unresolved} ca chưa rõ trạng thái = ${duplicateMetrics.categorizedTotal} đơn hàng riêng biệt.`,
      `Trên tổng ${formatLocaleInt(duplicateMetrics.completedOrders, "vi")} đơn hàng hoàn tất: tỷ lệ phản ánh = ${formatLocalePercent(duplicateMetrics.reportedOrderRate, "vi", 2)}; tỷ lệ xác nhận trừ tiền trùng đã biết = ${formatLocalePercent(duplicateMetrics.confirmedLowerBoundRate, "vi", 2)}, đây là cận dưới đã xác minh chứ không phải tỷ lệ sự cố cuối cùng.`,
      "Khi thiếu mẫu số exposure theo từng luồng checkout, việc mọi ca dồn vào luồng mới chưa tính được rủi ro tương đối (relative risk) và chưa chứng minh quan hệ nhân quả.",
      "Phải khoanh vùng (tạm ngắt lưu lượng vào luồng vừa thay đổi), kiểm tra lịch sử hoàn tiền/hủy ủy quyền trước đó, giải thích tách bạch khoản trừ thật với lệnh tạm giữ hạn mức, giao người phụ trách và mốc hẹn cập nhật cho nhóm chưa rõ, đồng thời đối soát hết toàn bộ tập đơn đã đi qua luồng mới trước khi hoàn tiền hàng loạt hay mở lại.",
    ],
    defensibleAnswer:
      "Tạm ngắt lưu lượng mới vào luồng vừa cập nhật và giữ luồng cũ hoạt động bình thường. Nhờ đội Vận hành rà soát các lệnh hoàn/hủy trước đó trước khi hoàn một giao dịch bị trùng cho từng ca trong 5 ca đã xác nhận trừ tiền hai lần theo đúng quy trình. Giải thích riêng bản chất lệnh tạm giữ cho 3 ca pending authorization; gắn người phụ trách kèm mốc thời gian cập nhật cho 4 ca chưa rõ. Đối soát toàn bộ phần đơn hàng còn lại từng đi qua luồng mới, yêu cầu đủ đối soát sạch và theo dõi phục hồi ổn định mới mở lại.",
    acceptableAlternatives:
      "Chỉ khoanh vùng lưu lượng tới một nhóm người dùng được chứng minh hoàn toàn không chịu ảnh hưởng nếu đủ bằng chứng cách ly. Không tự giả định nhóm an toàn đó đương nhiên tồn tại.",
  },
  {
    id: "discovery-signal-trap",
    version: 1,
    title: "Có nên xây đồng bộ Jira để cứu chuyển đổi bản dùng thử?",
    difficulty: "medium",
    skill: "khám phá khách hàng và lọc nhiễu tín hiệu",
    briefSummary:
      "Tỷ lệ chuyển đổi từ dùng thử sang trả phí giảm từ 24% xuống 18%. Khảo sát người rời bỏ cho thấy 55% chọn thiếu tích hợp, đồng thời đội Sales gửi 6 yêu cầu đồng bộ Jira từ khách doanh nghiệp. Hãy mổ xẻ phễu và sai lệch mẫu trước khi chốt roadmap cả quý.",
    promptParagraphs: [
      "Bạn phụ trách tăng trưởng và onboarding cho một công cụ quy trình B2B. Trong một quý, tỷ lệ chuyển đổi từ bản dùng thử sang trả phí giảm từ 24% xuống 18%. Khảo sát các tài khoản dừng dùng thử ghi nhận 55% người trả lời chọn 'Thiếu tích hợp', và đội Sales chuyển tiếp 6 ghi chú khách hàng doanh nghiệp đòi đồng bộ Jira hai chiều. Đội Engineering hỏi có nên dồn toàn bộ Q1 để xây đồng bộ Jira hay không.",
    ],
    startingTable: {
      headers: [
        "Chỉ số",
        "Quý trước",
        "Quý hiện tại",
      ],
      rows: [
        [
          "Chuyển đổi dùng thử sang trả phí",
          `${formatLocalePair([discoveryMetrics.priorQuarter.paid, discoveryMetrics.priorQuarter.trials], "vi")} (${formatLocalePercent(discoveryMetrics.priorOverallPaidRate, "vi")})`,
          `${formatLocalePair([discoveryMetrics.currentQuarter.paid, discoveryMetrics.currentQuarter.trials], "vi")} (${formatLocalePercent(discoveryMetrics.currentOverallPaidRate, "vi")})`,
        ],
        [
          "Khảo sát rời bỏ: thiếu tích hợp",
          "Chưa thu thập",
          `${formatLocalePair([discoveryMetrics.exitSurvey.missingIntegrationsCount, discoveryMetrics.exitSurvey.respondents], "vi")} (${formatLocalePercent(discoveryMetrics.surveyMissingIntegrationsShare, "vi")})`,
        ],
        [
          "Yêu cầu từ khách doanh nghiệp",
          "2 yêu cầu",
          "6 yêu cầu (đồng bộ Jira)",
        ],
      ],
    },
    tableNote:
      "Đây là số liệu giả định. Bảng tóm tắt ban đầu chỉ hiển thị các con số tổng hợp cho tới khi bạn hỏi thêm dữ kiện từ Analytics, Support hoặc Sales.",
    taskHeading: "Lượt của bạn · Gợi ý 5 phút",
    taskQuestions: [
      "Khoảng trống bằng chứng nào có thể khiến tín hiệu 55% từ khảo sát bị lệch?",
      "Bạn sẽ hỏi đội Analytics và Support kiểm tra gì trước khi cắt quý làm tích hợp lớn?",
      "Nêu khuyến nghị cho Engineering và Sales, kèm phép kiểm discovery nào sẽ làm bạn đổi quyết định.",
    ],
    facts: [
      {
        id: "funnel",
        question: "Chuyển đổi bên trong phễu dùng thử rớt ở bước nào?",
        response: `Tỷ lệ hoàn tất thiết lập workspace ngày đầu giảm từ ${discoveryMetrics.priorQuarter.activated} / ${discoveryMetrics.priorQuarter.trials} (${formatLocalePercent(discoveryMetrics.priorActivationRate, "vi")}) xuống ${discoveryMetrics.currentQuarter.activated} / ${discoveryMetrics.currentQuarter.trials} (${formatLocalePercent(discoveryMetrics.currentActivationRate, "vi")}). Trong nhóm đã hoàn tất thiết lập, tỷ lệ nâng cấp trả phí thực tế tăng nhẹ từ ${formatLocalePercent(discoveryMetrics.priorPaidGivenActivatedRate, "vi", 1)} lên ${formatLocalePercent(discoveryMetrics.currentPaidGivenActivatedRate, "vi", 1)}.`,
      },
      {
        id: "survey_bias",
        question: "Khảo sát gửi cho ai và có những lựa chọn nào?",
        response: `Khảo sát chỉ gửi cho ${discoveryMetrics.exitSurvey.invitedUpmarket} admin doanh nghiệp đã từng kết nối xong SSO. Chỉ ${discoveryMetrics.exitSurvey.respondents} trên tổng số ${discoveryMetrics.exitSurvey.churnedTrials} lượt dùng thử rời bỏ (${formatLocalePercent(discoveryMetrics.surveyResponseCoverageOfChurn, "vi", 1)}) trả lời, và danh sách câu hỏi không có lựa chọn 'Bị chặn ở bước nhập CSV hoặc phân quyền ban đầu'.`,
      },
      {
        id: "segment_mix",
        question: "Cơ cấu nguồn dùng thử hoặc bước onboarding có thay đổi gì không?",
        response:
          "Số tài khoản SMB tự đăng ký tăng sau chiến dịch mới, đồng thời vào tuần thứ 2 của quý, đội Engineering phát hành lớp kiểm tra quyền CSV và SSO nghiêm ngặt hơn ở bước 2 mà chưa gắn cảnh báo rớt từng bước.",
      },
      {
        id: "enterprise_deals",
        question: "Cả 6 hợp đồng doanh nghiệp đó có đúng là chỉ kẹt ở đồng bộ Jira không?",
        response:
          "4 trong 6 khách hàng hoàn tất rà soát bảo mật ngay sau khi xin xuất webhook; 2 khách còn lại chưa từng mở nhóm thử nghiệm thật. Chưa khách nào chạy qua bước kiểm tra thiết lập mới.",
      },
    ],
    hint: "Tách bước kích hoạt thiết lập ban đầu khỏi bước chuyển đổi sau kích hoạt, rồi xem ai đã vắng mặt trong 40 phiếu khảo sát.",
    stances: [
      {
        id: "build_jira",
        label: "Chốt Q1 làm đồng bộ Jira hai chiều",
        defaultChallengeId: "build_jira",
      },
      {
        id: "fix_activation",
        label: "Hoãn cam kết Jira, xử lý điểm rớt thiết lập trước",
        defaultChallengeId: "fix_activation",
        whenAllFactsRevealed: {
          factIds: ["funnel", "survey_bias", "enterprise_deals"],
          challengeId: "fix_activation_verified",
        },
      },
      {
        id: "run_discovery",
        label: "Chạy discovery không lệch mẫu trước khi khóa roadmap",
        defaultChallengeId: "run_discovery",
      },
    ],
    challenges: {
      build_jira:
        "Kể cả khi đồng bộ Jira ra mắt đúng hạn, 300 tài khoản rớt ngay bước thiết lập ngày đầu vốn chưa bao giờ chạm tới trang cài đặt tích hợp sẽ ra sao?",
      fix_activation:
        "Đội Sales khẳng định trì hoãn Jira sẽ mất 6 hợp đồng lớn. Bạn kiểm chứng mức sẵn sàng mua thật của nhóm doanh nghiệp bằng cách nào mà không bỏ đói phần sửa onboarding?",
      fix_activation_verified:
        "Bạn đã tách rõ lỗi thiết lập khỏi sai lệch khảo sát. Làm sao gỡ tắc onboarding nhanh đồng thời kiểm tra xem khách doanh nghiệp có thực sự trả tiền cho đồng bộ Jira hay không?",
      run_discovery:
        "Đội Engineering đang trống 3 ngày trước buổi chốt sprint. Bạn sẽ cắt lớp dữ liệu hành vi nào và phỏng vấn 5 khách hàng theo kịch bản gì trước giờ khóa kế hoạch?",
    },
    transferQuestion:
      "Một đội thanh toán B2B thấy khảo sát NPS đồng loạt đòi giao diện tối, trong khi ticket hỗ trợ dồn ứ ở lỗi hết thời gian chờ khi xuất đối soát. Làm sao tránh để khảo sát lệch mẫu lái sai roadmap?",
    transferAnchor:
      "Kiểm tra tỷ lệ phản hồi và khung chọn mẫu trước, đối chiếu tần suất lỗi hành vi của nhóm không trả lời khảo sát, và kiểm chứng mức sẵn sàng trả tiền hoặc điểm tắc quy trình trước khi làm tính năng trang trí.",
    rubric: {
      measurement:
        "Nhóm đã kích hoạt giữ ổn định (34,3% lên 36%), bước thiết lập rớt mạnh (70% xuống 50%), và mẫu số khảo sát 40/492",
      inference:
        "Sai lệch khung chọn mẫu và yêu cầu tính năng chưa phải cơ chế gây rớt chuyển đổi",
      decision:
        "Tạm dừng cam kết Jira cả quý, sửa kèm đo bước thiết lập và kiểm chứng hợp đồng qua webhook nhẹ",
    },
    unsupportedLeap:
      "Coi 22 phiếu trong khảo sát 40 người thuộc nhóm doanh nghiệp (chỉ chiếm 4,5% trên tổng 492 lượt rời bỏ) hoặc 6 ghi chú từ Sales là bằng chứng đồng bộ Jira gây tụt 6 điểm phần trăm chuyển đổi.",
    reasoningSteps: [
      `Tỷ lệ chuyển đổi chung giảm từ ${formatLocalePercent(discoveryMetrics.priorOverallPaidRate, "vi")} xuống ${formatLocalePercent(discoveryMetrics.currentOverallPaidRate, "vi")} (${formatLocalePercentagePoints(discoveryMetrics.overallPaidDeltaPp, "vi")}).`,
      `Tách phễu cho thấy tỷ lệ hoàn tất thiết lập giảm từ ${formatLocalePercent(discoveryMetrics.priorActivationRate, "vi")} xuống ${formatLocalePercent(discoveryMetrics.currentActivationRate, "vi")} (${formatLocalePercentagePoints(discoveryMetrics.activationDeltaPp, "vi")}), trong khi nhóm đã kích hoạt vẫn trả phí ổn định ở mức ${formatLocalePercent(discoveryMetrics.currentPaidGivenActivatedRate, "vi", 1)} so với ${formatLocalePercent(discoveryMetrics.priorPaidGivenActivatedRate, "vi", 1)}.`,
      `Con số 55% 'Thiếu tích hợp' chỉ phủ ${discoveryMetrics.exitSurvey.missingIntegrationsCount} trên ${discoveryMetrics.exitSurvey.churnedTrials} lượt rời bỏ (${formatLocalePercent(discoveryMetrics.missingIntegrationsShareOfAllChurn, "vi", 1)}) vì khảo sát chỉ hỏi admin đã qua SSO và bỏ sót lựa chọn lỗi thiết lập.`,
      "Sửa cổng kiểm tra quyền ở bước 2 giải quyết đúng nút thắt nhân quả; yêu cầu đồng bộ Jira cần qua bước kiểm chứng thương mại (như xuất webhook hoặc cam kết pilot có ràng buộc) trước khi chiếm toàn bộ năng lực quý.",
    ],
    defensibleAnswer:
      "Chưa chốt toàn bộ Q1 cho đồng bộ Jira hai chiều. Dữ liệu phễu cho thấy nhóm hoàn tất thiết lập vẫn chuyển đổi trả phí tới 36%, trong khi bước thiết lập ngày đầu rớt 20 điểm phần trăm từ 70% xuống 50%. Tín hiệu 55% ở khảo sát chỉ đại diện cho 22 phản hồi thuộc nhóm doanh nghiệp trên 492 lượt rời bỏ và thiếu phương án báo lỗi cài đặt. Tôi sẽ ưu tiên kiểm tra và gỡ tắc cổng quyền bước 2, gắn đo lường drop-off từng bước, phỏng vấn nhóm không kích hoạt, đồng thời kiểm chứng 6 cơ hội doanh nghiệp bằng xuất webhook nhẹ kèm tiêu chí pilot rõ ràng trước khi mở dự án Jira.",
    acceptableAlternatives:
      "Chạy chẩn đoán 48 giờ kết hợp phỏng vấn 8 người dùng không trả lời khảo sát trước khi chốt sprint cũng hợp lý nếu Engineering gắn đo lường onboarding ngay lập tức.",
  },
  {
    id: "roadmap-binding-constraint",
    version: 1,
    title: "Hạng mục Q1 nào trụ lại dưới trần 8 tuần kỹ sư?",
    difficulty: "hard",
    skill: "ưu tiên roadmap dưới ràng buộc cứng",
    briefSummary:
      "Nhóm chỉ có 8 tuần kỹ sư trong Q1 nhưng phải đối mặt 14 tuần yêu cầu gấp: quy định mạng thẻ phạt 45.000 USD mỗi tháng, hợp đồng gia hạn 120.000 USD ARR đòi ERP và lỗi đối soát gây rời bỏ nhóm mid-market. Hãy cắt lớp phạm vi và xếp thứ tự.",
    promptParagraphs: [
      "Bạn dẫn dắt Product cho nền tảng thu hộ B2B bước vào Q1 với tổng năng lực đúng 8 tuần kỹ sư. Ba đầu việc khẩn cấp cộng lại tới 14 tuần: (1) quy định mã hóa cryptogram của tổ chức thẻ có hiệu lực từ Tuần 6 với mức phạt 45.000 USD/tháng nếu trễ hạn, (2) gói đồng bộ ERP hai chiều mất 6 tuần cho hợp đồng gia hạn 120.000 USD ARR chốt ở Tuần 8, và (3) sửa bộ phân tích đối soát hóa đơn mất 4 tuần ảnh hưởng tới 400 khách hàng mid-market.",
    ],
    startingTable: {
      headers: [
        "Hạng mục ứng viên",
        "Công sức yêu cầu",
        "Mức độ ràng buộc & thời hạn",
      ],
      rows: [
        [
          "1. Quy định cryptogram mạng thẻ",
          `${roadmapMetrics.complianceFullWeeks} tuần kỹ sư`,
          "Phạt 45.000 USD/tháng từ Tuần 6",
        ],
        [
          "2. Đồng bộ ERP hai chiều cho doanh nghiệp",
          `${roadmapMetrics.erpFullWeeks} tuần kỹ sư`,
          "Gia hạn 120.000 USD ARR chốt Tuần 8",
        ],
        [
          "3. Sửa lỗi đối soát hóa đơn mid-market",
          `${roadmapMetrics.retentionFixWeeks} tuần kỹ sư`,
          "Ảnh hưởng 400 tài khoản; chưa có hạn cứng",
        ],
        [
          "Năng lực thực tế của Q1",
          `${roadmapMetrics.availableWeeks} tuần kỹ sư`,
          `Thiếu hụt ${roadmapMetrics.capacityDeficitWeeks} tuần kỹ sư`,
        ],
      ],
    },
    tableNote:
      "Toàn bộ con số là dữ liệu lập kế hoạch Q1 giả định. Hãy hỏi về tách phạm vi tối thiểu, phương án thay thế tạm thời, quy kết nguyên nhân rời bỏ và dự phòng sự cố trước khi chốt kế hoạch.",
    taskHeading: "Lượt của bạn · Gợi ý 5 phút",
    taskQuestions: [
      "Bạn xử lý mức thiếu hụt 6 tuần kỹ sư thế nào mà vẫn qua được các mốc pháp lý và gia hạn cứng?",
      "Dữ kiện nào về chi phí trì hoãn và doanh thu bào mòn lũy tiến làm thay đổi thứ tự giữa ERP và đối soát?",
      "Đưa ra kế hoạch Now / Next / Not-Now cho Q1, nêu rõ phần cắt bỏ và điều kiện mở lại.",
    ],
    facts: [
      {
        id: "compliance_scope",
        question: "Có bắt buộc làm đủ cả 4 tuần của quy định mạng thẻ trước Tuần 6 không?",
        response: `Chỉ phần gắn trường cryptogram trên cổng thanh toán mất ${roadmapMetrics.complianceMandateSliceWeeks} tuần là bắt buộc về mặt pháp lý trước Tuần 6 để tránh mức phạt 45.000 USD/tháng; 2 tuần còn lại là giao diện báo cáo quản trị nội bộ.`,
      },
      {
        id: "erp_workaround",
        question: "Khách hàng gia hạn 120.000 USD thực chất cần gì ở mốc Tuần 8?",
        response: `Bộ phận thu mua yêu cầu xuất sổ cái đối soát tự động hàng tuần trước Tuần 8 để ký gia hạn. Đội Engineering xác nhận lập lịch xuất CSV sổ cái kèm webhook chỉ tốn ${roadmapMetrics.erpWorkaroundWeeks} tuần kỹ sư và đáp ứng đủ checklist hợp đồng; đồng bộ hai chiều toàn phần là mong muốn cho Q2.`,
      },
      {
        id: "churn_attribution",
        question: "Tỷ lệ rời bỏ ở nhóm mid-market xuất phát trực tiếp từ lỗi đối soát lớn mức nào?",
        response: `Quý vừa qua, ${roadmapMetrics.reconciliationChurnedAccounts} trong ${roadmapMetrics.churnedMidMarketAccounts} tài khoản mid-market rời đi (${formatLocalePercent(roadmapMetrics.reconciliationChurnShare, "vi", 1)}) nêu đích danh lỗi lệch đối soát, mỗi tài khoản 500 USD MRR (mất 7.500 USD MRR mỗi tháng, tương đương 90.000 USD doanh thu năm tiếp tục chảy máu lũy tiến nếu chậm sửa).`,
      },
      {
        id: "buffer_risk",
        question: "Ước lượng công sức đáng tin cỡ nào nếu không chừa quỹ xử lý sự cố?",
        response: `Trong 4 quý gần nhất, các sự cố sản xuất đột xuất trung bình ngốn hết ${roadmapMetrics.incidentBufferWeeks} tuần kỹ sư mỗi quý của nhóm này.`,
      },
    ],
    hint: "Tách phần bắt buộc về pháp lý/hợp đồng khỏi phần đánh bóng, rồi so dòng tiền bị bào mòn lũy tiến mỗi tháng với giải pháp thay thế gọn nhẹ.",
    stances: [
      {
        id: "compliance_plus_sales",
        label: "Làm trọn quy định (4 tuần) + khởi động đồng bộ ERP (4 tuần)",
        defaultChallengeId: "compliance_plus_sales",
      },
      {
        id: "compliance_plus_retention",
        label: "Làm trọn quy định (4 tuần) + sửa đối soát (4 tuần)",
        defaultChallengeId: "compliance_plus_retention",
      },
      {
        id: "descope_and_sequence",
        label: "Cắt quy định (2 tuần) + xuất ERP (1 tuần) + đối soát (4 tuần) + đệm 1 tuần",
        defaultChallengeId: "descope_and_sequence",
        whenAllFactsRevealed: {
          factIds: ["compliance_scope", "erp_workaround", "churn_attribution"],
          challengeId: "descope_verified",
        },
      },
    ],
    challenges: {
      compliance_plus_sales:
        "Làm dở 4/6 tuần gói ERP đồng nghĩa khách hàng doanh nghiệp vẫn không dùng được ở Tuần 8 trong khi mid-market tiếp tục mất 7.500 USD MRR mỗi tháng. Làm sao tránh hỏng cả hai đầu?",
      compliance_plus_retention:
        "Nếu bỏ hẳn gia hạn Tuần 8 và không chừa tuần dự phòng sự cố, một lỗi production nhỏ sẽ đẩy phần sửa đối soát văng khỏi Q1 ra sao?",
      descope_and_sequence:
        "Sales doanh nghiệp vẫn ép làm đồng bộ ERP hai chiều ngay trong Q1. Bạn đặt ranh giới thương mại và điều kiện mở lại thế nào để phạm vi không phình quá 8 tuần?",
      descope_verified:
        "Kế hoạch cắt lớp vừa khít 8 tuần (2 + 1 + 4 + 1 = 8 tuần). Nếu phần cryptogram 2 tuần bị trượt 5 ngày ở Tuần 4, hạng mục nào phải nhường chỗ trước và vì sao?",
    },
    transferQuestion:
      "Giữa quý, một khách hàng tiềm năng đòi tính năng phân quyền SAML riêng (mất 5 tuần) để chốt hợp đồng 90.000 USD trong khi tỷ lệ kích hoạt vừa tụt 15 điểm phần trăm sau bản cập nhật tính phí. Nguyên tắc nào chặn tình trạng chạy theo việc phát sinh?",
    transferAnchor:
      "Gọi tên đúng một ràng buộc nghẽn cổ chai, kiểm tra xem giải pháp tối thiểu có qua cổng hợp đồng hay không, và xếp thứ tự theo tổn thất lũy tiến kèm danh sách Not-Now có điều kiện mở lại.",
    rubric: {
      measurement:
        "Năng lực 8 tuần so với 14 tuần yêu cầu, lát cắt 2 tuần so với 4 tuần, xuất CSV 1 tuần so với 6 tuần và tổn thất 62,5% rời bỏ (7.500 USD MRR/tháng)",
      inference:
        "Yêu cầu pháp lý và hợp đồng có thể tách lớp; rời bỏ lũy tiến khác chi phí một lần",
      decision:
        "Xếp thứ tự cryptogram Tuần 6 (2 tuần) + xuất GL CSV Tuần 8 (1 tuần) + sửa đối soát (4 tuần) + 1 tuần dự phòng, đẩy báo cáo nội bộ và ERP toàn phần sang Q2",
    },
    unsupportedLeap:
      "Chấp nhận con số 4 tuần và 6 tuần như một khối không thể chia nhỏ hoặc xếp gia hạn 120.000 USD ARR cao hơn dòng mất 90.000+ USD/năm lũy tiến mà không kiểm chứng phương án 1 tuần.",
    reasoningSteps: [
      `Tổng yêu cầu là ${roadmapMetrics.requestedTotalWeeks} tuần kỹ sư trên trần ${roadmapMetrics.availableWeeks} tuần (thiếu hụt ${roadmapMetrics.capacityDeficitWeeks} tuần), nên không thể làm trọn cả ba.`,
      `Tách nhỏ ràng buộc giúp xếp lịch chính xác: phần bắt buộc của cryptogram trước Tuần 6 chỉ tốn ${roadmapMetrics.complianceMandateSliceWeeks} tuần (cắt 2 tuần báo cáo nội bộ), còn xuất CSV sổ cái kèm webhook (${roadmapMetrics.erpWorkaroundWeeks} tuần) đủ giữ hợp đồng gia hạn 120.000 USD ARR ở Tuần 8.`,
      `Lỗi đối soát gây ra ${roadmapMetrics.reconciliationChurnedAccounts}/${roadmapMetrics.churnedMidMarketAccounts} ca rời bỏ mid-market (${formatLocalePercent(roadmapMetrics.reconciliationChurnShare, "vi", 1)}), làm mất 7.500 USD MRR/tháng (90.000 USD/năm) theo dạng bào mòn lũy tiến.`,
      `Lịch 2 tuần cryptogram + 1 tuần xuất CSV + 4 tuần sửa đối soát + 1 tuần đệm sự cố dùng đúng ${roadmapMetrics.scopedPlanTotalWeeks} tuần, vượt qua mọi hạn cứng và chặn chảy máu doanh thu.`,
    ],
    defensibleAnswer:
      "Không ôm nguyên khối 4 tuần và 6 tuần như yêu cầu ban đầu. Chốt Q1 gồm 4 phần khớp trần 8 tuần kỹ sư: (1) làm trước 2 tuần trường cryptogram bắt buộc để qua hạn Tuần 6 tránh phạt 45.000 USD/tháng (cắt 2 tuần báo cáo nội bộ vào Not-Now); (2) dành 1 tuần làm xuất CSV sổ cái kèm webhook để đạt điều kiện gia hạn 120.000 USD ở Tuần 8; (3) dồn 4 tuần sửa lỗi đối soát hóa đơn để chặn mức mất 7.500 USD MRR mỗi tháng (62,5% nguyên nhân rời bỏ mid-market); và (4) giữ 1 tuần đệm sự cố. Đẩy đồng bộ ERP hai chiều sang Q2 và chỉ mở lại sớm nếu có thêm tối thiểu hai hợp đồng doanh nghiệp ký cam kết.",
    acceptableAlternatives:
      "Hoàn tất 2 tuần pháp lý và 4 tuần đối soát trước trong khi chốt văn bản nghiệm thu giải pháp xuất CSV 1 tuần với khách doanh nghiệp ngay Tuần 1 cũng chấp nhận được nếu rủi ro kỹ thuật cao.",
  },
  {
    id: "ai-eval-launch-gate",
    version: 1,
    title: "Có nên phát hành mô hình AI hỗ trợ mới tăng +9 điểm độ chính xác?",
    difficulty: "hard",
    skill: "đánh giá AI (evals), ngưỡng an toàn và COGS suy luận",
    briefSummary:
      "Kiểm thử ngoại tuyến cho thấy mô hình suy luận mới nâng độ chính xác từ 72% lên 81%, nhưng độ trễ p95 vọt lên 4.600ms và chi phí mỗi ticket tăng lên 0,065 USD. Hãy bóc tách tỷ lệ bịa ở từng nhóm khách hàng, biên lợi nhuận ghế dùng và phương án định tuyến trước khi ra mắt.",
    promptParagraphs: [
      "Bạn là AI PM cho trợ lý chăm sóc khách hàng B2B giá 29 USD/ghế/tháng (trung bình 400 bản nháp phản hồi mỗi ghế mỗi tháng). Đội Engineering vừa benchmark một mô hình suy luận lớn hơn: điểm chất lượng ngoại tuyến tăng từ 72% lên 81% trên 500 ticket cũ, nhưng độ trễ p95 tăng từ 1.900ms lên 4.600ms và chi phí mỗi ticket tăng từ 0,015 USD lên 0,065 USD. Ban điều hành hỏi liệu thứ Hai tới có đẩy 100% lưu lượng sang mô hình mới hay không.",
    ],
    startingTable: {
      headers: [
        "Chỉ số",
        "Mô hình Flash hiện tại",
        "Mô hình Reasoning ứng viên",
      ],
      rows: [
        [
          "Độ chính xác eval ngoại tuyến",
          `${aiEvalMetrics.baseline.qualityScorePct}%`,
          `${aiEvalMetrics.candidate.qualityScorePct}%`,
        ],
        [
          "Độ trễ phản hồi p95",
          `${formatLocaleInt(aiEvalMetrics.baseline.p95LatencyMs, "vi")} ms`,
          `${formatLocaleInt(aiEvalMetrics.candidate.p95LatencyMs, "vi")} ms`,
        ],
        [
          "Chi phí mỗi bản nháp ticket",
          `$${aiEvalMetrics.baseline.costPerTicketUsd.toFixed(3)}`,
          `$${aiEvalMetrics.candidate.costPerTicketUsd.toFixed(3)}`,
        ],
      ],
    },
    tableNote:
      "Số liệu benchmark giả định. Hãy hỏi về tỷ lệ bịa theo ngành dọc, hiệu quả kinh tế theo từng ghế, tác động độ trễ và phương án fallback định tuyến trước khi chốt phát hành.",
    taskHeading: "Lượt của bạn · Gợi ý 5 phút",
    taskQuestions: [
      "Mức tăng trung bình +9 điểm phần trăm đang che giấu rủi ro thương mại và an toàn nào?",
      "Những ngưỡng eval phân mảnh và cơ chế fallback nào phải chạy trước khi mở lưu lượng thật?",
      "Nêu quyết định phát hành cụ thể kèm luật định tuyến và ngưỡng rollback rõ ràng.",
    ],
    facts: [
      {
        id: "hallucination_slice",
        question: "Kết quả eval tỷ lệ bịa theo từng nhóm ngành khách hàng ra sao?",
        response: `Tỷ lệ phát ngôn thiếu căn cứ chung tăng từ ${aiEvalMetrics.baseline.hallucinationRatePct}% lên ${aiEvalMetrics.candidate.hallucinationRatePct}%, kéo lên chủ yếu bởi nhóm fintech và y tế chịu quản lý chặt khi chạm mức ${aiEvalMetrics.candidate.regulatedHallucinationRatePct}% tự bịa trích dẫn chính sách lúc thiếu RAG grounding.`,
      },
      {
        id: "unit_economics",
        question: "Biên lợi nhuận gộp của ghế 29 USD biến động thế nào nếu mở 100%?",
        response: `Ở mức ${aiEvalMetrics.candidate.monthlyTicketsPerSeat} ticket/ghế/tháng, COGS suy luận nhảy từ $${aiEvalMetrics.baselineCogsPerSeatUsd.toFixed(2)}/ghế (biên gộp ${formatLocalePercent(aiEvalMetrics.baselineGrossMarginRate, "vi", 1)}) lên $${aiEvalMetrics.candidateCogsPerSeatUsd.toFixed(2)}/ghế (biên gộp ${formatLocalePercent(aiEvalMetrics.candidateGrossMarginRate, "vi", 1)}) trên gói 29 USD trước khi trừ phí hạ tầng và hỗ trợ.`,
      },
      {
        id: "latency_drop",
        question: "Nhân viên hỗ trợ phản ứng thế nào khi độ trễ vượt 3.000ms?",
        response:
          "Theo log dùng thử nội bộ, nhân viên hủy ngang hoặc tự viết đè tới 28% bản nháp mỗi khi thời gian sinh phản hồi vượt quá 3.200ms.",
      },
      {
        id: "routing_split",
        question: "Mọi ticket có thực sự cần mô hình suy luận nặng hơn không?",
        response:
          "Phân loại ticket cho thấy 70% yêu cầu là hỏi đáp FAQ/trạng thái đơn giản mà mô hình Flash vốn đã đạt độ chính xác 84%; chỉ 30% là ticket xử lý sự cố nhiều bước nơi mô hình mới mang lại khác biệt rõ.",
      },
    ],
    hint: "Tính COGS theo ghế tại mốc 400 ticket và tách 70% ticket thường ngày khỏi nhóm ngành chịu kiểm soát chặt.",
    stances: [
      {
        id: "ship_all",
        label: "Đẩy 100% lưu lượng vào thứ Hai dựa trên mức tăng +9 điểm",
        defaultChallengeId: "ship_all",
      },
      {
        id: "reject_all",
        label: "Từ chối mô hình mới và giữ 100% trên Flash",
        defaultChallengeId: "reject_all",
      },
      {
        id: "gated_hybrid",
        label: "Chỉ định tuyến 30% ticket phức tạp ngoài nhóm kiểm soát chặt kèm RAG và fallback",
        defaultChallengeId: "gated_hybrid",
        whenAllFactsRevealed: {
          factIds: ["hallucination_slice", "unit_economics", "routing_split"],
          challengeId: "gated_hybrid_verified",
        },
      },
    ],
    challenges: {
      ship_all:
        "Biên lợi nhuận gộp sụt từ 79,3% xuống 10,3% trong khi khách hàng tài chính/y tế đối mặt mức 9,2% bịa trích dẫn chính sách. Con số nào biện minh nổi cho rủi ro pháp lý và lỗ ròng?",
      reject_all:
        "Khách hàng doanh nghiệp đang rời bỏ vì chất lượng xử lý ca phức tạp yếu, vốn lại là chỗ 30% mô hình mới cải thiện rất rõ. Bạn giữ khách thế nào mà không đốt 4 lần COGS cho mọi ticket?",
      gated_hybrid:
        "Kể cả khi định tuyến 70/30 theo độ khó, điều gì ngăn lỗi bộ phân loại hoặc đỉnh trễ trên 3.200ms làm gián đoạn luồng làm việc và đội chi phí?",
      gated_hybrid_verified:
        "Ở tỷ lệ 70% Flash / 30% Reasoning, COGS pha trộn giảm còn 12 USD/ghế (biên gộp 58,6%) đồng thời tách riêng nhóm ngành kiểm soát chặt chờ RAG. Những cổng kiểm tự động nào bắt buộc giữ trong đợt canary 10%?",
    },
    transferQuestion:
      "Trợ lý AI review code của bạn giảm 12% cảnh báo giả nhờ dùng mô hình suy luận đắt gấp 5 lần mỗi PR và tăng độ trễ thêm 8 giây. Kiến trúc đánh giá và định tuyến nào bảo vệ cả tỷ lệ sử dụng lẫn biên lợi nhuận?",
    transferAnchor:
      "Giữ mô hình nhanh/rẻ cho các lỗi cú pháp phổ thông, chỉ gọi mô hình suy luận khi vượt ngưỡng độ phức tạp diff kèm timeout fallback cứng, và theo dõi chi phí trên mỗi nhận xét được chấp nhận song song với ngưỡng bịa.",
    rubric: {
      measurement:
        "COGS theo ghế ($6 lên $26 trên giá $29), biên gộp 79,3% xuống 10,3%, tỷ lệ bịa 9,2% ở ngành kiểm soát và tỷ trọng 70/30",
      inference:
        "Điểm trung bình +9 điểm che giấu rủi ro an toàn theo phân khúc, ngưỡng bỏ dở ở 3.200ms và sập biên lợi nhuận",
      decision:
        "Chặn phát hành 100%; chỉ mở canary 10% cho 30% ca phức tạp ngoài ngành kiểm soát kèm RAG trích dẫn, fallback về Flash ở 2.800ms và ngưỡng dừng COGS/tỷ lệ sửa tay",
    },
    unsupportedLeap:
      "Mở 100% lưu lượng production chỉ dựa vào con số trung bình +9 điểm phần trăm ngoại tuyến mà bỏ qua ngưỡng bịa theo phân khúc và bài toán COGS theo ghế.",
    reasoningSteps: [
      `Ở mức 400 ticket/ghế/tháng, mở 100% đẩy COGS suy luận từ $${aiEvalMetrics.baselineCogsPerSeatUsd.toFixed(2)} lên $${aiEvalMetrics.candidateCogsPerSeatUsd.toFixed(2)} trên mỗi ghế 29 USD, ép biên lợi nhuận gộp từ ${formatLocalePercent(aiEvalMetrics.baselineGrossMarginRate, "vi", 1)} xuống ${formatLocalePercent(aiEvalMetrics.candidateGrossMarginRate, "vi", 1)}.`,
      `Độ an toàn ở nhóm ngành quản lý chặt trượt chuẩn tại mức ${aiEvalMetrics.candidate.regulatedHallucinationRatePct}% bịa trích dẫn chính sách, đồng thời p95 latency (${aiEvalMetrics.candidate.p95LatencyMs}ms) vượt xa ngưỡng bỏ dở 3.200ms.`,
      `Vì ${Math.round(aiEvalMetrics.hybridSimpleShare * 100)}% ticket là câu hỏi đơn giản mà Flash vốn xử lý tốt, định tuyến có điều kiện kéo chi phí pha trộn xuống $${aiEvalMetrics.hybridCostPerTicketUsd.toFixed(3)}/ticket ($${aiEvalMetrics.hybridCogsPerSeatUsd.toFixed(2)}/ghế, biên ${formatLocalePercent(aiEvalMetrics.hybridGrossMarginRate, "vi", 1)}).`,
      "Chỉ phát hành sau khi khóa đủ cổng: tách nhóm ngành nhạy cảm chờ RAG trích dẫn, fallback tự động về Flash sau 2.800ms, và theo dõi tỷ lệ bị sửa đè cùng COGS trên đợt canary 10%.",
    ],
    defensibleAnswer:
      "Chưa đẩy 100% lưu lượng vào thứ Hai. Mở toàn bộ sẽ kéo biên gộp ghế 29 USD từ 79,3% xuống còn 10,3%, khiến 28% nhân viên bỏ nháp khi độ trễ vượt 3.200ms và đẩy nhóm fintech/y tế vào rủi ro 9,2% bịa trích dẫn. Thay vào đó, mở canary 10% chỉ cho 30% ticket xử lý sự cố phức tạp thuộc nhóm ngoài kiểm soát chặt (giảm COGS pha trộn xuống 12 USD/ghế), giữ 70% ca đơn giản trên Flash. Bắt buộc kèm kiểm tra trích dẫn RAG, tự động chuyển về Flash nếu quá 2.800ms và dừng mở rộng ngay nếu tỷ lệ bịa nhóm nhạy cảm vượt 2% hoặc COGS vượt 14 USD/ghế.",
    acceptableAlternatives:
      "Hoãn canary ngoài tới khi hoàn tất prompt caching và bộ kiểm trích dẫn RAG giúp tỷ lệ bịa ngành kiểm soát dưới 2% cũng là quyết định vững chắc.",
  },
  {
    id: "ai-pricing-packaging",
    version: 1,
    title: "Định giá lại gói AI không giới hạn 49 USD đang lỗ biên ra sao?",
    difficulty: "hard",
    skill: "định giá AI, đóng gói (packaging) và biên lợi nhuận gộp",
    briefSummary:
      "1.000 khách hàng đang trả gói phẳng 49 USD/tháng 'không giới hạn'. Trong khi 900 nhóm thông thường mang lại biên 88,6%, 100 tài khoản chạy batch ngốn trung bình 2.600 lượt với 104 USD COGS (-112,2% biên). Hãy thiết kế lại gói giá mà không gây làn sóng hủy gói.",
    promptParagraphs: [
      "Bạn phụ trách thương mại hóa và đóng gói cho một SaaS trích xuất tài liệu bằng AI có 1.000 tài khoản đang trả đồng hạng 49 USD/tháng gói 'Unlimited' (49.000 USD MRR). Bộ phận Tài chính báo động biên lợi nhuận gộp AI chung tụt xuống 68,5% vì một nhóm nhỏ chạy tác vụ batch xuyên đêm. Bạn cần phương án điều chỉnh giá và đóng gói cho Q2 để chặn lỗ biên mà vẫn giữ tăng trưởng.",
    ],
    startingTable: {
      headers: [
        "Phân khúc khách hàng",
        "Số tài khoản",
        "Lượt chạy TB/tháng",
        "COGS ($0,04/lượt)",
      ],
      rows: [
        [
          "Nhóm chuẩn (90%)",
          `${formatLocaleInt(aiPricingMetrics.standardAccounts, "vi")}`,
          `${aiPricingMetrics.standardAvgRuns}`,
          `$${aiPricingMetrics.standardCogsPerAccountUsd.toFixed(2)}/tài khoản`,
        ],
        [
          "Nhóm chạy batch nặng (10%)",
          `${aiPricingMetrics.powerAccounts}`,
          `${formatLocaleInt(aiPricingMetrics.powerAvgRuns, "vi")}`,
          `$${aiPricingMetrics.powerCogsPerAccountUsd.toFixed(2)}/tài khoản`,
        ],
        [
          "Tổng hàng tháng",
          `${formatLocaleInt(aiPricingMetrics.totalAccounts, "vi")}`,
          "Pha trộn",
          `$${formatLocaleInt(aiPricingMetrics.flatTotalCogsUsd, "vi")} COGS trên $${formatLocaleInt(aiPricingMetrics.flatTotalRevenueUsd, "vi")} MRR`,
        ],
      ],
    },
    tableNote:
      "Số liệu unit economics giả định. Hãy hỏi phân bổ tần suất dùng trong nhóm chuẩn, đòn bẩy caching giảm chi phí, cam kết hợp đồng hiện hành và mức sẵn sàng trả tiền (WTP).",
    taskHeading: "Lượt của bạn · Gợi ý 5 phút",
    taskQuestions: [
      "Chỉ ra độ méo biên lợi nhuận theo phân khúc ẩn sau con số biên gộp trung bình 68,5%.",
      "Những giải pháp kỹ thuật và đóng gói nào tách bạch tăng trưởng thật khỏi phần dùng vượt tải gây lỗ?",
      "Đề xuất cấu trúc gói lai (hybrid), lộ trình chuyển đổi 30 ngày và ngưỡng kiểm soát rời bỏ.",
    ],
    facts: [
      {
        id: "distribution",
        question: "Mức độ sử dụng bên trong 900 tài khoản chuẩn phân bố thế nào?",
        response:
          "95% tài khoản chuẩn dùng dưới 420 lượt/tháng; chỉ riêng 18 tài khoản trong nhóm chạy nặng đã đốt tới 60% tổng hóa đơn API qua cron job tự động.",
      },
      {
        id: "caching_lever",
        question: "Prompt caching và định tuyến mô hình có hạ chi phí mỗi lượt được không?",
        response: `Đội Engineering ước tính cache theo mẫu tài liệu lặp lại kết hợp hàng đợi batch hạ COGS trung bình từ $${aiPricingMetrics.costPerRunUsd.toFixed(3)} xuống $${aiPricingMetrics.cachedCostPerRunUsd.toFixed(3)}/lượt trong vòng 3 tuần.`,
      },
      {
        id: "wtp_signal",
        question: "Nhóm dùng nặng nói gì về giá trị nhận được và chi phí chuyển đổi?",
        response:
          "Qua 6 cuộc phỏng vấn khách hàng, nhóm chạy nặng tiết kiệm hơn 25 giờ chuyên viên mỗi tháng và sẵn sàng trả 120 đến 180 USD/tháng cho luồng batch riêng và SLA ưu tiên, còn nhóm SMB vẫn neo mạnh quanh mức 49 USD cố định dễ dự trù.",
      },
      {
        id: "contract_terms",
        question: "Hợp đồng năm hoặc điều khoản tự phục vụ có cản trở điều chỉnh giá ngay không?",
        response:
          "Gói tháng tự phục vụ cho phép cập nhật bảng giá với thông báo trước 30 ngày; hiện có 110 tài khoản trả theo năm sẽ tới kỳ gia hạn rải từ Q2 sang Q3.",
      },
    ],
    hint: "Kết hợp tối ưu chi phí ($0,04 xuống $0,015/lượt) với gói nền 49 USD bao gồm 500 lượt để giữ nguyên trải nghiệm cho hơn 90% nhóm chuẩn và thu phí theo mức dùng hoặc gói Pro Batch ở ngưỡng trên.",
    stances: [
      {
        id: "raise_flat",
        label: "Tăng đồng loạt gói phẳng từ 49 USD lên 99 USD cho mọi khách",
        defaultChallengeId: "raise_flat",
      },
      {
        id: "hard_cap_49",
        label: "Giữ giá phẳng 49 USD và khóa cứng mọi tài khoản sau 500 lượt",
        defaultChallengeId: "hard_cap_49",
      },
      {
        id: "hybrid_and_cache",
        label: "Gói lai 49 USD (500 lượt) + 0,05 USD/lượt vượt hoặc gói Pro + caching",
        defaultChallengeId: "hybrid_and_cache",
        whenAllFactsRevealed: {
          factIds: ["distribution", "caching_lever", "wtp_signal"],
          challengeId: "hybrid_verified",
        },
      },
    ],
    challenges: {
      raise_flat:
        "Tăng giá gấp đôi với 900 khách hàng chuẩn vốn chỉ tốn 5,60 USD COGS sẽ đẩy SMB rời bỏ vô ích, trong khi nhóm 2.600 lượt (104 USD COGS) VẪN lỗ tại mức 99 USD. Vì sao phạt đúng 90% khách đang sinh lời?",
      hard_cap_49:
        "Chặn cứng khách hàng nặng giữa quy trình sẽ biến nhóm khách có mức WTP 150+ USD cao nhất thành rời bỏ ngay lập tức thay vì doanh thu mở rộng. Vì sao khóa trần tăng trưởng thay vì định giá theo lượng dùng?",
      hybrid_and_cache:
        "Khách SMB rất ngại hóa đơn tăng vọt bất ngờ theo usage. Bạn thiết kế cảnh báo, gói credit trả trước và chuyển đổi hợp đồng năm thế nào để họ yên tâm?",
      hybrid_verified:
        "Khi kết hợp caching ($0,015/lượt) với gói lai 49 USD (500 lượt) + 0,05 USD/lượt vượt, tài khoản 2.600 lượt trả 154 USD trên 39 USD COGS (biên 74,7%). Bạn kiểm chứng giữ chân 30 ngày thế nào trước khi áp sang khách gia hạn năm?",
    },
    transferQuestion:
      "Bạn ra mắt trợ lý họp AI giá 20 USD/ghế/tháng nhưng 8% người dùng ghi âm tới 60 giờ video mỗi tuần. Thiết kế cơ chế dùng hợp lý và gói lai thế nào trước khi đổ tiền chạy quảng cáo?",
    transferAnchor:
      "Lấy mức dùng p90 thông thường làm định mức bao gồm trong gói nền, đặt cảnh báo mềm kèm gói giờ mua thêm hoặc bậc Pro trên p95, đồng thời đẩy xử lý hàng loạt sang mô hình phiên âm rẻ hơn.",
    rubric: {
      measurement:
        "Nhóm chuẩn (5,60 USD COGS, biên 88,6%) vs Nhóm nặng (104 USD COGS, biên -112,2%) và gói lai 154 USD thu / 39 USD COGS sau cache",
      inference:
        "Biên trung bình 68,5% che khuất bù chéo nặng; tăng giá phẳng hoặc đẩy SMB rời bỏ hoặc vẫn lỗ ở đuôi dùng nặng",
      decision:
        "Giữ nền 49 USD kèm 500 lượt (bảo vệ 95%+ khách chuẩn), thu phí batch qua mức 0,05 USD/lượt hoặc gói Pro 149 USD, bật caching và báo trước 30 ngày có trần chi tiêu tùy chọn",
    },
    unsupportedLeap:
      "Tăng gấp đôi giá phẳng cho cả 1.000 khách hàng hoặc khóa cứng tài khoản lớn mà không kết hợp định giá bậc thang với prompt caching và dữ liệu WTP.",
    reasoningSteps: [
      `Giá phẳng 49 USD thu về $${formatLocaleInt(aiPricingMetrics.flatTotalRevenueUsd, "vi")} MRR trên $${formatLocaleInt(aiPricingMetrics.flatTotalCogsUsd, "vi")} COGS (pha trộn ${formatLocalePercent(aiPricingMetrics.flatAggregateMarginRate, "vi", 1)}), nhưng che giấu mức lỗ $${aiPricingMetrics.powerCogsPerAccountUsd.toFixed(2)}/tài khoản COGS (biên ${formatLocalePercent(aiPricingMetrics.powerAccountMarginRate, "vi", 1)}) ở 100 khách chạy nặng.`,
      `Vì 95% nhóm chuẩn chỉ dùng từ 420 lượt/tháng trở xuống, định mức ${aiPricingMetrics.includedRuns} lượt trong gói 49 USD giúp hơn 900 tài khoản sinh lời không bị ảnh hưởng.`,
      `Gắn caching mẫu lặp ($${aiPricingMetrics.costPerRunUsd.toFixed(2)} xuống $${aiPricingMetrics.cachedCostPerRunUsd.toFixed(3)}/lượt) cùng phụ phí 0,05 USD/lượt vượt (hoặc gói Pro Batch 149 USD) đưa tài khoản ${formatLocaleInt(aiPricingMetrics.powerAvgRuns, "vi")} lượt từ lỗ 55 USD/tháng thành doanh thu $${aiPricingMetrics.powerHybridRevenuePerAccountUsd.toFixed(0)} trên $${aiPricingMetrics.powerCachedCogsPerAccountUsd.toFixed(0)} COGS (biên ${formatLocalePercent(aiPricingMetrics.powerHybridCachedMarginRate, "vi", 1)}).`,
      "Áp dụng thông báo trước 30 ngày kèm lịch sử lượt chạy, nút đặt trần chi tiêu chống hóa đơn bất ngờ cho SMB và giữ nguyên hợp đồng năm tới kỳ gia hạn.",
    ],
    defensibleAnswer:
      "Thay gói phẳng không giới hạn bằng cấu trúc Lai (Nền cố định + Theo mức dùng) kết hợp tối ưu kỹ thuật: giữ nguyên gói Starter 49 USD/tháng bao gồm 500 lượt (95%+ nhóm chuẩn vẫn ở biên ~89% không đổi), mở gói Batch Pro 149 USD/tháng hoặc gói mua thêm 25 USD mỗi 500 lượt có tùy chọn tự khóa trần chi tiêu để SMB không bao giờ bị đội bill bất ngờ, và triển khai caching mẫu lặp trong 3 tuần để hạ chi phí mỗi lượt từ 0,04 xuống 0,015 USD. Thông báo trước 30 ngày kèm bảng thống kê lượt dùng thật và bảo lưu hợp đồng năm tới kỳ gia hạn.",
    acceptableAlternatives:
      "Mở gói Pro Batch 149 USD song song với giới hạn mềm 500 lượt + nút tạm dừng trước khi bật thanh toán tự động theo lượt cũng là lộ trình chuyển đổi sạch sẽ.",
  },
  {
    id: "strategy-wedge-cannibalization",
    version: 1,
    title: "Có nên nhân rộng gói Lite 49 USD sau 60 lượt đăng ký nhanh?",
    difficulty: "hard",
    skill: "chiến lược sản phẩm và phân tích tự ăn lẹm doanh thu",
    briefSummary:
      "Gói thử nghiệm tự phục vụ Lite 49 USD/tháng thu về 60 khách mới chỉ sau 6 tuần bên cạnh sản phẩm Core 400 USD/tháng. Kiểm tra chồng chéo phễu bán hàng, yêu cầu hạ gói và giữ chân 90 ngày trước khi bơm ngân sách quảng cáo.",
    promptParagraphs: [
      "Bạn dẫn dắt Product Strategy cho nền tảng tự động hóa tuân thủ B2B đang có 120 khách hàng Core tầm trung trả 400 USD/tháng (48.000 USD MRR). Sáu tuần trước, nhóm tung bản thử nghiệm tự phục vụ Lite giá 49 USD/tháng nhắm vào startup 5 người và thu ngay 60 tài khoản (2.940 USD MRR). Đội Growth đề xuất tăng ngân sách quảng cáo cho mũi nhọn 49 USD này lên gấp 5 lần vào tháng tới.",
    ],
    startingTable: {
      headers: [
        "Gói sản phẩm",
        "Tài khoản đang dùng",
        "Giá / tháng",
        "MRR",
      ],
      rows: [
        [
          "Core Mid-Market",
          `${strategyMetrics.coreAccounts}`,
          `$${strategyMetrics.corePriceUsd}`,
          `$${formatLocaleInt(strategyMetrics.coreMrrUsd, "vi")}`,
        ],
        [
          "Lite Pilot (6 tuần)",
          `${strategyMetrics.liteSignups}`,
          `$${strategyMetrics.litePriceUsd}`,
          `$${formatLocaleInt(strategyMetrics.liteMrrUsd, "vi")}`,
        ],
      ],
    },
    tableNote:
      "Số liệu chiến lược giả định. Hãy hỏi về độ trùng lặp pipeline doanh nghiệp, yêu cầu hạ gói, giữ chân theo cohort và hàng rào tính năng trước khi tăng ngân sách.",
    taskHeading: "Lượt của bạn · Gợi ý 5 phút",
    taskQuestions: [
      "Bằng chứng nào chứng minh Lite đang mở rộng thị trường mới hay tự ăn lẹm vào Core?",
      "Ranh giới sản phẩm nào phân tách một mũi nhọn PLG lành mạnh khỏi tự phá ARPU?",
      "Đưa ra quyết định Where-to-Play / How-to-Win kèm ngưỡng mở rộng hoặc đóng gói Lite.",
    ],
    facts: [
      {
        id: "pipeline_overlap",
        question: "Thực chất ai là người mua 60 tài khoản Lite vừa rồi?",
        response: `Đối chiếu tên miền CRM cho thấy ${strategyMetrics.liteCannibalizedMidMarket} trên ${strategyMetrics.liteSignups} khách mua Lite (${formatLocalePercent(strategyMetrics.cannibalizedShareOfLite, "vi")}) là doanh nghiệp 50 đến 200 nhân sự vốn đang nằm trong quy trình chào bán gói Core 400 USD/tháng.`,
      },
      {
        id: "downgrade_pressure",
        question: "Khách hàng Core hiện hữu có phản ứng gì với trang giá 49 USD công khai không?",
        response: `Đội quản lý tài khoản ghi nhận ${strategyMetrics.coreDowngradeRequests} khách Core tới kỳ gia hạn xin hạ từ gói ${strategyMetrics.corePriceUsd} USD xuống ${strategyMetrics.litePriceUsd} USD (mất ${strategyMetrics.perDowngradeMonthlyLossUsd} USD mỗi tài khoản, đặt ${formatLocaleInt(strategyMetrics.downgradeRevenueAtRiskUsd, "vi")} USD MRR vào diện rủi ro).`,
      },
      {
        id: "feature_fencing",
        question: "Vì sao doanh nghiệp tầm trung dùng được Lite thay cho Core?",
        response:
          "Gói Lite vô tình mở sẵn số người xem không giới hạn, xuất PDF nhật ký kiểm toán và gói phân quyền SAML, chính là những tính năng tuân thủ khiến khách tầm trung trước đây phải mua Core.",
      },
      {
        id: "cohort_retention",
        question: "Tỷ lệ giữ chân 90 ngày và nâng cấp giữa hai nhóm chênh lệch thế nào?",
        response: `Số liệu cohort sớm và nhóm thử nghiệm startup cho thấy tỷ lệ giữ chân 90 ngày của startup nhỏ chỉ đạt ${strategyMetrics.lite90DayRetentionPct}% (hủy ngay sau một đợt kiểm toán lẻ) so với ${strategyMetrics.core90DayRetentionPct}% ở Core tầm trung, và mới có đúng 1 ca nâng cấp từ Lite lên Core.`,
      },
    ],
    hint: "Đặt 2.940 USD MRR thu thêm từ Lite lên bàn cân với 6.318 USD MRR Core đang đòi hạ gói và tỷ lệ rời bỏ cao ở startup nhỏ.",
    stances: [
      {
        id: "scale_lite",
        label: "Tăng 5 lần ngân sách quảng cáo Lite ngay theo tốc độ tăng đăng ký",
        defaultChallengeId: "scale_lite",
      },
      {
        id: "kill_lite",
        label: "Khai tử Lite ngay lập tức và quay lại thuần bán hàng doanh nghiệp",
        defaultChallengeId: "kill_lite",
      },
      {
        id: "refence_wedge",
        label: "Đóng băng quảng cáo, dựng lại hàng rào tính năng Core và đo tốc độ nâng cấp",
        defaultChallengeId: "refence_wedge",
        whenAllFactsRevealed: {
          factIds: ["pipeline_overlap", "downgrade_pressure", "feature_fencing"],
          challengeId: "refence_verified",
        },
      },
    ],
    challenges: {
      scale_lite:
        "Bạn thu thêm 2.940 USD MRR với tỷ lệ giữ chân 42% trong khi đẩy 6.318 USD MRR Core hiện hữu và 15 hợp đồng đang bán vào rủi ro sụt giá. Đổ thêm tiền quảng cáo giải quyết gì ngoài tăng tốc sập ARPU?",
      kill_lite:
        "Nhóm khách tự tìm tới vẫn muốn trải nghiệm ma sát thấp trước khi chi 400 USD/tháng. Liệu một bản sandbox giới hạn thời gian hoặc Lite đúng 1 ghế có giữ được đầu phễu mà không làm lộ bộ xuất kiểm toán Core?",
      refence_wedge:
        "Khi cắt tính năng xuất nhật ký kiểm toán và nhiều ghế xem khỏi Lite, lượng đăng ký có thể giảm một nửa. Chỉ số nào cho biết mũi nhọn PLG còn lại thực sự đẻ ra pipeline mới cho Core?",
      refence_verified:
        "Tác động MRR ròng hiện tại đang âm 3.378 USD/tháng nếu 18 yêu cầu hạ gói xảy ra. Hai hàng rào cứng và ngưỡng kiểm tra 60 ngày nào quyết định giữ hay bỏ Lite?",
    },
    transferQuestion:
      "Một ứng dụng làm việc nhóm có gói Team 30 USD/ghế vừa tung gói Solo Pro 6 USD nhưng cho phép chia sẻ thư mục và bình luận khách mời. Lượt đăng ký tăng vọt trong khi nâng cấp Team đứng im. Bạn chẩn đoán và siết ranh giới gói thế nào?",
    transferAnchor:
      "Kiểm tra tỷ lệ trùng tên miền Team-Solo và số yêu cầu hạ gói, khóa chặt tính năng cộng tác nhiều người và phân quyền quản trị về gói Team, đồng thời đánh giá gói Solo theo doanh thu giữ chân ròng (NDR) và tỷ lệ nâng cấp lên Team thay vì số đăng ký thô.",
    rubric: {
      measurement:
        "25% trùng pipeline Core (15/60), 18 yêu cầu hạ gói (6.318 USD MRR rủi ro so với 2.940 USD thu thêm = -3.378 USD ròng) và giữ chân 42% vs 91%",
      inference:
        "Số đăng ký Lite thô là chỉ số ảo che lấp dòng tiền ròng âm do hở tính năng Core và tỷ lệ giữ chân startup thấp",
      decision:
        "Dừng bơm tiền quảng cáo, khóa lại nhiều người xem, xuất kiểm toán và SAML về Core, thu gọn Lite thành mũi nhọn 1 ghế hoặc dùng thử 14 ngày kèm ngưỡng >= 10% lên Core sau 60 ngày",
    },
    unsupportedLeap:
      "Nhân rộng chi tiêu quảng cáo chỉ nhìn 60 lượt đăng ký đầu phễu khi 25% đến từ pipeline Core, Core gánh áp lực hạ gói 6.318 USD/tháng và startup nhỏ chỉ trụ lại 42%.",
    reasoningSteps: [
      `Lite mang lại $${formatLocaleInt(strategyMetrics.liteMrrUsd, "vi")}/tháng từ ${strategyMetrics.liteSignups} đăng ký, nhưng ${strategyMetrics.liteCannibalizedMidMarket} (${formatLocalePercent(strategyMetrics.cannibalizedShareOfLite, "vi")}) vốn là khách hàng tầm trung đang đàm phán mua Core.`,
      `18 khách Core xin hạ từ $${strategyMetrics.corePriceUsd} xuống $${strategyMetrics.litePriceUsd} đe dọa $${formatLocaleInt(strategyMetrics.downgradeRevenueAtRiskUsd, "vi")} USD/tháng, kéo tác động ròng về âm $${formatLocaleInt(Math.abs(strategyMetrics.netMrrImpactIfUnfencedUsd), "vi")} USD/tháng ngay cả trước khi tính 15 deal pipeline bị hút mất.`,
      `Mở miễn phí xuất kiểm toán PDF và nhiều người xem đã trao không lý do trả tiền của Core trong khi nhóm startup nhỏ chỉ giữ chân ${strategyMetrics.lite90DayRetentionPct}% so với ${strategyMetrics.core90DayRetentionPct}% ở Core.`,
      "Đóng băng ngân sách quảng cáo Lite, rút toàn bộ tính năng quản trị nhóm và xuất báo cáo kiểm toán về Core, định vị lại Lite làm phễu chẩn đoán 1 người hoặc bản dùng thử 14 ngày, và gắn ngưỡng đóng gói sau 60 ngày.",
    ],
    defensibleAnswer:
      "Không tăng ngân sách quảng cáo cho gói Lite. Hiện tại Lite chỉ thêm 2.940 USD MRR nhưng hút mất 25% cơ hội từ pipeline Core và gây rủi ro hạ gói tới 6.318 USD/tháng (-3.378 USD MRR ròng), cộng thêm tỷ lệ giữ chân 90 ngày rất thấp ở mức 42%. Hãy dừng chi quảng cáo ngay, khóa chặt tính năng xuất báo cáo kiểm toán PDF, nhiều người xem và SAML về riêng gói Core 400 USD, rồi thu hẹp Lite thành công cụ chẩn đoán 1 ghế hoặc reverse trial 14 ngày. Đo tỷ lệ chuyển đổi ròng lên Core sau 60 ngày; đóng hẳn gói Lite nếu tỷ lệ lên Core dưới 10%.",
    acceptableAlternatives:
      "Ngừng bán gói Lite 49 USD vĩnh viễn ngay và chuyển sang bản dùng thử ngược (reverse trial) 14 ngày vào thẳng Core cũng rất vững nếu năng lực sales tầm trung đang ổn định.",
  },
  {
    id: "commercial-margin-recovery",
    version: 1,
    title: "MRR tăng +30 nghìn USD nhưng biên gộp rơi 28 điểm, cắt vào đâu?",
    difficulty: "hard",
    skill: "sở hữu thương mại (commercial ownership) và phục hồi P&L",
    briefSummary:
      "MRR quý Q2 tăng từ 80 nghìn lên 110 nghìn USD, nhưng biên lợi nhuận gộp rơi từ 82% xuống 54% (+36,2 nghìn USD COGS trên +30 nghìn USD MRR). Bóc tách đốt tiền ở gói miễn phí, định tuyến sai mô hình đắt tiền và hợp đồng đối tác lỗ để kéo biên về lại trên 80%.",
    promptParagraphs: [
      "Bạn chịu trách nhiệm P&L cho một sản phẩm xử lý hóa đơn bằng AI. Giữa Q1 và Q2, MRR tăng 37,5% từ 80.000 USD lên 110.000 USD, nhưng Tài chính cảnh báo biên lợi nhuận gộp tụt từ 82,0% xuống 54,0%, tức +30.000 USD MRR mới kéo theo +36.200 USD COGS mỗi tháng (từ 14.400 lên 50.600 USD). Hội đồng quản trị yêu cầu kế hoạch 30 ngày khôi phục biên gộp trên 80% mà không làm gãy tăng trưởng trả phí.",
    ],
    startingTable: {
      headers: [
        "Dòng báo cáo tài chính",
        "Mốc nền Q1",
        "Thực tế Q2",
      ],
      rows: [
        [
          "Doanh thu định kỳ hàng tháng (MRR)",
          `$${formatLocaleInt(commercialMetrics.q1.mrrUsd, "vi")}`,
          `$${formatLocaleInt(commercialMetrics.q2.mrrUsd, "vi")}`,
        ],
        [
          "COGS AI & Hạ tầng trực tiếp",
          `$${formatLocaleInt(commercialMetrics.q1.cogsUsd, "vi")}`,
          `$${formatLocaleInt(commercialMetrics.q2TotalCogsUsd, "vi")}`,
        ],
        [
          "Biên lợi nhuận gộp %",
          formatLocalePercent(commercialMetrics.q1GrossMarginRate, "vi", 1),
          formatLocalePercent(commercialMetrics.q2GrossMarginRate, "vi", 1),
        ],
      ],
    },
    tableNote:
      "Số liệu P&L giả định. Hãy hỏi chi tiết phân bổ COGS theo nhóm người dùng miễn phí, cơ cấu định tuyến mô hình và hợp đồng đối tác trước khi đề xuất cắt giảm.",
    taskHeading: "Lượt của bạn · Gợi ý 5 phút",
    taskQuestions: [
      "Đối soát trọn vẹn từng khoản trong con số 50.600 USD COGS Q2 trước khi đổ lỗi cho tăng trưởng chung.",
      "Tách rạch ròi đòn bẩy định tuyến mô hình kỹ thuật với việc siết gói miễn phí và hợp đồng thương mại.",
      "Xếp thứ tự kế hoạch phục hồi 30 ngày kèm mục tiêu tiết kiệm USD và ngưỡng bảo vệ khách trả tiền.",
    ],
    facts: [
      {
        id: "free_tier_burn",
        question: "Bao nhiêu COGS đến từ lưu lượng miễn phí hoặc chưa trả tiền?",
        response: `Người dùng gói miễn phí không giới hạn đã kích hoạt chạy lại tự động trên mô hình Pro tốn ${formatLocaleInt(commercialMetrics.q2.freeTierProRetriesUsd, "vi")} USD/tháng trong khi mang về 0 USD doanh thu và tỷ lệ nâng cấp trả phí dưới 1,2%.`,
      },
      {
        id: "model_routing_mix",
        question: "Hiện hệ thống đang gửi hóa đơn qua những mô hình nào?",
        response: `${commercialMetrics.q2.simpleDocsPct}% tổng lượng (${formatLocaleInt(commercialMetrics.q2.simpleDocsMonthly, "vi")} file PDF sạch/tháng) đang chạy thẳng mô hình frontier giá $${commercialMetrics.q2.frontierCostPerDocUsd.toFixed(2)}/file (${formatLocaleInt(commercialMetrics.q2SimpleDocsCogsUsd, "vi")} USD/tháng), dù eval ngoại tuyến cho thấy mô hình Flash giá $${commercialMetrics.q2.flashCostPerDocUsd.toFixed(3)}/file (${formatLocaleInt(commercialMetrics.q2SimpleDocsFlashCogsUsd, "vi")} USD/tháng) đạt độ chính xác 99,1% ngang ngửa trên mẫu sạch.`,
      },
      {
        id: "partner_contracts",
        question: "Có nhóm khách hàng trả phí nào tự thân đang bị lỗ biên không?",
        response: `Hai hợp đồng đối tác kênh bán giá cố định chỉ đem về ${formatLocaleInt(commercialMetrics.q2.partnerLossContractsMrrUsd, "vi")} USD MRR/tháng nhưng tiêu thụ tới ${formatLocaleInt(commercialMetrics.q2.partnerLossContractsCogsUsd, "vi")} USD/tháng tiền OCR hàng loạt không giới hạn (lỗ gộp ròng ${formatLocaleInt(commercialMetrics.partnerNetLossUsd, "vi")} USD/tháng).`,
      },
      {
        id: "paid_core",
        question: "Tập khách trả phí tự phục vụ cốt lõi đang vận hành ra sao?",
        response: `Nếu tách riêng hai hợp đồng đối tác và phần tài liệu đơn giản định tuyến nhầm, nhóm khách trả phí cốt lõi (102.000 USD MRR) chỉ tốn đúng ${formatLocaleInt(commercialMetrics.q2.corePaidCogsUsd, "vi")} USD/tháng tiền xử lý AI chuyên sâu còn lại.`,
      },
    ],
    hint: "Tách 50.600 USD COGS thành 19.600 USD đốt miễn phí + 20.000 USD chạy frontier cho mẫu sạch + 10.000 USD đối tác lỗ + 1.000 USD nhóm trả phí lõi.",
    stances: [
      {
        id: "raise_all_prices",
        label: "Tăng giá ngay 35% với toàn bộ khách hàng trả phí cốt lõi",
        defaultChallengeId: "raise_all_prices",
      },
      {
        id: "cut_ads_freeze",
        label: "Ngừng thu hút khách mới và chờ giá API mô hình tự giảm",
        defaultChallengeId: "cut_ads_freeze",
      },
      {
        id: "targeted_recovery",
        label: "Khóa burn gói Free + định tuyến 72% PDF sạch về Flash + đàm phán lại 2 đối tác lỗ",
        defaultChallengeId: "targeted_recovery",
        whenAllFactsRevealed: {
          factIds: ["free_tier_burn", "model_routing_mix", "partner_contracts"],
          challengeId: "recovery_verified",
        },
      },
    ],
    challenges: {
      raise_all_prices:
        "Nhóm tự phục vụ trả phí đang rất có lãi, trong khi 39.600 USD trên 50.600 USD COGS lại đến từ người dùng miễn phí và PDF sạch chạy nhầm mô hình đắt. Vì sao bắt khách trả tiền gánh phần lãng phí vận hành nội bộ?",
      cut_ads_freeze:
        "Đóng tăng trưởng chỉ làm hụt doanh thu mới mà không chặn được 19.600 USD/tháng đốt từ gói Free hay 18.000 USD/tháng chọn sai mô hình. Dừng thu hút khách giảm COGS đang chạy bằng cách nào?",
      targeted_recovery:
        "Chuyển 250.000 PDF sạch sang Flash tiết kiệm ngay 18.000 USD/tháng, nhưng chỉ cần vài ca nhận sai trên hóa đơn khó sẽ làm mất niềm tin khách trả tiền. Ngưỡng độ tin cậy nào kiểm soát bộ chuyển mạch đó?",
      recovery_verified:
        "Cắt đốt Pro ở gói Free (19,6k), đẩy mẫu sạch sang Flash (tiết kiệm 18k) và đàm phán lại/đóng 2 hợp đồng đối tác lỗ giúp biên gộp vọt lên trên 95% trên 102k MRR. Đòn bẩy nào bật ngay Ngày 1 với rủi ro rời bỏ bằng 0?",
    },
    transferQuestion:
      "Một SaaS chép lời AI tăng gấp đôi doanh thu trong Q3 nhưng biên lợi nhuận gộp rơi từ 75% xuống 48%. Trước khi đề xuất tăng giá, bạn kiểm tra 3 rổ chi phí và lát cắt đơn vị nào đầu tiên?",
    transferAnchor:
      "Tách riêng lạm dụng miễn phí và retry không cache, rà tỷ lệ phân bổ mô hình đắt trên âm thanh sạch, và cô lập các hợp đồng phẳng bị âm biên khỏi tập khách tự phục vụ lành mạnh.",
    rubric: {
      measurement:
        "Bóc tách đủ 50.600 USD COGS (19,6k Free + 20k Frontier mẫu sạch + 10k đối tác + 1k cốt lõi) và khoản tiết kiệm 18.000 USD/tháng nhờ Flash",
      inference:
        "Biên tăng thêm âm (+36,2k COGS trên +30k MRR) đến từ các điểm rò rỉ cụ thể chứ không phải do tăng trưởng trả phí cốt lõi",
      decision:
        "Chuyển 72% PDF sạch về Flash kèm fallback theo điểm tin cậy (tiết kiệm 18k/tháng), chặn Pro retry ở gói Free và đàm phán lại hoặc chấm dứt 2 hợp đồng đối tác lỗ",
    },
    unsupportedLeap:
      "Đổ lỗi cho tăng trưởng khách trả phí hoặc tăng giá hàng loạt khi chưa tách 50.600 USD COGS thành đốt miễn phí, định tuyến sai mô hình và hợp đồng âm biên.",
    reasoningSteps: [
      `Q2 tăng thêm $${formatLocaleInt(commercialMetrics.incrementalMrrUsd, "vi")} MRR nhưng COGS vọt $${formatLocaleInt(commercialMetrics.incrementalCogsUsd, "vi")} (14.400 lên $${formatLocaleInt(commercialMetrics.q2TotalCogsUsd, "vi")}), kéo biên gộp từ ${formatLocalePercent(commercialMetrics.q1GrossMarginRate, "vi", 1)} xuống ${formatLocalePercent(commercialMetrics.q2GrossMarginRate, "vi", 1)}.`,
      `Kiểm toán từng dòng khớp 100% COGS: $${formatLocaleInt(commercialMetrics.q2.freeTierProRetriesUsd, "vi")} từ gói Free không doanh thu tự chạy lại Pro, $${formatLocaleInt(commercialMetrics.q2SimpleDocsCogsUsd, "vi")} từ việc chạy 250.000 PDF sạch trên mô hình 0,08 USD, $${formatLocaleInt(commercialMetrics.q2.partnerLossContractsCogsUsd, "vi")} từ 2 hợp đồng đối tác lỗ 2.000 USD/tháng, và chỉ $${formatLocaleInt(commercialMetrics.q2.corePaidCogsUsd, "vi")} ở phần xử lý trả phí cốt lõi.`,
      `Đẩy mẫu sạch sang Flash ($${commercialMetrics.q2.flashCostPerDocUsd.toFixed(3)}/file với độ chính xác 99,1%) tiết kiệm ngay $${formatLocaleInt(commercialMetrics.routingMonthlySavingsUsd, "vi")} USD/tháng mà không mất đồng doanh thu nào.`,
      `Gắn thêm trần mô hình cho gói Free (tiết kiệm 19,6k USD/tháng) và sửa/dừng 2 hợp đồng đối tác lỗ sẽ khôi phục biên gộp vượt xa ngưỡng 80% (tới ~${formatLocalePercent(commercialMetrics.recoveredGrossMarginRate, "vi", 1)} trên $${formatLocaleInt(commercialMetrics.recoveredMrrUsd, "vi")} MRR khỏe mạnh) mà không cần tăng giá.`,
    ],
    defensibleAnswer:
      "Không tăng giá khách trả phí cốt lõi và không đóng băng tăng trưởng. Bóc tách 50.600 USD COGS Q2 cho thấy tập khách trả phí đang rất khỏe, trong khi 3 lỗ rò giải thích trọn vẹn cú rơi biên lợi nhuận: (1) Tuần 1, chuyển 250.000 PDF sạch (72% lượng xử lý) từ mô hình 0,08 USD sang mô hình Flash 0,008 USD (độ chính xác 99,1%, tiết kiệm 18.000 USD/tháng) kèm cơ chế tự đẩy lên frontier khi điểm tin cậy thấp; (2) Tuần 1, cắt quyền chạy lại Pro tự động ở gói Free và khóa người dùng miễn phí ở Flash (tiết kiệm tới 19.600 USD/tháng); (3) Tuần 2 đến 4, tái đàm phán phụ phí theo lượng dùng hoặc kết thúc 2 hợp đồng đối tác lỗ (thu 8k nhưng tốn 10k COGS). Gộp lại, biên lợi nhuận gộp hồi phục vững trên 80% mà giữ nguyên đà tăng trưởng.",
    acceptableAlternatives:
      "Ký phụ lục định mức theo sản lượng cho hai đối tác thay vì chấm dứt ngay cũng hợp lý nếu sản lượng của họ vẫn có lãi khi chi phí về quanh 0,015 USD/tài liệu.",
  },
];

export const CASE_BY_ID_VI: Readonly<Record<CaseId, CaseSpec>> = {
  "checkout-mix": CASE_SPECS_VI[0],
  "payment-retry": CASE_SPECS_VI[1],
  "duplicate-charge": CASE_SPECS_VI[2],
  "discovery-signal-trap": CASE_SPECS_VI[3],
  "roadmap-binding-constraint": CASE_SPECS_VI[4],
  "ai-eval-launch-gate": CASE_SPECS_VI[5],
  "ai-pricing-packaging": CASE_SPECS_VI[6],
  "strategy-wedge-cannibalization": CASE_SPECS_VI[7],
  "commercial-margin-recovery": CASE_SPECS_VI[8],
};

export function getLocalizedCaseSpecs(locale: Locale): readonly CaseSpec[] {
  return locale === "vi" ? CASE_SPECS_VI : CASE_SPECS;
}

export function getLocalizedCaseSpec(caseId: CaseId, locale: Locale): CaseSpec {
  return locale === "vi" ? CASE_BY_ID_VI[caseId] : CASE_BY_ID[caseId];
}
