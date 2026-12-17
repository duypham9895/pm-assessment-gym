export const SPRINT_PASS_STORAGE_KEY = "pm-bench:sprint-pass-code:v1";

export type WtpPriceAnchor = "usd_9" | "usd_19" | "usd_29" | "free_only";

export function loadSavedSprintPassCode(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(SPRINT_PASS_STORAGE_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

export function saveSprintPassCode(code: string): void {
  if (typeof window === "undefined") return;
  const trimmed = code.trim();
  try {
    if (!trimmed) {
      window.sessionStorage.removeItem(SPRINT_PASS_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(SPRINT_PASS_STORAGE_KEY, trimmed);
  } catch {
    // Ignore storage restrictions
  }
}

export function clearSavedSprintPassCode(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SPRINT_PASS_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export function resolveCheckoutUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" || !parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
