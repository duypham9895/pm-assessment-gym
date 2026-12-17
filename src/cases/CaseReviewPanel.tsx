import { useId, useState, type ReactNode } from "react";
import {
  CASE_UI,
  getCaseCopy,
  getLevelLabel,
  getLocalizedCaseSpec,
  getSkillLabel,
  localizeCaseError,
} from "../i18n/cases.vi";
import { useLocale } from "../i18n/LocaleContext";
import { DiscoveryPulsePanel } from "../DiscoveryPulsePanel";
import {
  clearSavedSprintPassCode,
  loadSavedSprintPassCode,
  saveSprintPassCode,
} from "../sprintPassClient";
import { CASE_BY_ID, projectCandidateCaseView } from "./catalog";
import { recommendNextCase, type ReducerErrorCode } from "./reducer";
import {
  CASE_ORDER,
  SKILL_ORDER,
  type CaseId,
  type CaseRun,
  type CaseSpec,
  type Level,
  type Rating,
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
    origin?: "self" | "model_suggestion";
  }) => { ok: boolean; errorCode?: ReducerErrorCode; error?: string };
  onUpdateTransferReview: (
    transferReview: Exclude<TransferReview, "skipped">
  ) => void;
};

type CriterionEditorState = {
  level: Level;
  source: Source;
  quote: string;
  missing: string;
  errorCode?: ReducerErrorCode;
  error?: string;
  selectionHighlightError?: boolean;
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
  spec: baseSpec,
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
  const { locale } = useLocale();
  const ui = CASE_UI[locale];
  const copy = getCaseCopy(locale);
  const spec = getLocalizedCaseSpec(baseSpec.id, locale);

  const viewModel = projectCandidateCaseView(spec, run);
  const review = viewModel.review!;
  const [editors, setEditors] = useState<Record<Skill, CriterionEditorState>>(() => ({
    measurement: initialEditorState(run, "measurement"),
    inference: initialEditorState(run, "inference"),
    decision: initialEditorState(run, "decision"),
  }));
  const passCodeId = useId();
  const [passCode, setPassCode] = useState(() => loadSavedSprintPassCode());
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<Partial<Record<Skill, Rating>> | null>(
    null
  );
  const [aiMeta, setAiMeta] = useState<{
    model: string;
    estimatedCostUsd: number;
    fabricatedQuotesRejected: number;
  } | null>(null);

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

  const catalogVersions = Object.fromEntries(
    CASE_ORDER.map((id) => [id, CASE_BY_ID[id].version])
  ) as Record<CaseId, number>;

  const nextRecommendation = recommendNextCase({
    currentCaseId: spec.id,
    ratings: run.ratings,
    completedRuns: allCompletedRuns,
    catalogVersions,
  });
  const nextSpec = getLocalizedCaseSpec(nextRecommendation.caseId, locale);

  const handleFieldChange = (
    skill: Skill,
    patch: Partial<CriterionEditorState>
  ) => {
    setEditors((prev) => ({
      ...prev,
      [skill]: {
        ...prev[skill],
        ...patch,
        error: undefined,
        errorCode: undefined,
        selectionHighlightError: false,
      },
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
        errorCode: undefined,
        selectionHighlightError: false,
      },
    }));

    if (nextLevel === "unassessed") {
      onSaveCriterionRating({ skill, level: "unassessed" });
    }
  };

  const handleUseSelectedText = (skill: Skill) => {
    const selected = window.getSelection()?.toString().trim() ?? "";
    if (!selected) {
      setEditors((prev) => ({
        ...prev,
        [skill]: {
          ...prev[skill],
          selectionHighlightError: true,
          errorCode: undefined,
          error: undefined,
        },
      }));
      return;
    }
    const sourceText =
      editors[skill].source === "initial" ? run.initial ?? "" : run.revision ?? "";
    if (!sourceText.includes(selected)) {
      setEditors((prev) => ({
        ...prev,
        [skill]: {
          ...prev[skill],
          selectionHighlightError: false,
          errorCode: "invalid_quote_missing",
          error: copy.invalidQuoteMissingFromSource,
        },
      }));
      return;
    }
    handleFieldChange(skill, { quote: selected });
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
        [skill]: {
          ...prev[skill],
          selectionHighlightError: false,
          errorCode: res.errorCode,
          error: res.error,
        },
      }));
    }
  };

  const handleRequestAiSuggestion = async () => {
    if (aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch("/api/case-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: spec.id,
          initial: run.initial ?? "",
          revision: run.revision ?? "",
          hintAt: run.hintAt,
          locale,
          passCode: passCode.trim() || undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        model?: string;
        ratings?: Partial<Record<Skill, Rating>>;
        fabricatedQuotesRejected?: number;
        estimatedCostUsd?: number;
      };
      if (response.status === 401 && data.code === "pass_required") {
        setAiError(ui.aiPassRequiredError);
        return;
      }
      if (response.status === 401 && data.code === "pass_expired") {
        setAiError(ui.aiPassExpiredError);
        return;
      }
      if (response.status === 429 && data.code === "pass_quota_exhausted") {
        setAiError(ui.aiPassQuotaError);
        return;
      }
      if (!response.ok || !data.ok || !data.ratings) {
        setAiError(copy.aiFallback);
        return;
      }
      setAiSuggestions(data.ratings);
      setAiMeta({
        model: data.model ?? "",
        estimatedCostUsd: data.estimatedCostUsd ?? 0,
        fabricatedQuotesRejected: data.fabricatedQuotesRejected ?? 0,
      });
    } catch {
      setAiError(copy.aiFallback);
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyAiSuggestion = (skill: Skill, suggestion: Rating) => {
    const nextSource: Source = suggestion.evidence?.source ?? "initial";
    const nextQuote = suggestion.evidence?.quote ?? "";
    const nextMissing = suggestion.missing ?? "";
    setEditors((prev) => ({
      ...prev,
      [skill]: {
        level: suggestion.level,
        source: nextSource,
        quote: nextQuote,
        missing: nextMissing,
      },
    }));
    onSaveCriterionRating({
      skill,
      level: suggestion.level,
      source: suggestion.evidence?.source,
      quote: nextQuote,
      missing: nextMissing,
      origin: "model_suggestion",
    });
  };

  const criteriaToRevisit = SKILL_ORDER.filter((skill) => {
    const level = run.ratings[skill]?.level;
    return level === "not_yet" || level === "after_prompt";
  });

  const initialStanceLabel =
    spec.stances.find((stance) => stance.id === run.stance)?.label ?? run.stance ?? ui.noneText;

  return (
    <div className="stack case-stack">
      <header className="top-header">
        <div>
          <p className="case-meta-line">{ui.reviewMetaPrefix} · {spec.skill}</p>
          <h1 className="case-title-display">{spec.title}</h1>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button type="button" className="secondary-button" onClick={onBackToBrief}>
            {ui.caseBriefButton}
          </button>
          <button type="button" className="secondary-button" onClick={onBackToLibrary}>
            {ui.caseLibraryButton}
          </button>
        </div>
      </header>

      <section className="panel case-review-section" aria-labelledby="review-answers-heading">
        <div className="section-heading">
          <h2 id="review-answers-heading">{ui.beforeAfterHeading}</h2>
          <span>{run.completedAt ? ui.completedInTabBadge : ui.completedRunBadge}</span>
        </div>

        <div className="case-compare-grid">
          <article className="case-answer-column">
            <h3>{ui.initialHeading}</h3>
            <p className="case-stance-note">
              {ui.selectedStanceLabel}: <strong>{initialStanceLabel}</strong>
            </p>
            <p className="case-prose-pre">{run.initial}</p>
          </article>

          <article className="case-answer-column">
            <h3>{ui.revisedRecLabel}</h3>
            <p className="case-stance-note">
              {ui.challengeLabel}: <strong>{viewModel.challengeText}</strong>
            </p>
            <p className="case-prose-pre">{run.revision}</p>
          </article>
        </div>

        <div className="case-facts-audit">
          <div className="case-audit-group">
            <h3>{ui.factsBeforeInitialHeading(initialFacts.length)}</h3>
            {initialFacts.length === 0 ? (
              <p className="case-muted-copy">{ui.factsBeforeInitialEmpty}</p>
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
            <h3>{ui.factsDuringRevisionHeading(revisionFacts.length)}</h3>
            {revisionFacts.length === 0 ? (
              <p className="case-muted-copy">{ui.factsDuringRevisionEmpty}</p>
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
            <h3>{ui.unusedFactsHeading(review.unusedFacts.length)}</h3>
            {review.unusedFacts.length === 0 ? (
              <p className="case-muted-copy">{ui.unusedFactsEmpty}</p>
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
            <strong>{ui.hintUsedLabel}:</strong>{" "}
            {run.hintAt
              ? `${
                  run.hintAt === "investigate" ? ui.hintDuringInitial : ui.hintDuringRevision
                }: "${spec.hint}"`
              : ui.noHintUsed}
          </p>
        </div>
      </section>

      <section className="panel case-review-section" aria-labelledby="review-leap-heading">
        <h2 id="review-leap-heading">{ui.unsupportedLeapHeading}</h2>
        <p className="case-leap-callout">{review.unsupportedLeap}</p>
      </section>

      <section className="panel case-review-section" aria-labelledby="review-self-heading">
        <div className="section-heading">
          <h2 id="review-self-heading">{ui.rubricHeading}</h2>
          <span className="case-source-label">{ui.selfReviewSourceBadge}</span>
        </div>
        <p className="case-muted-copy">{ui.rubricHelp(getLevelLabel("unassessed", locale))}</p>

        <div className="case-ai-bar">
          <div className="case-ai-bar-copy">
            <strong>{ui.aiSuggestHeading}</strong>
            <p className="case-muted-copy">{ui.aiSuggestDesc}</p>
          </div>
          <div className="case-ai-controls">
            <div className="case-ai-code-field">
              <label className="case-field-label" htmlFor={passCodeId}>
                {ui.aiPassCodeLabel}
              </label>
              <input
                id={passCodeId}
                type="text"
                value={passCode}
                placeholder={ui.aiPassCodePlaceholder}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && event.nativeEvent.isComposing) {
                    event.preventDefault();
                  }
                }}
                onChange={(event) => {
                  const next = event.target.value;
                  setPassCode(next);
                  if (next.trim()) {
                    saveSprintPassCode(next);
                  } else {
                    clearSavedSprintPassCode();
                  }
                }}
              />
            </div>
            <button
              type="button"
              className="secondary-button"
              disabled={aiLoading}
              onClick={handleRequestAiSuggestion}
            >
              {aiLoading ? ui.aiSuggestLoading : ui.aiSuggestButton}
            </button>
          </div>
          {aiError && (
            <p className="case-ai-status" role="status" aria-live="polite">
              {aiError}
            </p>
          )}
          {aiMeta && (
            <p className="case-muted-copy case-ai-meta" role="status" aria-live="polite">
              {ui.aiCostPrefix}: ${aiMeta.estimatedCostUsd.toFixed(4)}
              {aiMeta.fabricatedQuotesRejected > 0
                ? ` · ${ui.aiFilteredQuotesNote(aiMeta.fabricatedQuotesRejected)}`
                : ""}
            </p>
          )}
        </div>

        <div className="case-rubric-list">
          {SKILL_ORDER.map((skill) => {
            const editor = editors[skill];
            const savedRating = run.ratings[skill];
            const aiSuggestion = aiSuggestions?.[skill];
            const skillLabel = getSkillLabel(skill, locale);
            const measurementBlockedByHint =
              skill === "measurement" && run.hintAt === "investigate";
            const passages = splitPassages(
              editor.source === "initial" ? run.initial : run.revision
            );
            const editorError = editor.selectionHighlightError
              ? ui.highlightSelectionError
              : localizeCaseError(editor.errorCode, editor.error, locale);

            return (
              <article className="case-rubric-item" key={skill}>
                <div className="case-rubric-head">
                  <div>
                    <h3>{skillLabel}</h3>
                    <p>{review.rubric[skill]}</p>
                  </div>
                  <span className="case-rating-status">
                    {ui.savedStatusPrefix}:{" "}
                    {getLevelLabel(savedRating?.level ?? "unassessed", locale)}
                    {savedRating?.origin === "model_suggestion"
                      ? ui.aiSavedSuggestionSuffix
                      : ""}
                  </span>
                </div>

                {aiSuggestion && (
                  <div className="case-ai-suggestion-card">
                    <div className="case-ai-suggestion-head">
                      <span className="case-source-label">
                        {ui.aiSuggestionPreviewBadge} ·{" "}
                        {getLevelLabel(aiSuggestion.level, locale)}
                      </span>
                      <button
                        type="button"
                        className="secondary-button compact-button"
                        onClick={() => handleApplyAiSuggestion(skill, aiSuggestion)}
                      >
                        {savedRating?.origin === "model_suggestion" &&
                        savedRating.level === aiSuggestion.level
                          ? ui.aiAppliedNote
                          : ui.aiApplyButton}
                      </button>
                    </div>
                    <p className="case-muted-copy">
                      {aiSuggestion.evidence
                        ? `"${aiSuggestion.evidence.quote}"`
                        : aiSuggestion.missing}
                    </p>
                  </div>
                )}

                <div className="case-rubric-controls">
                  <label className="case-field-label" htmlFor={`level-${skill}`}>
                    {ui.selfRatingForPrefix} {skillLabel}
                  </label>
                  <select
                    id={`level-${skill}`}
                    value={editor.level}
                    onChange={(event) =>
                      handleLevelChange(skill, event.target.value as Level)
                    }
                  >
                    <option value="unassessed">{getLevelLabel("unassessed", locale)}</option>
                    <option value="independent" disabled={measurementBlockedByHint}>
                      {getLevelLabel("independent", locale)}
                      {measurementBlockedByHint ? ui.blockedByInitialHintSuffix : ""}
                    </option>
                    <option value="after_prompt">{getLevelLabel("after_prompt", locale)}</option>
                    <option value="not_yet">{getLevelLabel("not_yet", locale)}</option>
                  </select>

                  {measurementBlockedByHint && (
                    <p className="case-muted-copy">{ui.measurementHintNote}</p>
                  )}

                  {(editor.level === "independent" || editor.level === "after_prompt") && (
                    <div className="case-evidence-picker">
                      {editor.level === "after_prompt" && (
                        <div className="case-source-switch">
                          <span className="case-field-label">{ui.quoteSourceLabel}</span>
                          <div className="segmented-control">
                            <button
                              type="button"
                              className={editor.source === "initial" ? "active" : ""}
                              aria-pressed={editor.source === "initial"}
                              onClick={() =>
                                handleFieldChange(skill, { source: "initial", quote: "" })
                              }
                            >
                              {ui.initialTextOption}
                            </button>
                            <button
                              type="button"
                              className={editor.source === "revision" ? "active" : ""}
                              aria-pressed={editor.source === "revision"}
                              onClick={() =>
                                handleFieldChange(skill, { source: "revision", quote: "" })
                              }
                            >
                              {ui.revisionTextOption}
                            </button>
                          </div>
                        </div>
                      )}

                      {passages.length > 0 && (
                        <div
                          className="case-passage-chips"
                          aria-label={ui.selectablePassagesAria(skillLabel)}
                        >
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
                        {editor.source === "initial"
                          ? ui.supportingPassageFromInitial
                          : ui.supportingPassageFromRevision}
                      </label>
                      <input
                        id={`quote-${skill}`}
                        type="text"
                        value={editor.quote}
                        onChange={(event) =>
                          handleFieldChange(skill, { quote: event.target.value })
                        }
                        placeholder={ui.quotePlaceholder}
                      />

                      <div className="case-evidence-actions">
                        <button
                          type="button"
                          className="secondary-button compact-button"
                          onClick={() => handleUseSelectedText(skill)}
                        >
                          {ui.useSelectedText}
                        </button>
                        <button
                          type="button"
                          className="primary-button compact-button"
                          onClick={() => handleSaveCriterion(skill)}
                        >
                          {ui.saveRating}
                        </button>
                      </div>
                    </div>
                  )}

                  {editor.level === "not_yet" && (
                    <div className="case-evidence-picker">
                      <label className="case-field-label" htmlFor={`missing-${skill}`}>
                        {ui.missingElementLabel}
                      </label>
                      <input
                        id={`missing-${skill}`}
                        type="text"
                        value={editor.missing}
                        onChange={(event) =>
                          handleFieldChange(skill, { missing: event.target.value })
                        }
                        placeholder={ui.missingElementPlaceholder}
                      />
                      <div className="case-evidence-actions">
                        <button
                          type="button"
                          className="primary-button compact-button"
                          onClick={() => handleSaveCriterion(skill)}
                        >
                          {ui.saveRating}
                        </button>
                      </div>
                    </div>
                  )}

                  {editorError && (
                    <p className="case-inline-error" role="alert">
                      {editorError}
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
          <h2 id="review-worked-heading">{ui.workedHeading}</h2>
          <span>{ui.referenceMathBadge}</span>
        </div>

        <ol className="case-reasoning-list">
          {review.reasoningSteps.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ol>

        <div className="case-worked-box">
          <h3>{ui.defensibleAnswerHeading}</h3>
          <p>{review.defensibleAnswer}</p>
        </div>

        <div className="case-alt-box">
          <h3>{ui.altAnswersHeading}</h3>
          <p>{review.acceptableAlternatives}</p>
        </div>
      </section>

      <section className="panel case-review-section" aria-labelledby="review-transfer-heading">
        <div className="section-heading">
          <h2 id="review-transfer-heading">{ui.transferCheckHeading}</h2>
          <span className="case-source-label">{ui.selfReviewSourceBadge}</span>
        </div>
        <p className="case-transfer-prompt">{viewModel.transferQuestion}</p>
        {run.transfer?.kind === "answered" ? (
          <>
            <p className="case-prose-pre">{run.transfer.text}</p>
            <div className="case-source-switch">
              <span className="case-field-label">{ui.transferSelfCheckLabel}</span>
              <div className="segmented-control">
                <button
                  type="button"
                  className={run.transferReview === "applied" ? "active" : ""}
                  aria-pressed={run.transferReview === "applied"}
                  onClick={() => onUpdateTransferReview("applied")}
                >
                  {ui.appliedRule}
                </button>
                <button
                  type="button"
                  className={run.transferReview === "needs_work" ? "active" : ""}
                  aria-pressed={run.transferReview === "needs_work"}
                  onClick={() => onUpdateTransferReview("needs_work")}
                >
                  {ui.needsMoreWork}
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="case-muted-copy">{ui.skippedTransferCopy}</p>
        )}

        <div className="case-alt-box">
          <h3>{ui.whatToLookForHeading}</h3>
          <p>{review.transferAnchor}</p>
        </div>
      </section>

      <section className="panel case-review-section" aria-labelledby="review-next-heading">
        <h2 id="review-next-heading">{ui.nextStepHeading}</h2>

        {hasComparableRatings && sameVersionPrior && (
          <div className="case-version-compare">
            <h3>{ui.sameVersionHeading(run.caseVersion)}</h3>
            <ul className="case-compare-list">
              {SKILL_ORDER.map((skill) => (
                <li key={skill}>
                  <strong>{getSkillLabel(skill, locale)}:</strong>{" "}
                  {getLevelLabel(sameVersionPrior.ratings[skill]?.level ?? "unassessed", locale)} →{" "}
                  {getLevelLabel(run.ratings[skill]?.level ?? "unassessed", locale)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {criteriaToRevisit.length > 0 && (
          <p className="case-revisit-note">
            {ui.criteriaToRevisitLabel}:{" "}
            <strong>
              {criteriaToRevisit.map((skill) => getSkillLabel(skill, locale)).join(", ")}
            </strong>
            .
          </p>
        )}

        <div className="case-next-drill-row">
          <div>
            <h3>{ui.recommendedNextPrefix}: {nextSpec.title}</h3>
            <p className="case-muted-copy">
              {nextRecommendation.skill
                ? ui.recommendTargetSkill(getSkillLabel(nextRecommendation.skill, locale))
                : nextRecommendation.reason === "untried"
                  ? ui.recommendUntried
                  : ui.recommendCatalogCycle}
            </p>
          </div>
          <div className="case-next-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onTryAgain}
              disabled={hasDifferentActiveRun}
              title={hasDifferentActiveRun ? ui.blockedTryAgainTitle : undefined}
            >
              {ui.tryAgain}
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => onSelectNextCase(nextSpec.id)}
            >
              {ui.viewNextCase}
            </button>
          </div>
        </div>
      </section>

      <DiscoveryPulsePanel
        surface="case"
        contextId={run.runId}
        modeOrCaseId={spec.id}
      />
    </div>
  );
}
