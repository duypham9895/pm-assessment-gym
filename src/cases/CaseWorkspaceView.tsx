import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CASE_UI,
  getCaseCopy,
  getDifficultyLabel,
  getLocalizedCaseSpec,
  getStageLabel,
  localizeCaseError,
  localizePersistenceError,
} from "../i18n/cases.vi";
import { useLocale } from "../i18n/LocaleContext";
import { ModalOverlay, trapFocusInDialog } from "../ModalOverlay";
import { projectCandidateCaseView } from "./catalog";
import type { ReducerErrorCode } from "./reducer";
import { CaseReviewPanel } from "./CaseReviewPanel";
import type { CaseStorageState } from "./storage";
import type {
  CaseId,
  CaseRun,
  CaseSpec,
  Level,
  Skill,
  Source,
  TransferReview,
} from "./types";

type CaseWorkspaceViewProps = {
  spec: CaseSpec;
  storageState: CaseStorageState;
  viewingReviewRunId: string | null;
  themeToggle: ReactNode;
  onBackToLibrary: () => void;
  onOpenCase: (caseId: CaseId) => void;
  onOpenReview: (runId: string) => void;
  onCloseReview: () => void;
  onStartCase: (caseId: CaseId, replaceActive?: boolean) => void;
  onDiscardIncompatible: (caseId: CaseId) => void;
  onDiscardActiveCase: () => void;
  onSelectStance: (stanceId: string) => void;
  onUpdateDraft: (stage: Exclude<CaseRun["stage"], "review">, draft: string) => void;
  onRevealFact: (factId: string) => { outcome: "revealed" | "focused" | "error"; message?: string };
  onRevealHint: () => void;
  onSubmitInitial: () => {
    ok: boolean;
    errorField?: "stance" | "draft";
    errorCode?: ReducerErrorCode;
    errorMessage?: string;
  };
  onSubmitRevision: () => {
    ok: boolean;
    errorCode?: ReducerErrorCode;
    errorMessage?: string;
  };
  onSubmitTransfer: (action: "answer" | "skip") => {
    ok: boolean;
    errorCode?: ReducerErrorCode;
    errorMessage?: string;
  };
  onSaveCriterionRating: (
    runId: string,
    params: {
      skill: Skill;
      level: Level;
      source?: Source;
      quote?: string;
      missing?: string;
    }
  ) => { ok: boolean; errorCode?: ReducerErrorCode; error?: string };
  onUpdateTransferReview: (
    runId: string,
    transferReview: Exclude<TransferReview, "skipped">
  ) => void;
};

const STEP_IDS: readonly CaseRun["stage"][] = ["investigate", "revise", "transfer", "review"];

export function CaseWorkspaceView({
  spec: baseSpec,
  storageState,
  viewingReviewRunId,
  themeToggle,
  onBackToLibrary,
  onOpenCase,
  onOpenReview,
  onCloseReview,
  onStartCase,
  onDiscardIncompatible,
  onDiscardActiveCase,
  onSelectStance,
  onUpdateDraft,
  onRevealFact,
  onRevealHint,
  onSubmitInitial,
  onSubmitRevision,
  onSubmitTransfer,
  onSaveCriterionRating,
  onUpdateTransferReview,
}: CaseWorkspaceViewProps) {
  const { locale } = useLocale();
  const ui = CASE_UI[locale];
  const copy = getCaseCopy(locale);
  const spec = getLocalizedCaseSpec(baseSpec.id, locale);
  const steps = STEP_IDS.map((id) => ({ id, label: getStageLabel(id, locale) }));

  const { envelope, incompatibleCaseIds, persistenceError } = storageState;
  const activeRun = envelope.activeRun;
  const isCurrentActive = activeRun?.caseId === spec.id;
  const hasDifferentActiveRun = Boolean(activeRun && activeRun.caseId !== spec.id);
  const completedRuns = envelope.completedRuns[spec.id] ?? [];
  const viewingReviewRun = viewingReviewRunId
    ? completedRuns.find((run) => run.runId === viewingReviewRunId)
    : undefined;
  const isIncompatible = incompatibleCaseIds.includes(spec.id);
  const localizedPersistenceError = localizePersistenceError(persistenceError, locale);

  const [validationError, setValidationError] = useState<{
    code?: ReducerErrorCode;
    fallback: string;
  } | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState<null | "discard" | "replace">(null);

  const phaseHeadingRef = useRef<HTMLHeadingElement>(null);
  const stanceGroupRef = useRef<HTMLFieldSetElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const discardOpenerRef = useRef<HTMLButtonElement>(null);
  const discardDialogRef = useRef<HTMLDivElement>(null);
  const cancelDiscardRef = useRef<HTMLButtonElement>(null);
  const factCardRefs = useRef<Record<string, HTMLElement | null>>({});

  const activeStage = isCurrentActive && activeRun ? activeRun.stage : null;
  const prevStageRef = useRef<CaseRun["stage"] | null>(null);

  useEffect(() => {
    if (activeStage && prevStageRef.current && prevStageRef.current !== activeStage) {
      setValidationError(null);
      phaseHeadingRef.current?.focus({ preventScroll: true });
    }
    prevStageRef.current = activeStage;
  }, [activeStage]);

  const openDiscardDialog = (mode: "discard" | "replace") => {
    setConfirmDiscardOpen(mode);
    window.setTimeout(() => {
      cancelDiscardRef.current?.focus();
    }, 0);
  };

  const closeDiscardDialog = () => {
    setConfirmDiscardOpen(null);
    window.setTimeout(() => {
      discardOpenerRef.current?.focus();
    }, 0);
  };

  if (viewingReviewRun) {
    return (
      <CaseReviewPanel
        key={viewingReviewRun.runId}
        spec={spec}
        run={viewingReviewRun}
        completedRunsForCase={completedRuns}
        allCompletedRuns={envelope.completedRuns}
        hasDifferentActiveRun={hasDifferentActiveRun}
        themeToggle={themeToggle}
        onBackToLibrary={onBackToLibrary}
        onBackToBrief={onCloseReview}
        onTryAgain={() => onStartCase(spec.id)}
        onSelectNextCase={onOpenCase}
        onSaveCriterionRating={(params) =>
          onSaveCriterionRating(viewingReviewRun.runId, params)
        }
        onUpdateTransferReview={(reviewValue) =>
          onUpdateTransferReview(viewingReviewRun.runId, reviewValue)
        }
      />
    );
  }

  // Brief View (before Start case) - zero hidden facts, challenges, or solution in DOM
  if (!isCurrentActive || !activeRun) {
    const latestCompleted = completedRuns[0];
    return (
      <div className="stack case-stack">
        <header className="top-header">
          <div>
            <p className="case-meta-line">
              {getDifficultyLabel(spec.difficulty, locale)} · {spec.skill}
            </p>
            <h1 className="case-title-display">{spec.title}</h1>
          </div>
          <div className="header-actions">
            {themeToggle}
            <button type="button" className="secondary-button" onClick={onBackToLibrary}>
              {ui.caseLibraryButton}
            </button>
          </div>
        </header>

        {localizedPersistenceError && (
          <section className="panel case-notice case-notice--warning" role="alert">
            <div>
              <strong>{ui.storageNoticeHeading}</strong>
              <p>{localizedPersistenceError}</p>
            </div>
          </section>
        )}

        {isIncompatible && (
          <section className="panel case-notice case-notice--warning" role="alert">
            <div>
              <strong>{ui.incompatibleHeading}</strong>
              <p>{copy.incompatibleCase}</p>
            </div>
            <button
              type="button"
              className="secondary-button compact-button"
              onClick={() => onDiscardIncompatible(spec.id)}
            >
              {ui.discardSavedRecord}
            </button>
          </section>
        )}

        {hasDifferentActiveRun && activeRun && (
          <section className="panel case-notice case-notice--info" role="status">
            <div>
              <strong>{ui.anotherCaseHeading}</strong>
              <p>{ui.anotherCaseBody}</p>
            </div>
            <div className="case-notice-actions">
              <button
                type="button"
                className="primary-button compact-button"
                onClick={() => onOpenCase(activeRun.caseId)}
              >
                {ui.resumeCurrentCase}
              </button>
              <button
                ref={discardOpenerRef}
                type="button"
                className="secondary-button compact-button case-danger-button"
                onClick={() => openDiscardDialog("replace")}
              >
                {ui.discardAndStart}
              </button>
            </div>
          </section>
        )}

        <section className="panel case-brief-panel">
          <h2>{ui.howWorksHeading}</h2>
          <p>{spec.briefSummary}</p>
          <ol className="case-brief-steps">
            {ui.howWorksSteps.map((stepText) => (
              <li key={stepText}>{stepText}</li>
            ))}
          </ol>
          <p className="case-muted-copy">{copy.tabStorageNotice}</p>

          <div className="case-brief-actions">
            {!hasDifferentActiveRun && (
              <button
                type="button"
                className="primary-button"
                disabled={isIncompatible}
                onClick={() => onStartCase(spec.id)}
              >
                {latestCompleted ? ui.tryAgain : ui.startCase}
              </button>
            )}
            {latestCompleted && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => onOpenReview(latestCompleted.runId)}
              >
                {ui.reviewButton}
              </button>
            )}
          </div>
        </section>

        {confirmDiscardOpen === "replace" && (
          <ModalOverlay
            className="case-confirm-dialog"
            dialogRef={discardDialogRef}
            labelledBy="replace-active-case-title"
            onClose={closeDiscardDialog}
            onKeyDown={(event) => trapFocusInDialog(event, discardDialogRef.current)}
          >
            <h2 id="replace-active-case-title">{ui.replaceModalTitle}</h2>
            <p>{ui.replaceModalBody}</p>
            <div className="case-dialog-actions">
              <button
                ref={cancelDiscardRef}
                type="button"
                className="secondary-button"
                onClick={closeDiscardDialog}
              >
                {ui.cancel}
              </button>
              <button
                type="button"
                className="primary-button case-danger-fill"
                onClick={() => {
                  setConfirmDiscardOpen(null);
                  onStartCase(spec.id, true);
                }}
              >
                {ui.discardAndStart}
              </button>
            </div>
          </ModalOverlay>
        )}
      </div>
    );
  }

  const viewModel = projectCandidateCaseView(spec, activeRun);
  const revealedFacts = viewModel.factButtons.filter((fact) => fact.revealed);

  const handleFactClick = (factId: string) => {
    const res = onRevealFact(factId);
    const targetFact = spec.facts.find((fact) => fact.id === factId);
    if (res.outcome === "revealed" && targetFact) {
      setLiveAnnouncement(ui.announcedFact(targetFact.question, targetFact.response));
    } else if (res.outcome === "focused" && targetFact) {
      setLiveAnnouncement(ui.focusedFact(targetFact.question));
      factCardRefs.current[factId]?.focus();
    }
  };

  const handleHintClick = () => {
    onRevealHint();
    setLiveAnnouncement(ui.announcedHint(spec.hint));
  };

  const handleInitialSubmit = () => {
    const res = onSubmitInitial();
    if (!res.ok) {
      setValidationError({
        code: res.errorCode,
        fallback: res.errorMessage ?? copy.emptyAnswer,
      });
      if (res.errorField === "stance") {
        const firstRadio = stanceGroupRef.current?.querySelector<HTMLInputElement>("input[type='radio']");
        firstRadio?.focus();
      } else {
        textareaRef.current?.focus();
      }
      return;
    }
    setValidationError(null);
  };

  const handleRevisionSubmit = () => {
    const res = onSubmitRevision();
    if (!res.ok) {
      setValidationError({
        code: res.errorCode,
        fallback: res.errorMessage ?? copy.emptyAnswer,
      });
      textareaRef.current?.focus();
      return;
    }
    setValidationError(null);
  };

  const handleTransferSubmit = (action: "answer" | "skip") => {
    const res = onSubmitTransfer(action);
    if (!res.ok) {
      setValidationError({
        code: res.errorCode,
        fallback: res.errorMessage ?? copy.emptyTransfer,
      });
      textareaRef.current?.focus();
      return;
    }
    setValidationError(null);
  };

  const displayedError = validationError
    ? localizeCaseError(validationError.code, validationError.fallback, locale)
    : null;
  const stageIdx = steps.findIndex((step) => step.id === activeRun.stage);

  return (
    <div className="stack case-stack">
      <header className="top-header">
        <div>
          <p className="case-meta-line">
            {ui.stepMeta(stageIdx + 1, steps[stageIdx]?.label ?? "")}
          </p>
          <h1 className="case-title-display">{spec.title}</h1>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button type="button" className="secondary-button" onClick={onBackToLibrary}>
            {ui.caseLibraryButton}
          </button>
          <button
            ref={discardOpenerRef}
            type="button"
            className="secondary-button case-danger-button"
            onClick={() => openDiscardDialog("discard")}
          >
            {ui.discardCase}
          </button>
        </div>
      </header>

      <nav className="case-stepper" aria-label={ui.stepperAria}>
        <ol>
          {steps.map((step, index) => {
            const state =
              index < stageIdx ? "done" : index === stageIdx ? "current" : "upcoming";
            return (
              <li
                key={step.id}
                className={`case-step case-step--${state}`}
                aria-current={state === "current" ? "step" : undefined}
              >
                <span className="case-step-index">{index + 1}</span>
                <span>{step.label}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {localizedPersistenceError && (
        <section className="panel case-notice case-notice--warning" role="alert">
          <div>
            <strong>{ui.storageNoticeHeading}</strong>
            <p>{localizedPersistenceError}</p>
          </div>
        </section>
      )}

      <div className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      {activeRun.stage !== "transfer" && (
        <section className="panel case-prompt-panel" aria-labelledby="case-brief-prompt-heading">
          <h2 id="case-brief-prompt-heading">{ui.incidentBriefHeading}</h2>
          {viewModel.promptParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}

          {viewModel.startingTable && (
            <div
              className="case-table-scroll"
              role="region"
              tabIndex={0}
              aria-label={ui.metricsRegionAria}
            >
              <table className="case-data-table">
                <thead>
                  <tr>
                    {viewModel.startingTable.headers.map((header) => (
                      <th key={header} scope="col">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {viewModel.startingTable.rows.map((row) => (
                    <tr key={row[0]}>
                      <th scope="row">{row[0]}</th>
                      <td>{row[1]}</td>
                      <td>{row[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {viewModel.tableNote && <p className="case-muted-copy">{viewModel.tableNote}</p>}

          {viewModel.taskHeading && viewModel.taskQuestions && (
            <div className="case-task-list">
              <h3>{viewModel.taskHeading}</h3>
              <ol>
                {viewModel.taskQuestions.map((question, idx) => (
                  <li key={idx}>{question}</li>
                ))}
              </ol>
            </div>
          )}
        </section>
      )}

      {activeRun.stage !== "transfer" && (
        <section className="panel case-discovery-panel" aria-labelledby="case-ask-heading">
          <div className="section-heading">
            <h2 id="case-ask-heading">{ui.askHeading}</h2>
            <span>{ui.requestedCounter(revealedFacts.length, viewModel.factButtons.length)}</span>
          </div>

          <div className="case-fact-buttons">
            {viewModel.factButtons.map((fact) => (
              <button
                key={fact.id}
                type="button"
                className={`case-fact-button ${fact.revealed ? "is-revealed" : ""}`}
                onClick={() => handleFactClick(fact.id)}
              >
                <span>{fact.question}</span>
                {fact.revealed && (
                  <span className="case-fact-state">{ui.requestedBadge}</span>
                )}
              </button>
            ))}
          </div>

          {revealedFacts.length > 0 && (
            <div className="case-revealed-list" aria-label={ui.revealedFactsAria}>
              {revealedFacts.map((fact) => (
                <article
                  key={fact.id}
                  tabIndex={-1}
                  ref={(el) => {
                    factCardRefs.current[fact.id] = el;
                  }}
                  className="case-reveal-item"
                >
                  <div className="case-reveal-head">
                    <h3>{fact.question}</h3>
                    <span>
                      {fact.phase === "investigate" ? ui.phaseInitial : ui.phaseRevision}
                    </span>
                  </div>
                  <p>{fact.response}</p>
                </article>
              ))}
            </div>
          )}

          <div className="case-hint-row">
            {!viewModel.revealedHint ? (
              <button
                type="button"
                className="secondary-button"
                onClick={handleHintClick}
              >
                {ui.getHintButton}
              </button>
            ) : (
              <div className="case-hint-card">
                <strong>
                  {ui.hintTitle(
                    viewModel.revealedHint.phase === "investigate"
                      ? ui.phaseInitial
                      : ui.phaseRevision
                  )}
                </strong>
                <p>{viewModel.revealedHint.text}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {activeRun.stage === "investigate" && (
        <section className="panel case-response-panel">
          <h2 ref={phaseHeadingRef} tabIndex={-1}>
            {ui.initialHeading}
          </h2>
          <p>{copy.candidateInstruction}</p>
          <p className="case-privacy-note">{copy.privacyReminder}</p>

          <fieldset ref={stanceGroupRef} className="case-stance-fieldset">
            <legend>{ui.stanceLegend}</legend>
            <div className="case-stance-list">
              {viewModel.stances.map((stance) => (
                <label
                  key={stance.id}
                  className={`case-stance-option ${
                    activeRun.stance === stance.id ? "is-selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="case-stance"
                    value={stance.id}
                    checked={activeRun.stance === stance.id}
                    onChange={() => {
                      setValidationError(null);
                      onSelectStance(stance.id);
                    }}
                  />
                  <span>{stance.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="case-answer-field">
            <label htmlFor="case-initial-answer">{ui.yourRecLabel}</label>
            <textarea
              ref={textareaRef}
              id="case-initial-answer"
              rows={6}
              value={activeRun.draft}
              onChange={(event) => {
                if (validationError && event.target.value.trim().length > 0) {
                  setValidationError(null);
                }
                onUpdateDraft("investigate", event.target.value);
              }}
              placeholder={ui.yourRecPlaceholder}
              aria-describedby={displayedError ? "case-form-error" : undefined}
            />
          </div>

          {displayedError && (
            <p id="case-form-error" className="case-inline-error" role="alert">
              {displayedError}
            </p>
          )}

          <div className="case-stage-actions">
            <button
              type="button"
              className="primary-button"
              onClick={handleInitialSubmit}
            >
              {ui.submitRecButton}
            </button>
          </div>
        </section>
      )}

      {activeRun.stage === "revise" && (
        <section className="panel case-response-panel">
          <h2 ref={phaseHeadingRef} tabIndex={-1}>
            {ui.reviseHeading}
          </h2>

          <div className="case-locked-initial">
            <p className="case-field-label">
              {ui.lockedInitialStance}:{" "}
              <strong>
                {spec.stances.find((s) => s.id === activeRun.stance)?.label}
              </strong>
            </p>
            <p className="case-prose-pre">{activeRun.initial}</p>
          </div>

          <div className="case-challenge-box">
            <strong>{ui.followUpChallenge}</strong>
            <p>{viewModel.challengeText}</p>
          </div>

          <div className="case-answer-field">
            <label htmlFor="case-revision-answer">{ui.revisedRecLabel}</label>
            <p className="case-muted-copy">
              {ui.revisedRecHelp} {copy.privacyReminder}
            </p>
            <textarea
              ref={textareaRef}
              id="case-revision-answer"
              rows={6}
              value={activeRun.draft}
              onChange={(event) => {
                if (validationError && event.target.value.trim().length > 0) {
                  setValidationError(null);
                }
                onUpdateDraft("revise", event.target.value);
              }}
              placeholder={ui.revisedRecPlaceholder}
              aria-describedby={displayedError ? "case-form-error" : undefined}
            />
          </div>

          {displayedError && (
            <p id="case-form-error" className="case-inline-error" role="alert">
              {displayedError}
            </p>
          )}

          <div className="case-stage-actions">
            <button
              type="button"
              className="primary-button"
              onClick={handleRevisionSubmit}
            >
              {ui.submitRevisionButton}
            </button>
          </div>
        </section>
      )}

      {activeRun.stage === "transfer" && (
        <section className="panel case-response-panel">
          <h2 ref={phaseHeadingRef} tabIndex={-1}>
            {ui.transferHeading}
          </h2>
          <p className="case-transfer-prompt">{viewModel.transferQuestion}</p>
          <p className="case-privacy-note">{copy.privacyReminder}</p>

          <div className="case-answer-field">
            <label htmlFor="case-transfer-answer">{ui.transferLabel}</label>
            <textarea
              ref={textareaRef}
              id="case-transfer-answer"
              rows={5}
              value={activeRun.draft}
              onChange={(event) => {
                if (validationError && event.target.value.trim().length > 0) {
                  setValidationError(null);
                }
                onUpdateDraft("transfer", event.target.value);
              }}
              placeholder={ui.transferPlaceholder}
              aria-describedby={displayedError ? "case-form-error" : undefined}
            />
          </div>

          {displayedError && (
            <p id="case-form-error" className="case-inline-error" role="alert">
              {displayedError}
            </p>
          )}

          <div className="case-stage-actions case-stage-actions--split">
            <button
              type="button"
              className="secondary-button"
              onClick={() => handleTransferSubmit("skip")}
            >
              {ui.skipQuestion}
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => handleTransferSubmit("answer")}
            >
              {ui.submitResponse}
            </button>
          </div>
        </section>
      )}

      {confirmDiscardOpen === "discard" && (
        <ModalOverlay
          className="case-confirm-dialog"
          dialogRef={discardDialogRef}
          labelledBy="discard-active-case-title"
          onClose={closeDiscardDialog}
          onKeyDown={(event) => trapFocusInDialog(event, discardDialogRef.current)}
        >
          <h2 id="discard-active-case-title">{ui.discardModalTitle}</h2>
          <p>{ui.discardModalBody}</p>
          <div className="case-dialog-actions">
            <button
              ref={cancelDiscardRef}
              type="button"
              className="secondary-button"
              onClick={closeDiscardDialog}
            >
              {ui.cancel}
            </button>
            <button
              type="button"
              className="primary-button case-danger-fill"
              onClick={() => {
                setConfirmDiscardOpen(null);
                onDiscardActiveCase();
              }}
            >
              {ui.confirmDiscard}
            </button>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
}
