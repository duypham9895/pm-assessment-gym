export const CASE_COPY = {
  librarySummary:
    "Ask for information, make a recommendation, then try it again after a challenge. This is guided practice, not an automated interview score.",
  tabStorageNotice:
    "Progress is stored only in this browser tab (sessionStorage) and never uploaded or merged into timed MCQ scores.",
  candidateInstruction:
    "State your recommendation, the evidence for it, and what would change your mind.",
  privacyReminder:
    "Use fictional examples only. Do not enter personal, employer or customer information.",
  emptyAnswer: "Write your recommendation before continuing.",
  emptyTransfer: "Write your response or skip this question.",
  noStance: "Choose the option closest to your decision.",
  unknownCase: "This case or review isn’t available in this tab.",
  incompatibleCase: "This case has changed. Start a new attempt to use the current version.",
  storageUnavailable:
    "Progress is in memory only. Refreshing or closing this page will lose it.",
  malformedRecord: "We couldn’t restore this attempt.",
  aiFallback: "Guided mode is available. Your answer is still here.",
  measurementHintBlocked:
    "The case hint focused on measurement before your initial answer. Rate this criterion as 'Demonstrated after prompt', 'Not yet demonstrated', or 'Not assessed'.",
  invalidQuoteEmpty: "Select or enter an exact passage from your submitted text.",
  invalidQuoteMissingFromSource:
    "Quoted evidence must appear verbatim in the selected submitted response.",
  invalidNotYetMissing:
    "Describe what was missing against the criterion before saving 'Not yet demonstrated'.",
  clearStorageFailed:
    "We couldn’t erase saved session data in this browser tab. Your in-memory state was cleared.",
} as const;
