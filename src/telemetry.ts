import type { Locale } from "./i18n/types";

export type TelemetryEventName =
  | "session_start"
  | "session_complete"
  | "weakest_drill_click"
  | "share_packet_copy"
  | "case_start"
  | "case_stage_submit"
  | "case_complete"
  | "discovery_response"
  | "sprint_pass_interest"
  | "sprint_pass_wtp"
  | "share_link_create"
  | "share_link_revoke";

export type TelemetrySurface =
  | "home"
  | "mcq"
  | "results"
  | "case"
  | "shared_review"
  | "frameworks";

export type TelemetryProperties = {
  mode?: string;
  feedbackMode?: string;
  topic?: string;
  caseId?: string;
  stage?: string;
  questionCount?: number;
  answeredCount?: number;
  correctPercent?: number;
  confidentWrongCount?: number;
  durationSeconds?: number;
  detailPreset?: string;
  targetRole?: string;
  painPoint?: string;
  priceAnchor?: string;
  note?: string;
};

export type TelemetryEventInput = {
  eventName: TelemetryEventName;
  surface: TelemetrySurface;
  locale: Locale;
  properties?: TelemetryProperties;
};

const ANON_SESSION_STORAGE_KEY = "pm-bench:anon-session:v1";
let memorySessionId: string | null = null;

function generateAnonSessionId(): string {
  const timePart = Date.now().toString(36);
  const randPart = Math.random().toString(36).slice(2, 10);
  return `pmb-${timePart}-${randPart}`;
}

export function getOrCreateAnonSessionId(): string {
  if (typeof window !== "undefined") {
    try {
      const existing = window.sessionStorage.getItem(ANON_SESSION_STORAGE_KEY);
      if (existing && /^[a-zA-Z0-9_-]{8,48}$/.test(existing)) {
        return existing;
      }
      const next = generateAnonSessionId();
      window.sessionStorage.setItem(ANON_SESSION_STORAGE_KEY, next);
      return next;
    } catch {
      // Fallback to tab-memory ID when sessionStorage is blocked
    }
  }
  if (!memorySessionId) {
    memorySessionId = generateAnonSessionId();
  }
  return memorySessionId;
}

function isTestEnvironment(): boolean {
  const maybeProcess = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process;
  return Boolean(maybeProcess?.env?.VITEST);
}

function hasMockedFetch(): boolean {
  return typeof globalThis.fetch === "function" && "mock" in globalThis.fetch;
}

function buildPayload(input: TelemetryEventInput) {
  return {
    eventName: input.eventName,
    surface: input.surface,
    locale: input.locale,
    anonSessionId: getOrCreateAnonSessionId(),
    properties: input.properties ?? {},
  };
}

export function trackTelemetry(
  input: TelemetryEventInput,
  options?: { forceInTest?: boolean }
): void {
  if (isTestEnvironment() && !options?.forceInTest && !hasMockedFetch()) {
    return;
  }
  if (typeof globalThis.fetch !== "function") return;

  void globalThis
    .fetch("/api/telemetry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload(input)),
      keepalive: true,
    })
    .catch(() => {});
}

export async function submitTelemetrySignal(
  input: TelemetryEventInput,
  options?: { forceInTest?: boolean }
): Promise<{ ok: boolean }> {
  if (isTestEnvironment() && !options?.forceInTest && !hasMockedFetch()) {
    return { ok: true };
  }
  if (typeof globalThis.fetch !== "function") {
    return { ok: false };
  }

  try {
    const response = await globalThis.fetch("/api/telemetry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload(input)),
    });
    return { ok: response.ok };
  } catch {
    return { ok: false };
  }
}
