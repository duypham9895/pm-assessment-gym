import { useRef, useState, type ReactNode } from "react";
import {
  CASE_UI,
  getCaseCopy,
  getDifficultyLabel,
  getLocalizedCaseSpecs,
  getStageLabel,
  localizePersistenceError,
} from "../i18n/cases.vi";
import { useLocale } from "../i18n/LocaleContext";
import { ModalOverlay, trapFocusInDialog } from "../ModalOverlay";
import type { CaseStorageState } from "./storage";
import type { CaseId } from "./types";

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
  const { locale } = useLocale();
  const ui = CASE_UI[locale];
  const copy = getCaseCopy(locale);
  const specs = getLocalizedCaseSpecs(locale);

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const clearOpenerRef = useRef<HTMLButtonElement>(null);
  const clearDialogRef = useRef<HTMLDivElement>(null);
  const cancelClearRef = useRef<HTMLButtonElement>(null);

  const { envelope, hadMalformedRecord, incompatibleCaseIds, persistenceError } =
    storageState;
  const activeRun = envelope.activeRun;
  const localizedPersistenceError = localizePersistenceError(persistenceError, locale);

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
          <h1 className="case-title-display">{ui.libraryTitle}</h1>
          <p>{copy.librarySummary}</p>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button className="secondary-button" type="button" onClick={onBackHome}>
            {ui.backHome}
          </button>
        </div>
      </header>

      {routeMessage === "unknown_case" && (
        <section className="panel case-notice case-notice--warning" role="status" aria-live="polite">
          <div>
            <strong>{ui.unavailableHeading}</strong>
            <p>{copy.unknownCase}</p>
          </div>
          <button
            className="secondary-button compact-button"
            type="button"
            onClick={onDismissRouteMessage}
          >
            {ui.dismiss}
          </button>
        </section>
      )}

      {localizedPersistenceError && (
        <section className="panel case-notice case-notice--warning" role="alert">
          <div>
            <strong>{ui.storageNoticeHeading}</strong>
            <p>{localizedPersistenceError}</p>
          </div>
        </section>
      )}

      {hadMalformedRecord && (
        <section className="panel case-notice case-notice--warning" role="status" aria-live="polite">
          <div>
            <strong>{ui.recoveryNoticeHeading}</strong>
            <p>{copy.malformedRecord}</p>
          </div>
        </section>
      )}

      <section className="panel case-tab-banner" aria-label={ui.storageScopeAria}>
        <p>{copy.tabStorageNotice}</p>
      </section>

      <section className="panel case-library-panel" aria-labelledby="case-catalog-heading">
        <div className="section-heading">
          <h2 id="case-catalog-heading">{ui.paymentsCasesHeading}</h2>
          <span>{ui.guidedPracticeBadge}</span>
        </div>

        <div className="case-library-list">
          {specs.map((spec) => {
            const isActive = activeRun?.caseId === spec.id;
            const completedList = envelope.completedRuns[spec.id] ?? [];
            const latestCompleted = completedList[0];
            const isIncompatible = incompatibleCaseIds.includes(spec.id);

            let statusText: string = ui.notStartedStatus;
            if (isActive && activeRun) {
              statusText = `${ui.inProgressPrefix} · ${getStageLabel(activeRun.stage, locale)}`;
            } else if (latestCompleted) {
              statusText = ui.completedRunsSuffix(completedList.length);
            } else if (isIncompatible) {
              statusText = ui.olderVersionStatus;
            }

            return (
              <article className="case-library-item" key={spec.id}>
                <div className="case-library-copy">
                  <p className="case-meta-line">
                    {getDifficultyLabel(spec.difficulty, locale)} · {spec.skill}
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
                      {ui.reviewButton}
                    </button>
                  )}
                  <button
                    type="button"
                    className={isActive ? "primary-button" : "secondary-button"}
                    onClick={() => onOpenCase(spec.id)}
                  >
                    {isActive ? ui.resumeCaseButton : ui.viewCaseButton}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <footer className="panel case-library-footer">
        <div className="case-footer-copy">
          <strong>{ui.tabLocalControlsTitle}</strong>
          <p>{ui.tabLocalControlsDesc}</p>
        </div>
        <button
          ref={clearOpenerRef}
          type="button"
          className="secondary-button case-danger-button"
          disabled={!hasStoredCaseData}
          onClick={openClearDialog}
        >
          {ui.clearCaseDataButton}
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
          <h2 id="clear-case-data-title">{ui.clearModalTitle}</h2>
          <p>{ui.clearModalBody}</p>
          <div className="case-dialog-actions">
            <button
              ref={cancelClearRef}
              type="button"
              className="secondary-button"
              onClick={closeClearDialog}
            >
              {ui.cancel}
            </button>
            <button
              type="button"
              className="primary-button case-danger-fill"
              onClick={() => {
                setConfirmClearOpen(false);
                onClearCaseData();
              }}
            >
              {ui.confirmClear}
            </button>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
}
