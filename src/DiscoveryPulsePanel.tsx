import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { useLocale } from "./i18n/LocaleContext";
import { UI_COPY } from "./i18n/ui";
import {
  clearSavedSprintPassCode,
  loadSavedSprintPassCode,
  resolveCheckoutUrl,
  saveSprintPassCode,
  type WtpPriceAnchor,
} from "./sprintPassClient";
import { submitTelemetrySignal } from "./telemetry";

type DiscoveryPulsePanelProps = {
  surface: "results" | "case";
  contextId: string;
  modeOrCaseId: string;
};

type PersistedPulseRecord = {
  discoverySubmitted?: boolean;
  sprintPassClicked?: boolean;
  wtpAnchor?: WtpPriceAnchor;
};

const PULSE_STORAGE_KEY = "pm-bench:discovery-pulse:v1";

function loadPulseRecord(contextId: string): PersistedPulseRecord {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(PULSE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, PersistedPulseRecord>;
    return parsed?.[contextId] ?? {};
  } catch {
    return {};
  }
}

function savePulseRecord(contextId: string, patch: PersistedPulseRecord) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.sessionStorage.getItem(PULSE_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, PersistedPulseRecord>) : {};
    parsed[contextId] = { ...(parsed[contextId] ?? {}), ...patch };
    window.sessionStorage.setItem(PULSE_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage restrictions
  }
}

export function DiscoveryPulsePanel({
  surface,
  contextId,
  modeOrCaseId,
}: DiscoveryPulsePanelProps) {
  const { locale } = useLocale();
  const copy = UI_COPY[locale].discoveryPulse;

  const headingId = useId();
  const roleId = useId();
  const gapId = useId();
  const noteId = useId();
  const sprintCodeId = useId();
  const checkoutUrl = resolveCheckoutUrl(
    (import.meta as { env?: Record<string, unknown> }).env?.VITE_SPRINT_PASS_CHECKOUT_URL
  );

  const [targetRole, setTargetRole] = useState<string>(copy.roleOptions[0].value);
  const [painPoint, setPainPoint] = useState<string>(copy.gapOptions[0].value);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [discoveryState, setDiscoveryState] = useState<"idle" | "saved" | "error">(() =>
    loadPulseRecord(contextId).discoverySubmitted ? "saved" : "idle"
  );
  const [sprintClicked, setSprintClicked] = useState<boolean>(() =>
    Boolean(loadPulseRecord(contextId).sprintPassClicked)
  );
  const [selectedWtp, setSelectedWtp] = useState<WtpPriceAnchor | undefined>(
    () => loadPulseRecord(contextId).wtpAnchor
  );
  const [passCodeInput, setPassCodeInput] = useState<string>(() => loadSavedSprintPassCode());
  const [passCodeSaved, setPassCodeSaved] = useState(false);

  useEffect(() => {
    const stored = loadPulseRecord(contextId);
    setDiscoveryState(stored.discoverySubmitted ? "saved" : "idle");
    setSprintClicked(Boolean(stored.sprintPassClicked));
    setSelectedWtp(stored.wtpAnchor);
    setPassCodeInput(loadSavedSprintPassCode());
    setPassCodeSaved(false);
  }, [contextId]);

  const handleNoteKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && event.nativeEvent.isComposing) {
      event.preventDefault();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const trimmedNote = note.trim();
    const res = await submitTelemetrySignal({
      eventName: "discovery_response",
      surface,
      locale,
      properties: {
        mode: modeOrCaseId,
        targetRole,
        painPoint,
        note: trimmedNote || undefined,
      },
    });
    setSubmitting(false);
    if (res.ok) {
      savePulseRecord(contextId, { discoverySubmitted: true });
      setDiscoveryState("saved");
    } else {
      setDiscoveryState("error");
    }
  };

  const handleSprintPreview = async () => {
    if (!sprintClicked) {
      setSprintClicked(true);
      savePulseRecord(contextId, { sprintPassClicked: true });
    }
    await submitTelemetrySignal({
      eventName: "sprint_pass_interest",
      surface,
      locale,
      properties: {
        mode: modeOrCaseId,
        targetRole,
        painPoint,
      },
    });
  };

  const handleSelectWtp = async (anchor: WtpPriceAnchor) => {
    setSelectedWtp(anchor);
    savePulseRecord(contextId, { wtpAnchor: anchor });
    await submitTelemetrySignal({
      eventName: "sprint_pass_wtp",
      surface,
      locale,
      properties: {
        mode: modeOrCaseId,
        targetRole,
        painPoint,
        priceAnchor: anchor,
      },
    });
  };

  const handleSavePassCode = () => {
    const trimmed = passCodeInput.trim();
    if (!trimmed) {
      clearSavedSprintPassCode();
      setPassCodeSaved(false);
      return;
    }
    saveSprintPassCode(trimmed);
    setPassCodeInput(trimmed);
    setPassCodeSaved(true);
  };

  return (
    <section className="panel discovery-pulse-panel" aria-labelledby={headingId}>
      <div className="section-heading">
        <h2 id={headingId}>{copy.heading}</h2>
      </div>
      <p className="discovery-pulse-sub">{copy.subcopy}</p>

      <form className="discovery-pulse-form" onSubmit={handleSubmit}>
        <div className="discovery-pulse-grid">
          <div className="discovery-pulse-field">
            <label htmlFor={roleId}>{copy.roleLabel}</label>
            <select
              id={roleId}
              value={targetRole}
              onChange={(event) => setTargetRole(event.target.value)}
            >
              {copy.roleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="discovery-pulse-field">
            <label htmlFor={gapId}>{copy.gapLabel}</label>
            <select
              id={gapId}
              value={painPoint}
              onChange={(event) => setPainPoint(event.target.value)}
            >
              {copy.gapOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="discovery-pulse-field">
          <label htmlFor={noteId}>{copy.noteLabel}</label>
          <input
            id={noteId}
            type="text"
            maxLength={200}
            value={note}
            placeholder={copy.notePlaceholder}
            onKeyDown={handleNoteKeyDown}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>

        <div className="discovery-pulse-actions">
          <button
            className="secondary-button"
            type="submit"
            disabled={submitting || discoveryState === "saved"}
          >
            {submitting ? copy.submittingButton : copy.submitButton}
          </button>
          {discoveryState === "saved" && (
            <p className="discovery-pulse-status" role="status" aria-live="polite">
              {copy.savedStatus}
            </p>
          )}
          {discoveryState === "error" && (
            <p className="discovery-pulse-status discovery-pulse-status--error" role="status" aria-live="polite">
              {copy.errorStatus}
            </p>
          )}
        </div>
      </form>

      <div className="discovery-sprint-box">
        <div className="discovery-sprint-copy">
          <h3>{copy.sprintHeading}</h3>
          <p>{copy.sprintDesc}</p>
        </div>
        <button
          className="secondary-button discovery-sprint-btn"
          type="button"
          onClick={handleSprintPreview}
        >
          {copy.sprintButton}
        </button>
        {sprintClicked && (
          <div className="discovery-sprint-drawer">
            <p
              className="discovery-pulse-status discovery-sprint-status"
              role="status"
              aria-live="polite"
            >
              {copy.sprintRecordedStatus}
            </p>
            <ul className="discovery-sprint-bullets">
              {copy.sprintIncludes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="discovery-wtp-section">
              <span className="discovery-wtp-label">{copy.wtpPrompt}</span>
              <div className="discovery-wtp-group" role="group" aria-label={copy.wtpPrompt}>
                {copy.wtpOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`secondary-button discovery-wtp-btn${
                      selectedWtp === option.value ? " active" : ""
                    }`}
                    aria-pressed={selectedWtp === option.value}
                    onClick={() => handleSelectWtp(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {selectedWtp && (
                <p className="discovery-pulse-status" role="status" aria-live="polite">
                  {copy.wtpSavedStatus}
                </p>
              )}
            </div>
            <div className="discovery-pass-field">
              <label htmlFor={sprintCodeId}>{copy.passCodeLabel}</label>
              <div className="discovery-pass-row">
                <input
                  id={sprintCodeId}
                  type="text"
                  value={passCodeInput}
                  placeholder={copy.passCodePlaceholder}
                  onKeyDown={handleNoteKeyDown}
                  onChange={(event) => {
                    setPassCodeInput(event.target.value);
                    setPassCodeSaved(false);
                  }}
                />
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleSavePassCode}
                >
                  {copy.passCodeSaveButton}
                </button>
                {checkoutUrl && (
                  <a
                    className="primary-button discovery-checkout-link"
                    href={checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {copy.checkoutCta}
                  </a>
                )}
              </div>
              {passCodeSaved && (
                <p className="discovery-pulse-status" role="status" aria-live="polite">
                  {copy.passCodeSavedStatus}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
