import { defineRouting } from "next-intl/routing";

export const SUPPORTED_LOCALES = ["en", "km"] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = "en";
export const LOCALE_COOKIE_NAME = "NEXT_LOCALE";

export const routing = defineRouting({
  locales: SUPPORTED_LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "always",
  // First-time visitors default to English unless an explicit cookie/URL preference exists
  localeDetection: false,
});

export function isSupportedLocale(value: string | null | undefined): value is AppLocale {
  return value === "en" || value === "km";
}

export function extractLocaleFromPathname(pathname: string): AppLocale | null {
  const seg = pathname.split("/").filter(Boolean)[0];
  return isSupportedLocale(seg) ? seg : null;
}

export function stripLocalePrefix(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && isSupportedLocale(segments[0])) {
    const rest = segments.slice(1).join("/");
    return rest ? `/${rest}` : "/";
  }
  return pathname || "/";
}

export function persistLocaleCookie(locale: AppLocale): void {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 24 * 365; // 1 year
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function applyDocumentLocale(locale: AppLocale): void {
  if (typeof document === "undefined") return;
  const fontClass = locale === "km" ? "font-km" : "font-en";
  document.documentElement.lang = locale;
  document.documentElement.classList.remove("font-en", "font-km");
  document.documentElement.classList.add(fontClass);
  if (document.body) {
    document.body.classList.remove("font-en", "font-km");
    document.body.classList.add(fontClass);
  }
}
