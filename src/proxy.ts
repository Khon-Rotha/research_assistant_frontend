import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  extractLocaleFromPathname,
  isSupportedLocale,
  routing,
  stripLocalePrefix,
  type AppLocale,
} from "@/i18n/routing";

const ACCESS_COOKIE_NAME = "ra_access_token";
const REFRESH_COOKIE_NAME = "ra_refresh_token";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/research",
  "/history",
  "/reports",
  "/sources",
  "/settings",
];

const GUEST_ONLY_PATHS = new Set(["/login", "/register"]);

const intlMiddleware = createMiddleware(routing);

function isProtectedPath(logicalPathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) =>
      logicalPathname === prefix || logicalPathname.startsWith(`${prefix}/`),
  );
}

function resolvePreferredLocale(request: NextRequest): AppLocale {
  const cookieLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
  if (isSupportedLocale(cookieLocale)) {
    return cookieLocale;
  }
  return DEFAULT_LOCALE;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const urlLocale = extractLocaleFromPathname(pathname);
  const activeLocale: AppLocale = urlLocale ?? resolvePreferredLocale(request);
  const logicalPath = stripLocalePrefix(pathname);

  const hasAccessCookie = Boolean(request.cookies.get(ACCESS_COOKIE_NAME)?.value);
  const hasRefreshCookie = Boolean(request.cookies.get(REFRESH_COOKIE_NAME)?.value);
  const hasAnySessionCookie = hasAccessCookie || hasRefreshCookie;

  // 1. Protect authenticated routes in both locales (and unprefixed direct hits)
  if (isProtectedPath(logicalPath) && !hasAnySessionCookie) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = `/${activeLocale}/login`;
    loginUrl.search = "";
    const targetPath = urlLocale
      ? `${pathname}${search}`
      : `/${activeLocale}${logicalPath}${search}`;
    loginUrl.searchParams.set("next", targetPath);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Redirect already-authenticated users away from guest-only auth pages
  if (GUEST_ONLY_PATHS.has(logicalPath) && hasAccessCookie) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = `/${activeLocale}/dashboard`;
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  // 3. Redirect unprefixed paths (e.g. "/", "/login", "/dashboard") to the resolved locale
  if (!urlLocale) {
    const localizedUrl = request.nextUrl.clone();
    localizedUrl.pathname =
      logicalPath === "/" ? `/${activeLocale}` : `/${activeLocale}${logicalPath}`;
    return NextResponse.redirect(localizedUrl);
  }

  // 4. Delegate localized requests to next-intl middleware
  return intlMiddleware(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
