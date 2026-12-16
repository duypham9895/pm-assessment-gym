import { useEffect, useRef, useState, type ReactNode } from "react";
import { ModalOverlay, trapFocusInDialog } from "../ModalOverlay";
import { projectCandidateCaseView } from "./catalog";
import { CASE_COPY } from "./messages";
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
  onSubmitInitial: () => { ok: boolean; errorField?: "stance" | "draft"; errorMessage?: string };
  onSubmitRevision: () => { ok: boolean; errorMessage?: string };
  onSubmitTransfer: (action: "answer" | "skip") => { ok: boolean; errorMessage?: string };
  onSaveCriterionRating: (
    runId: string,
    params: {
      skill: Skill;
      level: Level;
      source?: Source;
      quote?: string;
      missing?: string;
    }
  ) => { ok: boolean; error?: string };
  onUpdateTransferReview: (
    runId: string,
    transferReview: Exclude<TransferReview, "skipped">
  ) => void;
};

const STEPS: readonly { id: CaseRun["stage"]; label: string }[] = [
  { id: "investigate", label: "Investigate" },
  { id: "revise", label: "Defend & revise" },
  { id: "transfer", label: "Transfer" },
  { id: "review", label: "Review" },
];

export function CaseWorkspaceView({
  spec,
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
  const { envelope, incompatibleCaseIds, persistenceError } = storageState;
  const activeRun = envelope.activeRun;
  const isCurrentActive = activeRun?.caseId === spec.id;
  const hasDifferentActiveRun = Boolean(activeRun && activeRun.caseId !== spec.id);
  const completedRuns = envelope.completedRuns[spec.id] ?? [];
  const viewingReviewRun = viewingReviewRunId
    ? completedRuns.find((run) => run.runId === viewingReviewRunId)
    : undefined;
  const isIncompatible = incompatibleCaseIds.includes(spec.id);

  const [validationError, setValidationError] = useState<string | null>(null);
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

  // Brief View (before Start case) — zero hidden facts, challenges, or solution in DOM
  if (!isCurrentActive || !activeRun) {
    const latestCompleted = completedRuns[0];
    return (
      <div className="stack case-stack">
        <header className="top-header">
          <div>
            <p className="case-meta-line">
              {spec.difficulty === "hard" ? "Hard" : "Medium"} · {spec.skill}
            </p>
            <h1 className="case-title-display">{spec.title}</h1>
          </div>
          <div className="header-actions">
            {themeToggle}
            <button type="button" className="secondary-button" onClick={onBackToLibrary}>
              Case library
            </button>
          </div>
        </header>

        {persistenceError && (
          <section className="panel case-notice case-notice--warning" role="alert">
            <div>
              <strong>Storage notice</strong>
              <p>{persistenceError}</p>
            </div>
          </section>
        )}

        {isIncompatible && (
          <section className="panel case-notice case-notice--warning" role="alert">
            <div>
              <strong>Incompatible saved case</strong>
              <p>{CASE_COPY.incompatibleCase}</p>
            </div>
            <button
              type="button"
              className="secondary-button compact-button"
              onClick={() => onDiscardIncompatible(spec.id)}
            >
              Discard saved record
            </button>
          </section>
        )}

        {hasDifferentActiveRun && activeRun && (
          <section className="panel case-notice case-notice--info" role="status">
            <div>
              <strong>Another case is in progress in this tab</strong>
              <p>
                Finish or discard your active attempt before starting this case. Opening an
                earlier review does not discard your active draft.
              </p>
            </div>
            <div className="case-notice-actions">
              <button
                type="button"
                className="primary-button compact-button"
                onClick={() => onOpenCase(activeRun.caseId)}
              >
                Resume current case
              </button>
              <button
                ref={discardOpenerRef}
                type="button"
                className="secondary-button compact-button case-danger-button"
                onClick={() => openDiscardDialog("replace")}
              >
                Discard and start
              </button>
            </div>
          </section>
        )}

        <section className="panel case-brief-panel">
          <h2>How this exercise works</h2>
          <p>{spec.briefSummary}</p>
          <ol className="case-brief-steps">
            <li>Ask Engineering or Analytics for missing facts before locking a decision.</li>
            <li>Choose the closest operational stance and write your provisional recommendation.</li>
            <li>Respond to one follow-up challenge, then tackle a transfer question.</li>
            <li>Compare your initial and revised answers against the rubric.</li>
          </ol>
          <p className="case-muted-copy">{CASE_COPY.tabStorageNotice}</p>

          <div className="case-brief-actions">
            {!hasDifferentActiveRun && (
              <button
                type="button"
                className="primary-button"
                disabled={isIncompatible}
                onClick={() => onStartCase(spec.id)}
              >
                {latestCompleted ? "Try again" : "Start case"}
              </button>
            )}
            {latestCompleted && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => onOpenReview(latestCompleted.runId)}
              >
                Review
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
            <h2 id="replace-active-case-title">Discard active case and start this one?</h2>
            <p>
              Your unfinished draft and requested facts in the other case will be removed.
              Completed reviews stay untouched.
            </p>
            <div className="case-dialog-actions">
              <button
                ref={cancelDiscardRef}
                type="button"
                className="secondary-button"
                onClick={closeDiscardDialog}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-button case-danger-fill"
                onClick={() => {
                  setConfirmDiscardOpen(null);
                  onStartCase(spec.id, true);
                }}
              >
                Discard and start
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
      setLiveAnnouncement(`Revealed information for ${targetFact.question}: ${targetFact.response}`);
    } else if (res.outcome === "focused" && targetFact) {
      setLiveAnnouncement(`Focused existing answer for ${targetFact.question}.`);
      factCardRefs.current[factId]?.focus();
    }
  };

  const handleHintClick = () => {
    onRevealHint();
    setLiveAnnouncement(`Hint revealed: ${spec.hint}`);
  };

  const handleInitialSubmit = () => {
    const res = onSubmitInitial();
    if (!res.ok) {
      setValidationError(res.errorMessage ?? CASE_COPY.emptyAnswer);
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
      setValidationError(res.errorMessage ?? CASE_COPY.emptyAnswer);
      textareaRef.current?.focus();
      return;
    }
    setValidationError(null);
  };

  const handleTransferSubmit = (action: "answer" | "skip") => {
    const res = onSubmitTransfer(action);
    if (!res.ok) {
      setValidationError(res.errorMessage ?? CASE_COPY.emptyTransfer);
      textareaRef.current?.focus();
      return;
    }
    setValidationError(null);
  };

  const stageIdx = STEPS.findIndex((step) => step.id === activeRun.stage);

  return (
    <div className="stack case-stack">
      <header className="top-header">
        <div>
          <p className="case-meta-line">
            Step {stageIdx + 1} of 4 · {STEPS[stageIdx]?.label}
          </p>
          <h1 className="case-title-display">{spec.title}</h1>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button type="button" className="secondary-button" onClick={onBackToLibrary}>
            Case library
          </button>
          <button
            ref={discardOpenerRef}
            type="button"
            className="secondary-button case-danger-button"
            onClick={() => openDiscardDialog("discard")}
          >
            Discard case
          </button>
        </div>
      </header>

      <nav className="case-stepper" aria-label="Case interview steps">
        <ol>
          {STEPS.map((step, index) => {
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

      {persistenceError && (
        <section className="panel case-notice case-notice--warning" role="alert">
          <div>
            <strong>Storage notice</strong>
            <p>{persistenceError}</p>
          </div>
        </section>
      )}

      <div className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      {activeRun.stage !== "transfer" && (
        <section className="panel case-prompt-panel" aria-labelledby="case-brief-prompt-heading">
          <h2 id="case-brief-prompt-heading">Incident brief</h2>
          {viewModel.promptParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}

          {viewModel.startingTable && (
            <div
              className="case-table-scroll"
              role="region"
              tabIndex={0}
              aria-label="Checkout attempt metrics"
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
            <h2 id="case-ask-heading">Ask for information</h2>
            <span>
              {revealedFacts.length}/{viewModel.factButtons.length} requested
            </span>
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
                  <span className="case-fact-state">Requested</span>
                )}
              </button>
            ))}
          </div>

          {revealedFacts.length > 0 && (
            <div className="case-revealed-list" aria-label="Revealed case facts">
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
                      {fact.phase === "investigate" ? "Initial phase" : "Revision phase"}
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
                Get a hint
              </button>
            ) : (
              <div className="case-hint-card">
                <strong>
                  Hint (
                  {viewModel.revealedHint.phase === "investigate"
                    ? "Initial phase"
                    : "Revision phase"}
                  )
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
            Initial recommendation
          </h2>
          <p>{CASE_COPY.candidateInstruction}</p>
          <p className="case-privacy-note">{CASE_COPY.privacyReminder}</p>

          <fieldset ref={stanceGroupRef} className="case-stance-fieldset">
            <legend>Closest operational stance</legend>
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
            <label htmlFor="case-initial-answer">Your recommendation</label>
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
              placeholder="Write your recommendation, the evidence behind it, and what would change your mind."
              aria-describedby={validationError ? "case-form-error" : undefined}
            />
          </div>

          {validationError && (
            <p id="case-form-error" className="case-inline-error" role="alert">
              {validationError}
            </p>
          )}

          <div className="case-stage-actions">
            <button
              type="button"
              className="primary-button"
              onClick={handleInitialSubmit}
            >
              Submit recommendation
            </button>
          </div>
        </section>
      )}

      {activeRun.stage === "revise" && (
        <section className="panel case-response-panel">
          <h2 ref={phaseHeadingRef} tabIndex={-1}>
            Defend and revise
          </h2>

          <div className="case-locked-initial">
            <p className="case-field-label">
              Locked initial stance:{" "}
              <strong>
                {spec.stances.find((s) => s.id === activeRun.stance)?.label}
              </strong>
            </p>
            <p className="case-prose-pre">{activeRun.initial}</p>
          </div>

          <div className="case-challenge-box">
            <strong>Follow-up challenge</strong>
            <p>{viewModel.challengeText}</p>
          </div>

          <div className="case-answer-field">
            <label htmlFor="case-revision-answer">Revised recommendation</label>
            <p className="case-muted-copy">
              Answer the challenge and update your decision, or defend your original call with
              stronger evidence. {CASE_COPY.privacyReminder}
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
              placeholder="Write your revised recommendation in English or Vietnamese."
              aria-describedby={validationError ? "case-form-error" : undefined}
            />
          </div>

          {validationError && (
            <p id="case-form-error" className="case-inline-error" role="alert">
              {validationError}
            </p>
          )}

          <div className="case-stage-actions">
            <button
              type="button"
              className="primary-button"
              onClick={handleRevisionSubmit}
            >
              Submit revision
            </button>
          </div>
        </section>
      )}

      {activeRun.stage === "transfer" && (
        <section className="panel case-response-panel">
          <h2 ref={phaseHeadingRef} tabIndex={-1}>
            Transfer question
          </h2>
          <p className="case-transfer-prompt">{viewModel.transferQuestion}</p>
          <p className="case-privacy-note">{CASE_COPY.privacyReminder}</p>

          <div className="case-answer-field">
            <label htmlFor="case-transfer-answer">Your transfer response</label>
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
              placeholder="Explain the principle or measurement you would apply here."
              aria-describedby={validationError ? "case-form-error" : undefined}
            />
          </div>

          {validationError && (
            <p id="case-form-error" className="case-inline-error" role="alert">
              {validationError}
            </p>
          )}

          <div className="case-stage-actions case-stage-actions--split">
            <button
              type="button"
              className="secondary-button"
              onClick={() => handleTransferSubmit("skip")}
            >
              Skip this question
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => handleTransferSubmit("answer")}
            >
              Submit response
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
          <h2 id="discard-active-case-title">Discard this active attempt?</h2>
          <p>
            Your current draft and requested facts for this case will be removed. Completed
            reviews and timed MCQ attempts stay untouched.
          </p>
          <div className="case-dialog-actions">
            <button
              ref={cancelDiscardRef}
              type="button"
              className="secondary-button"
              onClick={closeDiscardDialog}
            >
              Cancel
            </button>
            <button
              type="button"
              className="primary-button case-danger-fill"
              onClick={() => {
                setConfirmDiscardOpen(null);
                onDiscardActiveCase();
              }}
            >
              Confirm discard
            </button>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
}
