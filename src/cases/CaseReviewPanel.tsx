import { useState, type ReactNode } from "react";
import { CASE_BY_ID, projectCandidateCaseView } from "./catalog";
import { CASE_COPY } from "./messages";
import { recommendNextCase } from "./reducer";
import {
  SKILL_LABELS,
  SKILL_ORDER,
  type CaseId,
  type CaseRun,
  type CaseSpec,
  type Level,
  type Skill,
  type Source,
  type TransferReview,
} from "./types";

type CaseReviewPanelProps = {
  spec: CaseSpec;
  run: CaseRun;
  completedRunsForCase: readonly CaseRun[];
  allCompletedRuns: Partial<Record<CaseId, CaseRun[]>>;
  hasDifferentActiveRun: boolean;
  themeToggle: ReactNode;
  onBackToLibrary: () => void;
  onBackToBrief: () => void;
  onTryAgain: () => void;
  onSelectNextCase: (caseId: CaseId) => void;
  onSaveCriterionRating: (params: {
    skill: Skill;
    level: Level;
    source?: Source;
    quote?: string;
    missing?: string;
  }) => { ok: boolean; error?: string };
  onUpdateTransferReview: (
    transferReview: Exclude<TransferReview, "skipped">
  ) => void;
};

type CriterionEditorState = {
  level: Level;
  source: Source;
  quote: string;
  missing: string;
  error?: string;
};

const LEVEL_LABELS: Record<Level, string> = {
  unassessed: "Not assessed",
  independent: "Demonstrated independently",
  after_prompt: "Demonstrated after prompt",
  not_yet: "Not yet demonstrated",
};

function splitPassages(text?: string): string[] {
  if (!text) return [];
  return text
    .split(/\n+|(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function initialEditorState(run: CaseRun, skill: Skill): CriterionEditorState {
  const existing = run.ratings[skill];
  if (!existing) {
    return {
      level: "unassessed",
      source: "initial",
      quote: "",
      missing: "",
    };
  }
  return {
    level: existing.level,
    source: existing.evidence?.source ?? "initial",
    quote: existing.evidence?.quote ?? "",
    missing: existing.missing ?? "",
  };
}

export function CaseReviewPanel({
  spec,
  run,
  completedRunsForCase,
  allCompletedRuns,
  hasDifferentActiveRun,
  themeToggle,
  onBackToLibrary,
  onBackToBrief,
  onTryAgain,
  onSelectNextCase,
  onSaveCriterionRating,
  onUpdateTransferReview,
}: CaseReviewPanelProps) {
  const viewModel = projectCandidateCaseView(spec, run);
  const review = viewModel.review!;
  const [editors, setEditors] = useState<Record<Skill, CriterionEditorState>>(() => ({
    measurement: initialEditorState(run, "measurement"),
    inference: initialEditorState(run, "inference"),
    decision: initialEditorState(run, "decision"),
  }));

  const initialFacts = viewModel.factButtons.filter(
    (fact) => fact.revealed && fact.phase === "investigate"
  );
  const revisionFacts = viewModel.factButtons.filter(
    (fact) => fact.revealed && fact.phase === "revise"
  );

  const sameVersionPrior = completedRunsForCase.find(
    (candidate) =>
      candidate.runId !== run.runId && candidate.caseVersion === run.caseVersion
  );
  const hasComparableRatings =
    Boolean(sameVersionPrior) &&
    Object.keys(sameVersionPrior?.ratings ?? {}).length > 0 &&
    Object.keys(run.ratings).length > 0;

  const catalogVersions: Record<CaseId, number> = {
    "checkout-mix": CASE_BY_ID["checkout-mix"].version,
    "payment-retry": CASE_BY_ID["payment-retry"].version,
    "duplicate-charge": CASE_BY_ID["duplicate-charge"].version,
  };

  const nextRecommendation = recommendNextCase({
    currentCaseId: spec.id,
    ratings: run.ratings,
    completedRuns: allCompletedRuns,
    catalogVersions,
  });
  const nextSpec = CASE_BY_ID[nextRecommendation.caseId];

  const handleFieldChange = (
    skill: Skill,
    patch: Partial<CriterionEditorState>
  ) => {
    setEditors((prev) => ({
      ...prev,
      [skill]: { ...prev[skill], ...patch, error: undefined },
    }));
  };

  const handleLevelChange = (skill: Skill, nextLevel: Level) => {
    const current = editors[skill];
    const nextSource: Source =
      nextLevel === "independent"
        ? "initial"
        : current.source;
    setEditors((prev) => ({
      ...prev,
      [skill]: {
        ...current,
        level: nextLevel,
        source: nextSource,
        error: undefined,
      },
    }));

    if (nextLevel === "unassessed") {
      onSaveCriterionRating({ skill, level: "unassessed" });
    }
  };

  const handleUseSelectedText = (skill: Skill) => {
    const selected = window.getSelection()?.toString().trim() ?? "";
    if (!selected) {
      handleFieldChange(skill, {
        error: "Highlight a phrase in your submitted text first, or tap a sentence below.",
      });
      return;
    }
    const sourceText =
      editors[skill].source === "initial" ? run.initial ?? "" : run.revision ?? "";
    if (!sourceText.includes(selected)) {
      handleFieldChange(skill, {
        error: CASE_COPY.invalidQuoteMissingFromSource,
      });
      return;
    }
    handleFieldChange(skill, { quote: selected, error: undefined });
  };

  const handleSaveCriterion = (skill: Skill) => {
    const state = editors[skill];
    const res = onSaveCriterionRating({
      skill,
      level: state.level,
      source: state.source,
      quote: state.quote,
      missing: state.missing,
    });
    if (!res.ok) {
      setEditors((prev) => ({
        ...prev,
        [skill]: { ...prev[skill], error: res.error },
      }));
    }
  };

  const criteriaToRevisit = SKILL_ORDER.filter((skill) => {
    const level = run.ratings[skill]?.level;
    return level === "not_yet" || level === "after_prompt";
  });

  const initialStanceLabel =
    spec.stances.find((stance) => stance.id === run.stance)?.label ?? run.stance ?? "None";

  return (
    <div className="stack case-stack">
      <header className="top-header">
        <div>
          <p className="case-meta-line">Case Review · {spec.skill}</p>
          <h1 className="case-title-display">{spec.title}</h1>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button type="button" className="secondary-button" onClick={onBackToBrief}>
            Case brief
          </button>
          <button type="button" className="secondary-button" onClick={onBackToLibrary}>
            Case library
          </button>
        </div>
      </header>

      <section className="panel case-review-section" aria-labelledby="review-answers-heading">
        <div className="section-heading">
          <h2 id="review-answers-heading">Decision before and after</h2>
          <span>{run.completedAt ? `Completed in this tab` : "Completed run"}</span>
        </div>

        <div className="case-compare-grid">
          <article className="case-answer-column">
            <h3>Initial recommendation</h3>
            <p className="case-stance-note">
              Selected stance: <strong>{initialStanceLabel}</strong>
            </p>
            <p className="case-prose-pre">{run.initial}</p>
          </article>

          <article className="case-answer-column">
            <h3>Revised recommendation</h3>
            <p className="case-stance-note">
              Challenge: <strong>{viewModel.challengeText}</strong>
            </p>
            <p className="case-prose-pre">{run.revision}</p>
          </article>
        </div>

        <div className="case-facts-audit">
          <div className="case-audit-group">
            <h3>Facts requested before initial decision ({initialFacts.length})</h3>
            {initialFacts.length === 0 ? (
              <p className="case-muted-copy">No facts requested before initial submission.</p>
            ) : (
              <ul>
                {initialFacts.map((fact) => (
                  <li key={fact.id}>
                    <strong>{fact.question}</strong> {fact.response}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="case-audit-group">
            <h3>Facts requested during revision ({revisionFacts.length})</h3>
            {revisionFacts.length === 0 ? (
              <p className="case-muted-copy">No additional facts requested during revision.</p>
            ) : (
              <ul>
                {revisionFacts.map((fact) => (
                  <li key={fact.id}>
                    <strong>{fact.question}</strong> {fact.response}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="case-audit-group">
            <h3>Unused facts ({review.unusedFacts.length})</h3>
            {review.unusedFacts.length === 0 ? (
              <p className="case-muted-copy">All authored facts were requested.</p>
            ) : (
              <ul>
                {review.unusedFacts.map((fact) => (
                  <li key={fact.id}>
                    <strong>{fact.question}</strong> {fact.response}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className="case-hint-audit">
            <strong>Hint used:</strong>{" "}
            {run.hintAt
              ? `${run.hintAt === "investigate" ? "During initial investigation" : "During revision"} — “${spec.hint}”`
              : "No hint used"}
          </p>
        </div>
      </section>

      <section className="panel case-review-section" aria-labelledby="review-leap-heading">
        <h2 id="review-leap-heading">Unsupported leap to avoid</h2>
        <p className="case-leap-callout">{review.unsupportedLeap}</p>
      </section>

      <section className="panel case-review-section" aria-labelledby="review-self-heading">
        <div className="section-heading">
          <h2 id="review-self-heading">Check your answer against the rubric</h2>
          <span className="case-source-label">Source: Self-review</span>
        </div>
        <p className="case-muted-copy">
          Rate each criterion honestly against your own words. Leaving a criterion as{" "}
          <strong>Not assessed</strong> never counts as a failure.
        </p>

        <div className="case-rubric-list">
          {SKILL_ORDER.map((skill) => {
            const editor = editors[skill];
            const savedRating = run.ratings[skill];
            const measurementBlockedByHint =
              skill === "measurement" && run.hintAt === "investigate";
            const passages = splitPassages(
              editor.source === "initial" ? run.initial : run.revision
            );

            return (
              <article className="case-rubric-item" key={skill}>
                <div className="case-rubric-head">
                  <div>
                    <h3>{SKILL_LABELS[skill]}</h3>
                    <p>{review.rubric[skill]}</p>
                  </div>
                  <span className="case-rating-status">
                    Saved: {LEVEL_LABELS[savedRating?.level ?? "unassessed"]}
                  </span>
                </div>

                <div className="case-rubric-controls">
                  <label className="case-field-label" htmlFor={`level-${skill}`}>
                    Self-rating for {SKILL_LABELS[skill]}
                  </label>
                  <select
                    id={`level-${skill}`}
                    value={editor.level}
                    onChange={(event) =>
                      handleLevelChange(skill, event.target.value as Level)
                    }
                  >
                    <option value="unassessed">{LEVEL_LABELS.unassessed}</option>
                    <option value="independent" disabled={measurementBlockedByHint}>
                      {LEVEL_LABELS.independent}
                      {measurementBlockedByHint ? " (blocked by initial hint)" : ""}
                    </option>
                    <option value="after_prompt">{LEVEL_LABELS.after_prompt}</option>
                    <option value="not_yet">{LEVEL_LABELS.not_yet}</option>
                  </select>

                  {measurementBlockedByHint && (
                    <p className="case-muted-copy">
                      Initial measurement hint recorded; only post-prompt or not-yet levels apply.
                    </p>
                  )}

                  {(editor.level === "independent" || editor.level === "after_prompt") && (
                    <div className="case-evidence-picker">
                      {editor.level === "after_prompt" && (
                        <div className="case-source-switch">
                          <span className="case-field-label">Quote source</span>
                          <div className="segmented-control">
                            <button
                              type="button"
                              className={editor.source === "initial" ? "active" : ""}
                              aria-pressed={editor.source === "initial"}
                              onClick={() =>
                                handleFieldChange(skill, { source: "initial", quote: "" })
                              }
                            >
                              Initial text
                            </button>
                            <button
                              type="button"
                              className={editor.source === "revision" ? "active" : ""}
                              aria-pressed={editor.source === "revision"}
                              onClick={() =>
                                handleFieldChange(skill, { source: "revision", quote: "" })
                              }
                            >
                              Revision text
                            </button>
                          </div>
                        </div>
                      )}

                      {passages.length > 0 && (
                        <div className="case-passage-chips" aria-label={`Selectable passages for ${SKILL_LABELS[skill]}`}>
                          {passages.map((passage, idx) => (
                            <button
                              key={`${skill}-p-${idx}`}
                              type="button"
                              className={`case-passage-chip ${
                                editor.quote.trim() === passage ? "active" : ""
                              }`}
                              onClick={() => handleFieldChange(skill, { quote: passage })}
                            >
                              {passage}
                            </button>
                          ))}
                        </div>
                      )}

                      <label className="case-field-label" htmlFor={`quote-${skill}`}>
                        Supporting passage from {editor.source} response
                      </label>
                      <input
                        id={`quote-${skill}`}
                        type="text"
                        value={editor.quote}
                        onChange={(event) =>
                          handleFieldChange(skill, { quote: event.target.value })
                        }
                        placeholder="Paste or tap a passage from your answer"
                      />

                      <div className="case-evidence-actions">
                        <button
                          type="button"
                          className="secondary-button compact-button"
                          onClick={() => handleUseSelectedText(skill)}
                        >
                          Use selected text
                        </button>
                        <button
                          type="button"
                          className="primary-button compact-button"
                          onClick={() => handleSaveCriterion(skill)}
                        >
                          Save rating
                        </button>
                      </div>
                    </div>
                  )}

                  {editor.level === "not_yet" && (
                    <div className="case-evidence-picker">
                      <label className="case-field-label" htmlFor={`missing-${skill}`}>
                        Missing element against this criterion
                      </label>
                      <input
                        id={`missing-${skill}`}
                        type="text"
                        value={editor.missing}
                        onChange={(event) =>
                          handleFieldChange(skill, { missing: event.target.value })
                        }
                        placeholder="Name the calculation, limit, or guardrail you missed"
                      />
                      <div className="case-evidence-actions">
                        <button
                          type="button"
                          className="primary-button compact-button"
                          onClick={() => handleSaveCriterion(skill)}
                        >
                          Save rating
                        </button>
                      </div>
                    </div>
                  )}

                  {editor.error && (
                    <p className="case-inline-error" role="alert">
                      {editor.error}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="panel case-review-section" aria-labelledby="review-worked-heading">
        <div className="section-heading">
          <h2 id="review-worked-heading">Worked reasoning &amp; calculations</h2>
          <span>Reference math</span>
        </div>

        <ol className="case-reasoning-list">
          {review.reasoningSteps.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ol>

        <div className="case-worked-box">
          <h3>One defensible answer</h3>
          <p>{review.defensibleAnswer}</p>
        </div>

        <div className="case-alt-box">
          <h3>Acceptable alternatives</h3>
          <p>{review.acceptableAlternatives}</p>
        </div>
      </section>

      <section className="panel case-review-section" aria-labelledby="review-transfer-heading">
        <div className="section-heading">
          <h2 id="review-transfer-heading">Transfer check</h2>
          <span className="case-source-label">Source: Self-review</span>
        </div>
        <p className="case-transfer-prompt">{viewModel.transferQuestion}</p>
        {run.transfer?.kind === "answered" ? (
          <>
            <p className="case-prose-pre">{run.transfer.text}</p>
            <div className="case-source-switch">
              <span className="case-field-label">Transfer self-check</span>
              <div className="segmented-control">
                <button
                  type="button"
                  className={run.transferReview === "applied" ? "active" : ""}
                  aria-pressed={run.transferReview === "applied"}
                  onClick={() => onUpdateTransferReview("applied")}
                >
                  Applied the rule
                </button>
                <button
                  type="button"
                  className={run.transferReview === "needs_work" ? "active" : ""}
                  aria-pressed={run.transferReview === "needs_work"}
                  onClick={() => onUpdateTransferReview("needs_work")}
                >
                  Needs more work
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="case-muted-copy">
            Skipped — no transfer evidence was recorded for this run.
          </p>
        )}

        <div className="case-alt-box">
          <h3>What to look for</h3>
          <p>{review.transferAnchor}</p>
        </div>
      </section>

      <section className="panel case-review-section" aria-labelledby="review-next-heading">
        <h2 id="review-next-heading">Next step</h2>

        {hasComparableRatings && sameVersionPrior && (
          <div className="case-version-compare">
            <h3>Same-version comparison in this tab (v{run.caseVersion})</h3>
            <ul className="case-compare-list">
              {SKILL_ORDER.map((skill) => (
                <li key={skill}>
                  <strong>{SKILL_LABELS[skill]}:</strong>{" "}
                  {LEVEL_LABELS[sameVersionPrior.ratings[skill]?.level ?? "unassessed"]} →{" "}
                  {LEVEL_LABELS[run.ratings[skill]?.level ?? "unassessed"]}
                </li>
              ))}
            </ul>
          </div>
        )}

        {criteriaToRevisit.length > 0 && (
          <p className="case-revisit-note">
            Criteria to revisit:{" "}
            <strong>
              {criteriaToRevisit.map((skill) => SKILL_LABELS[skill]).join(", ")}
            </strong>
            .
          </p>
        )}

        <div className="case-next-drill-row">
          <div>
            <h3>Recommended next case: {nextSpec.title}</h3>
            <p className="case-muted-copy">
              {nextRecommendation.skill
                ? `Targets ${SKILL_LABELS[nextRecommendation.skill]} from your self-review.`
                : nextRecommendation.reason === "untried"
                  ? "Next untried case in the payments sequence."
                  : "Next case in the catalog cycle."}
            </p>
          </div>
          <div className="case-next-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onTryAgain}
              disabled={hasDifferentActiveRun}
              title={
                hasDifferentActiveRun
                  ? "Open Case brief to discard or finish your active case first."
                  : undefined
              }
            >
              Try again
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => onSelectNextCase(nextSpec.id)}
            >
              View next case
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
