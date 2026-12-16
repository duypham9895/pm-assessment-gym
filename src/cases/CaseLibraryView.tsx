import { useRef, useState, type ReactNode } from "react";
import { ModalOverlay, trapFocusInDialog } from "../ModalOverlay";
import { CASE_SPECS } from "./catalog";
import { CASE_COPY } from "./messages";
import type { CaseStorageState } from "./storage";
import type { CaseId, CaseRun } from "./types";

type CaseLibraryViewProps = {
  storageState: CaseStorageState;
  routeMessage?: "unknown_case";
  themeToggle: ReactNode;
  onBackHome: () => void;
  onDismissRouteMessage: () => void;
  onOpenCase: (caseId: CaseId) => void;
  onOpenReview: (caseId: CaseId, runId: string) => void;
  onClearCaseData: () => void;
};

function difficultyLabel(difficulty: "medium" | "hard") {
  return difficulty === "hard" ? "Hard" : "Medium";
}

function stageLabel(stage: CaseRun["stage"]) {
  if (stage === "investigate") return "Investigate";
  if (stage === "revise") return "Defend & revise";
  if (stage === "transfer") return "Transfer";
  return "Review";
}

export function CaseLibraryView({
  storageState,
  routeMessage,
  themeToggle,
  onBackHome,
  onDismissRouteMessage,
  onOpenCase,
  onOpenReview,
  onClearCaseData,
}: CaseLibraryViewProps) {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const clearOpenerRef = useRef<HTMLButtonElement>(null);
  const clearDialogRef = useRef<HTMLDivElement>(null);
  const cancelClearRef = useRef<HTMLButtonElement>(null);

  const { envelope, hadMalformedRecord, incompatibleCaseIds, persistenceError } =
    storageState;
  const activeRun = envelope.activeRun;

  const hasStoredCaseData =
    Boolean(activeRun) ||
    Object.values(envelope.completedRuns).some((runs) => (runs?.length ?? 0) > 0) ||
    incompatibleCaseIds.length > 0;

  const openClearDialog = () => {
    setConfirmClearOpen(true);
    window.setTimeout(() => {
      cancelClearRef.current?.focus();
    }, 0);
  };

  const closeClearDialog = () => {
    setConfirmClearOpen(false);
    window.setTimeout(() => {
      clearOpenerRef.current?.focus();
    }, 0);
  };

  return (
    <div className="stack case-stack">
      <header className="top-header">
        <div>
          <h1 className="case-title-display">Case Interview</h1>
          <p>{CASE_COPY.librarySummary}</p>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button className="secondary-button" type="button" onClick={onBackHome}>
            Back home
          </button>
        </div>
      </header>

      {routeMessage === "unknown_case" && (
        <section className="panel case-notice case-notice--warning" role="status" aria-live="polite">
          <div>
            <strong>Case unavailable</strong>
            <p>{CASE_COPY.unknownCase}</p>
          </div>
          <button
            className="secondary-button compact-button"
            type="button"
            onClick={onDismissRouteMessage}
          >
            Dismiss
          </button>
        </section>
      )}

      {persistenceError && (
        <section className="panel case-notice case-notice--warning" role="alert">
          <div>
            <strong>Storage notice</strong>
            <p>{persistenceError}</p>
          </div>
        </section>
      )}

      {hadMalformedRecord && (
        <section className="panel case-notice case-notice--warning" role="status" aria-live="polite">
          <div>
            <strong>Recovery notice</strong>
            <p>{CASE_COPY.malformedRecord}</p>
          </div>
        </section>
      )}

      <section className="panel case-tab-banner" aria-label="Storage scope">
        <p>{CASE_COPY.tabStorageNotice}</p>
      </section>

      <section className="panel case-library-panel" aria-labelledby="case-catalog-heading">
        <div className="section-heading">
          <h2 id="case-catalog-heading">Payments cases</h2>
          <span>Guided practice sequence</span>
        </div>

        <div className="case-library-list">
          {CASE_SPECS.map((spec) => {
            const isActive = activeRun?.caseId === spec.id;
            const completedList = envelope.completedRuns[spec.id] ?? [];
            const latestCompleted = completedList[0];
            const isIncompatible = incompatibleCaseIds.includes(spec.id);

            let statusText = "Not started in this tab";
            if (isActive && activeRun) {
              statusText = `In progress · ${stageLabel(activeRun.stage)}`;
            } else if (latestCompleted) {
              statusText = `${completedList.length} completed ${
                completedList.length === 1 ? "run" : "runs"
              } in this tab`;
            } else if (isIncompatible) {
              statusText = "Saved attempt from an older case version";
            }

            return (
              <article className="case-library-item" key={spec.id}>
                <div className="case-library-copy">
                  <p className="case-meta-line">
                    {difficultyLabel(spec.difficulty)} · {spec.skill}
                  </p>
                  <h3>{spec.title}</h3>
                  <p className="case-summary-text">{spec.briefSummary}</p>
                  <p className="case-status-line">{statusText}</p>
                </div>
                <div className="case-library-actions">
                  {latestCompleted && (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => onOpenReview(spec.id, latestCompleted.runId)}
                    >
                      Review
                    </button>
                  )}
                  <button
                    type="button"
                    className={isActive ? "primary-button" : "secondary-button"}
                    onClick={() => onOpenCase(spec.id)}
                  >
                    {isActive ? "Resume case" : "View case"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <footer className="panel case-library-footer">
        <div className="case-footer-copy">
          <strong>Tab-local data controls</strong>
          <p>
            Clearing case data erases active drafts, completed runs, and self-ratings in this tab
            without affecting timed MCQ history.
          </p>
        </div>
        <button
          ref={clearOpenerRef}
          type="button"
          className="secondary-button case-danger-button"
          disabled={!hasStoredCaseData}
          onClick={openClearDialog}
        >
          Clear case data
        </button>
      </footer>

      {confirmClearOpen && (
        <ModalOverlay
          className="case-confirm-dialog"
          dialogRef={clearDialogRef}
          labelledBy="clear-case-data-title"
          onClose={closeClearDialog}
          onKeyDown={(event) => trapFocusInDialog(event, clearDialogRef.current)}
        >
          <h2 id="clear-case-data-title">Clear all case data in this tab?</h2>
          <p>
            This permanently removes your active case draft, self-review ratings, and saved
            case completions in this tab. Timed mock attempts and framework notes stay untouched.
          </p>
          <div className="case-dialog-actions">
            <button
              ref={cancelClearRef}
              type="button"
              className="secondary-button"
              onClick={closeClearDialog}
            >
              Cancel
            </button>
            <button
              type="button"
              className="primary-button case-danger-fill"
              onClick={() => {
                setConfirmClearOpen(false);
                onClearCaseData();
              }}
            >
              Confirm clear
            </button>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
}
