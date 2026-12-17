import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { formatLocaleDateTime, formatLocaleDuration } from "./i18n/format";
import { useLocale } from "./i18n/LocaleContext";
import { localizeQuestion } from "./i18n/questions.vi";
import {
  formatTimingLineShort,
  getFeedbackModeLabel,
  getModeLabel,
  getConfidenceName,
  getPriorityReasonLabel,
  getTestConditionOptions,
  getTopicLabel,
  UI_COPY,
} from "./i18n/ui";
import { ModalOverlay, trapFocusInDialog } from "./ModalOverlay";
import type { TimingSummary } from "./questionTiming";
import { QUESTIONS } from "./questions";
import {
  buildShareReviewPacket,
  getDefaultShareContext,
  parseShareReviewPacketText,
  renderShareReviewMarkdown,
  type ShareCandidateContext,
  type ShareDetailPreset,
  type ShareReviewPacket,
} from "./shareReport";
import {
  findHostedShareReceipt,
  removeHostedShareReceipt,
  saveHostedShareReceipt,
  type HostedShareReceipt,
} from "./storage";
import { trackTelemetry } from "./telemetry";
import type { Attempt, Question, QuestionReview } from "./types";

const QUESTION_BY_ID = new Map(QUESTIONS.map((question) => [question.id, question]));

export function TimingSummaryPanel({ summary }: { summary: TimingSummary }) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const slowestMiss = summary.slowestMisses[0];
  const overInvested = summary.overInvestedQuestions[0];

  return (
    <section className="panel timing-panel">
      <div className="section-heading">
        <h2>{ui.pacingTitle}</h2>
        <span>{ui.pacingSub}</span>
      </div>
      <div className="timing-grid">
        <div>
          <strong>{ui.slowestMissedLabel}</strong>
          <p>
            {slowestMiss
              ? formatTimingLineShort(slowestMiss, locale)
              : ui.slowestMissedEmpty}
          </p>
        </div>
        <div>
          <strong>{ui.overInvestedLabel}</strong>
          <p>
            {overInvested
              ? ui.overInvestedLine(
                  overInvested.attemptQuestionNumber,
                  formatLocaleDuration(overInvested.totalVisibleSeconds, locale),
                  overInvested.estimatedSeconds
                )
              : ui.overInvestedEmpty}
          </p>
        </div>
        <div>
          <strong>{ui.unansweredExpiredLabel}</strong>
          <p>
            {summary.unansweredTimeExpired
              ? ui.unansweredExpiredYes
              : ui.unansweredExpiredNo}
          </p>
        </div>
      </div>
      <p className="timing-caveat">{summary.pacingCaveat}</p>
    </section>
  );
}

export function ShareReviewDialog({
  attempt,
  questions,
  reviews,
  onClose,
}: {
  attempt: Attempt;
  questions: Question[];
  reviews: QuestionReview[];
  onClose: () => void;
}) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const testConditionOptions = getTestConditionOptions(locale);
  const dialogRef = useRef<HTMLDivElement>(null);
  const copyButtonRef = useRef<HTMLButtonElement>(null);
  const previewRef = useRef<HTMLTextAreaElement>(null);
  const defaultContext = useMemo(
    () => getDefaultShareContext(attempt, locale),
    [attempt, locale]
  );
  const [identityMode, setIdentityMode] =
    useState<ShareCandidateContext["identityMode"]>(defaultContext.identityMode);
  const [displayLabel, setDisplayLabel] = useState(defaultContext.displayLabel ?? "");
  const [targetRoleOrAssessment, setTargetRoleOrAssessment] = useState(
    defaultContext.targetRoleOrAssessment
  );
  const [feedbackRequest, setFeedbackRequest] = useState(defaultContext.feedbackRequest);
  const [testConditions, setTestConditions] = useState<ShareCandidateContext["testConditions"]>(
    defaultContext.testConditions
  );
  const [deadline, setDeadline] = useState(defaultContext.deadline ?? "");
  const [targetCompanyOrProductArea, setTargetCompanyOrProductArea] = useState(
    defaultContext.targetCompanyOrProductArea ?? ""
  );
  const [selfAssessment, setSelfAssessment] = useState(defaultContext.selfAssessment ?? "");
  const [seniorQuestion, setSeniorQuestion] = useState(defaultContext.seniorQuestion ?? "");
  const [detailPreset, setDetailPreset] = useState<ShareDetailPreset>("safe_summary");
  const [isContextOpen, setIsContextOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [ttlDays, setTtlDays] = useState<7 | 14>(14);
  const [hostedConsent, setHostedConsent] = useState(false);
  const [hostedLoading, setHostedLoading] = useState(false);
  const [hostedRevoking, setHostedRevoking] = useState(false);
  const [hostedReceipt, setHostedReceipt] = useState<HostedShareReceipt | null>(null);
  const [hostedStatus, setHostedStatus] = useState("");
  const [hostedIsError, setHostedIsError] = useState(false);
  const ttlSelectId = useId();
  const consentCheckboxId = useId();
  const hostedUrlInputId = useId();
  const prevLocaleRef = useRef(locale);

  useEffect(() => {
    if (prevLocaleRef.current === locale) return;
    const prevDefaults = getDefaultShareContext(attempt, prevLocaleRef.current);
    const nextDefaults = getDefaultShareContext(attempt, locale);
    setTargetRoleOrAssessment((curr) =>
      curr === prevDefaults.targetRoleOrAssessment ? nextDefaults.targetRoleOrAssessment : curr
    );
    setFeedbackRequest((curr) =>
      curr === prevDefaults.feedbackRequest ? nextDefaults.feedbackRequest : curr
    );
    prevLocaleRef.current = locale;
  }, [attempt, locale]);

  useEffect(() => {
    copyButtonRef.current?.focus({ preventScroll: true });
  }, []);

  const currentPacket = useMemo(() => {
    const context: ShareCandidateContext = {
      identityMode,
      displayLabel,
      targetRoleOrAssessment,
      feedbackRequest,
      testConditions,
      deadline,
      targetCompanyOrProductArea,
      selfAssessment,
      seniorQuestion,
    };

    return buildShareReviewPacket({
      attempt,
      questions,
      reviews,
      context,
      options: { detailPreset },
      locale,
    });
  }, [
    attempt,
    deadline,
    detailPreset,
    displayLabel,
    feedbackRequest,
    identityMode,
    locale,
    questions,
    reviews,
    selfAssessment,
    seniorQuestion,
    targetCompanyOrProductArea,
    targetRoleOrAssessment,
    testConditions,
  ]);

  const markdownPreview = useMemo(
    () => renderShareReviewMarkdown(currentPacket, locale),
    [currentPacket, locale]
  );

  const handleDetailPresetChange = (nextPreset: ShareDetailPreset) => {
    if (nextPreset === detailPreset) return;
    setDetailPreset(nextPreset);
    setHostedConsent(false);
    setHostedStatus("");
    setHostedIsError(false);
  };

  const handleCreateHostedLink = async () => {
    if (!hostedConsent || hostedLoading) return;
    setHostedLoading(true);
    setHostedStatus("");
    setHostedIsError(false);
    try {
      const response = await fetch("/api/share-packets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packet: currentPacket,
          consentAccepted: true,
          seniorBriefDetailConsent: detailPreset === "senior_brief" ? hostedConsent : false,
          ttlDays,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        shareId?: string;
        deleteToken?: string;
        url?: string;
        expiresAt?: string;
        createdAt?: string;
        detailPreset?: "safe_summary" | "senior_brief";
      };

      if (response.status === 503 && data.code === "storage_unavailable") {
        setHostedStatus(ui.hostedShare.unavailableStatus);
        setHostedIsError(false);
        return;
      }

      if (
        !response.ok ||
        !data.ok ||
        !data.shareId ||
        !data.deleteToken ||
        !data.url ||
        !data.expiresAt ||
        !data.createdAt
      ) {
        setHostedStatus(ui.hostedShare.createErrorStatus);
        setHostedIsError(true);
        return;
      }

      const receipt: HostedShareReceipt = {
        shareId: data.shareId,
        deleteToken: data.deleteToken,
        url: data.url,
        expiresAt: data.expiresAt,
        createdAt: data.createdAt,
        detailPreset: data.detailPreset ?? detailPreset,
      };
      saveHostedShareReceipt(receipt);
      setHostedReceipt(receipt);
      trackTelemetry({
        eventName: "share_link_create",
        surface: "shared_review",
        locale,
        properties: { mode: attempt.mode, detailPreset: receipt.detailPreset },
      });
    } catch {
      setHostedStatus(ui.hostedShare.createErrorStatus);
      setHostedIsError(true);
    } finally {
      setHostedLoading(false);
    }
  };

  const handleCopyHostedLink = async () => {
    if (!hostedReceipt?.url) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(hostedReceipt.url);
      setHostedStatus(ui.hostedShare.copiedLink);
      setHostedIsError(false);
    } catch {
      setHostedStatus(ui.copyFailed);
      setHostedIsError(true);
    }
  };

  const handleRevokeHostedLink = async () => {
    if (!hostedReceipt || hostedRevoking) return;
    setHostedRevoking(true);
    setHostedStatus("");
    setHostedIsError(false);
    try {
      const response = await fetch(
        `/api/share-packets/${encodeURIComponent(hostedReceipt.shareId)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${hostedReceipt.deleteToken}`,
          },
        }
      );
      if (!response.ok) {
        setHostedStatus(ui.hostedShare.revokeErrorStatus);
        setHostedIsError(true);
        return;
      }
      removeHostedShareReceipt(hostedReceipt.shareId);
      setHostedReceipt(null);
      setHostedStatus(ui.hostedShare.revokedStatus);
      setHostedIsError(false);
      trackTelemetry({
        eventName: "share_link_revoke",
        surface: "shared_review",
        locale,
      });
    } catch {
      setHostedStatus(ui.hostedShare.revokeErrorStatus);
      setHostedIsError(true);
    } finally {
      setHostedRevoking(false);
    }
  };

  const handleCopy = async () => {
    if (!markdownPreview) return;

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(markdownPreview);
      setCopyStatus(ui.copiedPacket);
      trackTelemetry({
        eventName: "share_packet_copy",
        surface: "shared_review",
        locale,
        properties: {
          mode: attempt.mode,
          detailPreset,
        },
      });
    } catch {
      previewRef.current?.focus();
      previewRef.current?.select();
      setCopyStatus(ui.copyFailed);
    }
  };

  return (
    <ModalOverlay
      className="share-dialog"
      dialogRef={dialogRef}
      labelledBy="share-dialog-title"
      onClose={onClose}
      onKeyDown={(event) => trapFocusInDialog(event, dialogRef.current)}
    >
      <div className="share-dialog-header">
        <div>
          <h2 id="share-dialog-title">{ui.shareDialogTitle}</h2>
          <p>{ui.shareDialogSub}</p>
        </div>
      </div>

      <div className="share-ready-panel">
        <div className="share-ready-copy">
          <strong>{ui.readyToCopyTitle}</strong>
          <span>{ui.readyToCopySub}</span>
        </div>
        <button
          className="primary-button"
          type="button"
          ref={copyButtonRef}
          onClick={handleCopy}
        >
          {ui.copyPacket}
        </button>
      </div>

      <div className="share-detail-setting">
        <span className="control-label">{ui.detailPresetLabel}</span>
        <div className="segmented-control" aria-label={ui.detailPresetLabel}>
          <button
            type="button"
            className={detailPreset === "safe_summary" ? "active" : ""}
            aria-pressed={detailPreset === "safe_summary"}
            onClick={() => handleDetailPresetChange("safe_summary")}
          >
            {ui.safeSummary}
          </button>
          <button
            type="button"
            className={detailPreset === "senior_brief" ? "active" : ""}
            aria-pressed={detailPreset === "senior_brief"}
            onClick={() => handleDetailPresetChange("senior_brief")}
          >
            {ui.seniorBrief}
          </button>
        </div>
        <p>{ui.detailPresetHelp}</p>
      </div>

      <section className="share-hosted-card" aria-label={ui.hostedShare.sectionTitle}>
        <div className="share-hosted-head">
          <div>
            <strong>{ui.hostedShare.sectionTitle}</strong>
            <p>{ui.hostedShare.sectionSub}</p>
          </div>
          <div className="share-hosted-ttl">
            <label className="control-label" htmlFor={ttlSelectId}>
              {ui.hostedShare.ttlLabel}
            </label>
            <select
              id={ttlSelectId}
              value={ttlDays}
              onChange={(event) => setTtlDays(Number(event.target.value) === 7 ? 7 : 14)}
            >
              <option value={14}>{ui.hostedShare.ttl14}</option>
              <option value={7}>{ui.hostedShare.ttl7}</option>
            </select>
          </div>
        </div>

        <label className="share-consent-row" htmlFor={consentCheckboxId}>
          <input
            id={consentCheckboxId}
            type="checkbox"
            checked={hostedConsent}
            onChange={(event) => setHostedConsent(event.target.checked)}
          />
          <span>
            {detailPreset === "senior_brief"
              ? ui.hostedShare.consentSeniorBrief
              : ui.hostedShare.consentSafe}
          </span>
        </label>

        <div className="share-hosted-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={!hostedConsent || hostedLoading}
            onClick={handleCreateHostedLink}
          >
            {hostedLoading ? ui.hostedShare.creatingButton : ui.hostedShare.createButton}
          </button>
        </div>

        {hostedReceipt && (
          <div className="share-hosted-created">
            <label className="control-label" htmlFor={hostedUrlInputId}>
              {ui.hostedShare.createdUrlLabel}
            </label>
            <div className="share-hosted-link-row">
              <input
                id={hostedUrlInputId}
                type="text"
                readOnly
                value={hostedReceipt.url}
              />
              <button
                type="button"
                className="secondary-button"
                onClick={handleCopyHostedLink}
              >
                {ui.hostedShare.copyLinkButton}
              </button>
              <button
                type="button"
                className="secondary-button"
                disabled={hostedRevoking}
                onClick={handleRevokeHostedLink}
              >
                {hostedRevoking ? ui.hostedShare.revokingButton : ui.hostedShare.revokeButton}
              </button>
            </div>
            <p className="share-hosted-expiry">
              {ui.hostedShare.expiresPrefix}:{" "}
              {formatLocaleDateTime(hostedReceipt.expiresAt, locale)}
            </p>
          </div>
        )}

        {hostedStatus && (
          <p
            className={`share-hosted-status${hostedIsError ? " share-hosted-status--error" : ""}`}
            role="status"
            aria-live="polite"
          >
            {hostedStatus}
          </p>
        )}
      </section>

      <div className="share-context-toggle">
        <div>
          <strong>{ui.seniorContextTitle}</strong>
          <span>{ui.seniorContextSub}</span>
        </div>
        <button
          className="secondary-button compact-button"
          type="button"
          aria-expanded={isContextOpen}
          onClick={() => setIsContextOpen((isOpen) => !isOpen)}
        >
          {isContextOpen ? ui.hideSeniorContext : ui.addSeniorContext}
        </button>
      </div>

      {isContextOpen && (
        <div className="share-optional-context">
          <div className="share-form-grid">
            <label className="control-block">
              <span className="control-label">{ui.targetRoleLabel}</span>
              <input
                value={targetRoleOrAssessment}
                onChange={(event) => setTargetRoleOrAssessment(event.target.value)}
                placeholder={ui.targetRolePlaceholder}
              />
            </label>

            <label className="control-block">
              <span className="control-label">{ui.testConditionsLabel}</span>
              <select
                value={testConditions}
                onChange={(event) =>
                  setTestConditions(event.target.value as ShareCandidateContext["testConditions"])
                }
              >
                {testConditionOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="control-block">
            <span className="control-label">{ui.feedbackRequestLabel}</span>
            <textarea
              value={feedbackRequest}
              onChange={(event) => setFeedbackRequest(event.target.value)}
              placeholder={ui.feedbackRequestPlaceholder}
              rows={3}
            />
          </label>

          <div className="share-form-grid">
            <label className="control-block">
              <span className="control-label">{ui.shareIdentityLabel}</span>
              <select
                aria-label={ui.shareIdentityLabel}
                value={identityMode}
                onChange={(event) =>
                  setIdentityMode(event.target.value as ShareCandidateContext["identityMode"])
                }
              >
                <option value="anonymous">{ui.anonymousCandidate}</option>
                <option value="display_label">{ui.displayLabelOption}</option>
              </select>
            </label>

            {identityMode === "display_label" && (
              <label className="control-block">
                <span className="control-label">{ui.displayLabelTitle}</span>
                <input
                  value={displayLabel}
                  onChange={(event) => setDisplayLabel(event.target.value)}
                  placeholder={ui.displayLabelPlaceholder}
                />
              </label>
            )}
          </div>

          <div className="share-form-grid">
            <label className="control-block">
              <span className="control-label">{ui.deadlineLabel}</span>
              <input
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
                placeholder="2026-06-01"
              />
            </label>
            <label className="control-block">
              <span className="control-label">{ui.companyAreaLabel}</span>
              <input
                value={targetCompanyOrProductArea}
                onChange={(event) => setTargetCompanyOrProductArea(event.target.value)}
                placeholder={ui.companyAreaPlaceholder}
              />
            </label>
          </div>

          <div className="share-form-grid">
            <label className="control-block">
              <span className="control-label">{ui.selfAssessmentLabel}</span>
              <textarea
                value={selfAssessment}
                onChange={(event) => setSelfAssessment(event.target.value)}
                rows={3}
              />
            </label>
            <label className="control-block">
              <span className="control-label">{ui.seniorQuestionLabel}</span>
              <textarea
                value={seniorQuestion}
                onChange={(event) => setSeniorQuestion(event.target.value)}
                rows={3}
              />
            </label>
          </div>
        </div>
      )}

      <label className="control-block">
        <span className="control-label">{ui.markdownPreviewLabel}</span>
        <textarea
          ref={previewRef}
          className="share-preview"
          value={markdownPreview}
          readOnly
          rows={12}
        />
      </label>

      <p className="share-copy-status" role="status" aria-live="polite">
        {copyStatus}
      </p>

      <div className="share-dialog-actions">
        <button className="secondary-button" type="button" onClick={onClose}>
          {ui.cancel}
        </button>
      </div>
    </ModalOverlay>
  );
}

export function SharedReviewView({
  shareId,
  themeToggle,
  onBack,
}: {
  shareId?: string;
  themeToggle: ReactNode;
  onBack: () => void;
}) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const [rawPacket, setRawPacket] = useState("");
  const [packet, setPacket] = useState<ShareReviewPacket | null>(null);
  const [hasParseError, setHasParseError] = useState(false);
  const [hostedState, setHostedState] = useState<"idle" | "loading" | "loaded" | "unavailable">(
    shareId ? "loading" : "idle"
  );
  const [hostedExpiresAt, setHostedExpiresAt] = useState<string>("");
  const [creatorReceipt, setCreatorReceipt] = useState<HostedShareReceipt | null>(null);
  const [revokingHosted, setRevokingHosted] = useState(false);
  const [revokeError, setRevokeError] = useState("");

  useEffect(() => {
    if (!shareId) {
      setHostedState("idle");
      setHostedExpiresAt("");
      setCreatorReceipt(null);
      return;
    }

    const controller = new AbortController();
    setHostedState("loading");
    setRevokeError("");
    setPacket(null);

    void fetch(`/api/share-packets/${encodeURIComponent(shareId)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          ok?: boolean;
          expiresAt?: string;
          packet?: ShareReviewPacket;
        };
        if (controller.signal.aborted) return;
        if (!response.ok || !data.ok || !data.packet) {
          setHostedState("unavailable");
          setPacket(null);
          return;
        }
        setPacket(data.packet);
        setHostedExpiresAt(data.expiresAt ?? "");
        setCreatorReceipt(findHostedShareReceipt(shareId) ?? null);
        setHostedState("loaded");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setHostedState("unavailable");
        setPacket(null);
      });

    return () => controller.abort();
  }, [shareId]);

  const handleRevokeActiveHostedLink = async () => {
    if (!shareId || !creatorReceipt || revokingHosted) return;
    setRevokingHosted(true);
    setRevokeError("");
    try {
      const response = await fetch(`/api/share-packets/${encodeURIComponent(shareId)}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${creatorReceipt.deleteToken}`,
        },
      });
      if (!response.ok) {
        setRevokeError(ui.hostedShare.revokeErrorStatus);
        return;
      }
      removeHostedShareReceipt(shareId);
      setCreatorReceipt(null);
      setPacket(null);
      setHostedState("unavailable");
      trackTelemetry({
        eventName: "share_link_revoke",
        surface: "shared_review",
        locale,
      });
    } catch {
      setRevokeError(ui.hostedShare.revokeErrorStatus);
    } finally {
      setRevokingHosted(false);
    }
  };

  const renderPacket = () => {
    const parsed = parseShareReviewPacketText(rawPacket);
    if (!parsed.ok) {
      setPacket(null);
      setHasParseError(true);
      return;
    }

    setHostedState("idle");
    setPacket(parsed.packet);
    setHasParseError(false);
  };

  return (
    <div className="stack">
      <header className="top-header">
        <div>
          <h1>{ui.sharedReviewTitle}</h1>
          <p>{ui.sharedReviewSub}</p>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button className="secondary-button" type="button" onClick={onBack}>
            {ui.missingResultCta}
          </button>
        </div>
      </header>

      {hostedState === "loading" && (
        <section className="panel hosted-share-banner" role="status" aria-live="polite">
          <p>{ui.hostedShare.loadingBanner}</p>
        </section>
      )}

      {hostedState === "unavailable" && (
        <section className="panel hosted-share-banner" role="status" aria-live="polite">
          <p>{ui.hostedShare.unavailableBanner}</p>
        </section>
      )}

      {hostedState === "loaded" && hostedExpiresAt && (
        <section className="panel hosted-share-banner hosted-share-banner--active">
          <p>{ui.hostedShare.activeBanner(formatLocaleDateTime(hostedExpiresAt, locale))}</p>
          {creatorReceipt && (
            <button
              type="button"
              className="secondary-button compact-button"
              disabled={revokingHosted}
              onClick={handleRevokeActiveHostedLink}
            >
              {revokingHosted ? ui.hostedShare.revokingButton : ui.hostedShare.revokeButton}
            </button>
          )}
          {revokeError && (
            <p className="import-error" role="alert">
              {revokeError}
            </p>
          )}
        </section>
      )}

      <section className="panel shared-review-input">
        <label className="control-block">
          <span className="control-label">{ui.reviewPacketLabel}</span>
          <textarea
            value={rawPacket}
            onChange={(event) => setRawPacket(event.target.value)}
            rows={10}
          />
        </label>
        <div className="result-actions">
          <button className="primary-button" type="button" onClick={renderPacket}>
            {ui.renderReviewButton}
          </button>
        </div>
        {hasParseError && (
          <p className="import-error" role="alert">
            {ui.parsePacketError}
          </p>
        )}
      </section>

      {packet && <ImportedPacketReview packet={packet} />}
    </div>
  );
}

function ImportedPacketReview({ packet }: { packet: ShareReviewPacket }) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const localizedWeakestTopic = packet.score.weakestTopic
    ? getTopicLabel(packet.score.weakestTopic, locale)
    : packet.score.weakestTopicLabel;

  return (
    <div className="stack shared-review-rendered">
      <section className="result-summary">
        <div className="score-card">
          <span>{ui.scoreLabel}</span>
          <strong>
            {packet.score.correctCount}/{packet.score.totalCount}
          </strong>
          <span>{packet.score.percent}%</span>
        </div>
        <div className="score-card">
          <span>{ui.weakestTopicLabel}</span>
          <strong>{localizedWeakestTopic ?? ui.noneText}</strong>
          <span>{ui.confidentWrongText(packet.score.highConfidenceWrongCount)}</span>
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.contextHeading}</h2>
          <span>
            {packet.detailPreset === "senior_brief" ? ui.seniorBrief : ui.safeSummary}
          </span>
        </div>
        <div className="shared-context-grid">
          <div>
            <strong>{ui.candidateLabel}</strong>
            <span>{packet.candidateContext.displayLabel}</span>
          </div>
          <div>
            <strong>{ui.targetLabel}</strong>
            <span>{packet.candidateContext.targetRoleOrAssessment}</span>
          </div>
          <div>
            <strong>{ui.feedbackRequestLabel}</strong>
            <span>{packet.candidateContext.feedbackRequest}</span>
          </div>
          <div>
            <strong>{ui.attemptLabel}</strong>
            <span>
              {getModeLabel(packet.attempt.mode, locale)} ·{" "}
              {getFeedbackModeLabel(packet.attempt.feedbackMode, locale)}
            </span>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.topicBreakdownTitle}</h2>
          <span>{ui.questionsCountText(packet.attempt.totalQuestions)}</span>
        </div>
        <div className="breakdown-table" role="table" aria-label={ui.topicBreakdownAria}>
          <div className="breakdown-row header" role="row">
            <span>{ui.colTopic}</span>
            <span>
              <span className="breakdown-label-full">{ui.colCorrect}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colCorrectShort}
              </span>
            </span>
            <span>
              <span className="breakdown-label-full">{ui.colTotal}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colTotalShort}
              </span>
            </span>
            <span>
              <span className="breakdown-label-full">{ui.colPercent}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colPercentShort}
              </span>
            </span>
          </div>
          {packet.topics.map((topic) => (
            <div className="breakdown-row" key={topic.topic} role="row">
              <span>{getTopicLabel(topic.topic, locale)}</span>
              <span>{topic.correct}</span>
              <span>{topic.total}</span>
              <span>{topic.percent}%</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.confidenceCalibrationHeading}</h2>
          <span>{ui.falseConfidenceSignals(packet.confidence.falseConfidenceCount)}</span>
        </div>
        <div className="breakdown-table" role="table" aria-label={ui.confidenceCalibrationHeading}>
          <div className="breakdown-row header confidence-breakdown-row" role="row">
            <span>{ui.colConfidence}</span>
            <span>
              <span className="breakdown-label-full">{ui.colCorrect}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colCorrectShort}
              </span>
            </span>
            <span>
              <span className="breakdown-label-full">{ui.colWrong}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colWrongShort}
              </span>
            </span>
            <span>
              <span className="breakdown-label-full">{ui.colUnanswered}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colUnansweredShort}
              </span>
            </span>
          </div>
          {packet.confidence.rows.map((row) => (
            <div className="breakdown-row confidence-breakdown-row" key={row.confidence} role="row">
              <span>{getConfidenceName(row.confidence, locale)}</span>
              <span>{row.correct}</span>
              <span>{row.wrong}</span>
              <span>{row.unanswered}</span>
            </div>
          ))}
        </div>
      </section>

      {packet.timing && <TimingSummaryPanel summary={packet.timing} />}

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.priorityMistakesHeading}</h2>
          <span>{ui.reviewItemsCount(packet.priorityMistakes.length)}</span>
        </div>
        {packet.priorityMistakes.length === 0 ? (
          <p className="empty-state">{ui.noPriorityMistakesImported}</p>
        ) : (
          <div className="review-list">
            {packet.priorityMistakes.map((mistake) => {
              const rawQuestion = QUESTION_BY_ID.get(mistake.questionId);
              const localizedQuestion = rawQuestion ? localizeQuestion(rawQuestion, locale) : null;
              const promptText = mistake.prompt
                ? localizedQuestion?.prompt ?? mistake.prompt
                : undefined;
              const explanationText = mistake.explanation
                ? localizedQuestion?.explanation ?? mistake.explanation
                : undefined;

              return (
                <article className="review-card" key={mistake.questionId}>
                  <div className="review-card-header">
                    <span>
                      {locale === "vi" ? "Câu " : "Q"}
                      {mistake.attemptQuestionNumber} · {getTopicLabel(mistake.topic, locale)}
                    </span>
                    <strong>{getPriorityReasonLabel(mistake.priorityReason, locale)}</strong>
                  </div>
                  {promptText && <h3>{promptText}</h3>}
                  <dl>
                    <div>
                      <dt>{ui.tagsLabel}</dt>
                      <dd>{mistake.conceptTags.join(", ") || ui.noneText}</dd>
                    </div>
                    <div>
                      <dt>{ui.timingLabel}</dt>
                      <dd>
                        {mistake.timingSeconds !== undefined
                          ? formatLocaleDuration(mistake.timingSeconds, locale)
                          : ui.notIncluded}
                      </dd>
                    </div>
                  </dl>
                  {explanationText && <p>{explanationText}</p>}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.reviewerPromptsHeading}</h2>
          <span>{ui.useForDebrief}</span>
        </div>
        <div className="reviewer-prompts">
          {packet.reviewerPrompts.map((prompt) => (
            <p key={prompt}>{prompt}</p>
          ))}
        </div>
      </section>
    </div>
  );
}
