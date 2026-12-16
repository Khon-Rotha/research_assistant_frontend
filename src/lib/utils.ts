import { type ClassValue, clsx } from "clsx";
import { format, formatDistanceToNow } from "date-fns";
import { enUS, km } from "date-fns/locale";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function extractDomain(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return rawUrl;
  }
}

export function getSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getDateFnsLocale(locale?: string) {
  return locale === "km" ? km : enUS;
}

export function formatDateTime(
  iso: string | null | undefined,
  locale: string = "en",
): string {
  if (!iso) return "—";
  try {
    return format(
      new Date(iso),
      locale === "km" ? "d MMM yyyy · HH:mm" : "MMM d, yyyy · HH:mm",
      { locale: getDateFnsLocale(locale) },
    );
  } catch {
    return iso;
  }
}

export function formatShortDate(
  iso: string | null | undefined,
  locale: string = "en",
): string {
  if (!iso) return "—";
  try {
    return format(
      new Date(iso),
      locale === "km" ? "d MMM yyyy" : "MMM d, yyyy",
      { locale: getDateFnsLocale(locale) },
    );
  } catch {
    return iso;
  }
}

export function formatRelativeTime(
  iso: string | null | undefined,
  locale: string = "en",
): string {
  if (!iso) return "—";
  try {
    return formatDistanceToNow(new Date(iso), {
      addSuffix: true,
      locale: getDateFnsLocale(locale),
    });
  } catch {
    return iso;
  }
}

export function detectTextLanguageClient(text: string): "en" | "km" {
  if (!text || !text.trim()) return "en";
  const khmerMatches = text.match(/[\u1780-\u17FF\u19E0-\u19FF]/g);
  if (!khmerMatches || khmerMatches.length === 0) return "en";
  if (khmerMatches.length >= 3) return "km";
  const latinMatches = text.match(/[A-Za-z]/g);
  const total = khmerMatches.length + (latinMatches?.length ?? 0);
  return total > 0 && khmerMatches.length / total >= 0.15 ? "km" : "en";
}

export function extractApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
  networkFallback?: string,
): string {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  if (typeof error === "object") {
    const record = error as Record<string, unknown>;
    if (record.data && typeof record.data === "object") {
      const data = record.data as Record<string, unknown>;
      if (typeof data.message === "string" && data.message.trim()) {
        return data.message;
      }
      if (typeof data.detail === "string" && data.detail.trim()) {
        return data.detail;
      }
    }
    if (record.status === "FETCH_ERROR") {
      return (
        networkFallback ||
        "Unable to reach the backend API. Check your network connection and backend server status."
      );
    }
    if (typeof record.error === "string" && record.error.trim()) {
      return record.error;
    }
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }
  }
  return fallback;
}
