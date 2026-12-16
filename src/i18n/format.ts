import type { AttemptPair } from "../cases/math";
import type { Locale } from "./types";

export function intlLocaleTag(locale: Locale): "vi-VN" | "en-US" {
  return locale === "vi" ? "vi-VN" : "en-US";
}

export function formatLocaleInt(value: number, locale: Locale): string {
  return value.toLocaleString(intlLocaleTag(locale));
}

export function formatLocalePair([success, total]: AttemptPair, locale: Locale): string {
  return `${formatLocaleInt(success, locale)} / ${formatLocaleInt(total, locale)}`;
}

export function formatLocalePercent(
  rate: number | null,
  locale: Locale,
  decimals = 0
): string {
  if (rate === null) {
    return locale === "vi" ? "Chưa rõ" : "Unknown";
  }
  const pct = rate * 100;
  const formatted = new Intl.NumberFormat(intlLocaleTag(locale), {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(Number(pct.toFixed(decimals)));
  return `${formatted}%`;
}

export function formatLocalePercentagePoints(
  deltaPp: number | null,
  locale: Locale,
  decimals = 0
): string {
  if (deltaPp === null) {
    return locale === "vi" ? "Chưa rõ" : "Unknown";
  }
  const rounded = Number(deltaPp.toFixed(decimals));
  if (Object.is(rounded, -0) || rounded === 0) {
    return locale === "vi" ? "0 điểm phần trăm" : "0 percentage points";
  }
  const sign = rounded > 0 ? "+" : "-";
  const magnitude = new Intl.NumberFormat(intlLocaleTag(locale), {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(Math.abs(rounded));
  if (locale === "vi") {
    return `${sign}${magnitude} điểm phần trăm`;
  }
  const unit = Math.abs(rounded) === 1 ? "percentage point" : "percentage points";
  return `${sign}${magnitude} ${unit}`;
}

export function formatLocaleDuration(totalSeconds: number, locale: Locale): string {
  const safeSeconds = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  const paddedSeconds = seconds.toString().padStart(2, "0");
  if (locale === "vi") {
    return `${minutes} phút ${paddedSeconds} giây`;
  }
  return `${minutes}m ${paddedSeconds}s`;
}

export function formatLocaleShortDate(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocaleTag(locale), {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(isoDate));
}

export function formatLocaleDateTime(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocaleTag(locale), {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(isoDate));
}
