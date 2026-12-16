import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";

const SUPPORTED_LOCALES = new Set(["en", "km"]);
const DEFAULT_LOCALE = "en";

function extractLocaleFromPathname(pathname: string): string | null {
  const seg = pathname.split("/").filter(Boolean)[0];
  return seg && SUPPORTED_LOCALES.has(seg) ? seg : null;
}

function stripLocalePrefix(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && SUPPORTED_LOCALES.has(segments[0])) {
    const rest = segments.slice(1).join("/");
    return rest ? `/${rest}` : "/";
  }
  return pathname || "/";
}

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

export const CSRF_COOKIE_NAME = "ra_csrf_token";
const CSRF_STORAGE_KEY = `ra_csrf_token:${API_BASE_URL}`;
const LEGACY_CSRF_STORAGE_KEY = "ra_csrf_token";
let cachedCsrfToken: string | null = null;

function isSameHostApi(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const apiUrl = new URL(API_BASE_URL, window.location.origin);
    return apiUrl.hostname === window.location.hostname;
  } catch {
    return true;
  }
}

export function setCsrfToken(token: string | null | undefined): void {
  const cleaned = token?.trim() || null;
  cachedCsrfToken = cleaned;
  if (typeof window === "undefined") return;
  try {
    if (cleaned) {
      window.localStorage.setItem(CSRF_STORAGE_KEY, cleaned);
      window.sessionStorage.setItem(LEGACY_CSRF_STORAGE_KEY, cleaned);
    } else {
      window.localStorage.removeItem(CSRF_STORAGE_KEY);
      window.sessionStorage.removeItem(LEGACY_CSRF_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access restrictions (e.g. private mode)
  }
}

export function clearCsrfToken(): void {
  setCsrfToken(null);
}

export function getCsrfToken(): string | null {
  // Only read document.cookie when the API shares the same hostname.
  // For cross-origin APIs (e.g. localhost:3000 -> *.onrender.com), document.cookie
  // cannot read the API's cookies and may contain a stale token from localhost:8000.
  if (isSameHostApi()) {
    const cookieToken = readBrowserCookie(CSRF_COOKIE_NAME);
    if (cookieToken) {
      cachedCsrfToken = cookieToken;
      return cookieToken;
    }
  }
  if (cachedCsrfToken) return cachedCsrfToken;
  if (typeof window === "undefined") return null;
  try {
    const stored =
      window.localStorage.getItem(CSRF_STORAGE_KEY) ||
      window.sessionStorage.getItem(LEGACY_CSRF_STORAGE_KEY);
    if (stored) {
      cachedCsrfToken = stored;
      return stored;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return null;
}

const PUBLIC_PATHS = new Set([
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
]);

const SKIP_REAUTH_ENDPOINTS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
];

export function readBrowserCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

export function getReportDownloadUrl(reportId: string): string {
  return `${API_BASE_URL}/reports/${encodeURIComponent(reportId)}/download`;
}

export function getReportDocxDownloadUrl(reportId: string): string {
  return `${API_BASE_URL}/reports/${encodeURIComponent(reportId)}/download/docx`;
}

export function getSessionReportDownloadUrl(sessionId: string): string {
  return `${API_BASE_URL}/research/${encodeURIComponent(sessionId)}/report/download`;
}

export function getSessionReportDocxDownloadUrl(sessionId: string): string {
  return `${API_BASE_URL}/research/${encodeURIComponent(sessionId)}/report/download/docx`;
}

export function getDocumentDownloadUrl(documentId: string): string {
  return `${API_BASE_URL}/documents/${encodeURIComponent(documentId)}/download`;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: "include",
  prepareHeaders: (headers) => {
    headers.set("Accept", "application/json");
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers.set("X-CSRF-Token", csrfToken);
    }
    return headers;
  },
});

let refreshPromise: Promise<boolean> | null = null;

function extractRequestUrl(args: string | FetchArgs): string {
  return typeof args === "string" ? args : args.url;
}

function shouldSkipReauth(url: string): boolean {
  return SKIP_REAUTH_ENDPOINTS.some((endpoint) => url.startsWith(endpoint));
}

function redirectToLoginIfProtected(): void {
  if (typeof window === "undefined") return;
  const { pathname, search } = window.location;
  const logicalPath = stripLocalePrefix(pathname);
  if (PUBLIC_PATHS.has(logicalPath)) return;
  const activeLocale = extractLocaleFromPathname(pathname) ?? DEFAULT_LOCALE;
  const next = `${pathname}${search}`;
  window.location.replace(`/${activeLocale}/login?next=${encodeURIComponent(next)}`);
}

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);
  const url = extractRequestUrl(args);

  if (result.error?.status === 401 && !shouldSkipReauth(url)) {
    if (!refreshPromise) {
      refreshPromise = (async () => {
        const refreshResult = await rawBaseQuery(
          { url: "/auth/refresh", method: "POST" },
          api,
          extraOptions,
        );
        if (!refreshResult.error && refreshResult.data && typeof refreshResult.data === "object") {
          const data = refreshResult.data as { csrf_token?: string };
          if (data.csrf_token) {
            setCsrfToken(data.csrf_token);
          }
        }
        return !refreshResult.error;
      })().finally(() => {
        refreshPromise = null;
      });
    }

    const refreshed = await refreshPromise;
    if (refreshed) {
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      clearCsrfToken();
      api.dispatch(baseApi.util.resetApiState());
      redirectToLoginIfProtected();
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "researchApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Auth", "Health", "Research", "Report", "Source", "Document", "RagSession"],
  endpoints: () => ({}),
});
