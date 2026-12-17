import { CASE_BY_ID, CASE_SPECS } from "../cases/catalog";
import {
  deriveCheckoutMetrics,
  deriveDiscoverySignalMetrics,
  deriveDuplicateChargeMetrics,
  deriveRetryMetrics,
  deriveRoadmapConstraintMetrics,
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
];

export const CASE_BY_ID_VI: Readonly<Record<CaseId, CaseSpec>> = {
  "checkout-mix": CASE_SPECS_VI[0],
  "payment-retry": CASE_SPECS_VI[1],
  "duplicate-charge": CASE_SPECS_VI[2],
  "discovery-signal-trap": CASE_SPECS_VI[3],
  "roadmap-binding-constraint": CASE_SPECS_VI[4],
};

export function getLocalizedCaseSpecs(locale: Locale): readonly CaseSpec[] {
  return locale === "vi" ? CASE_SPECS_VI : CASE_SPECS;
}

export function getLocalizedCaseSpec(caseId: CaseId, locale: Locale): CaseSpec {
  return locale === "vi" ? CASE_BY_ID_VI[caseId] : CASE_BY_ID[caseId];
}
