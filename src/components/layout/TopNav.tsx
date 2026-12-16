"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useLocale, useTranslations } from "next-intl";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Bell,
  ChevronRight,
  Home,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useAppDispatch } from "@/hooks/useAppStore";
import { setMobileSidebarOpen, setQuickSearch } from "@/store/slices/uiSlice";
import { useGetCurrentUserQuery, useLogoutMutation } from "@/services/api/authApi";
import { useListResearchSessionsQuery } from "@/services/api/researchApi";
import { getUserInitials } from "@/lib/authValidation";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatRelativeTime } from "@/lib/utils";

export function TopNav() {
  const locale = useLocale();
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { resolvedTheme, setTheme } = useTheme();
  const [searchValue, setSearchValue] = useState("");

  const { data: user } = useGetCurrentUserQuery();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const { data: recentData } = useListResearchSessionsQuery({ limit: 5 });
  const recentSessions = recentData?.sessions ?? [];
  const activeCount = recentSessions.filter(
    (s) => s.status === "running" || s.status === "pending",
  ).length;

  const routeLabels: Record<string, string> = {
    dashboard: tNav("dashboard"),
    research: tNav("research"),
    new: tNav("newResearch"),
    report: tNav("report"),
    history: tNav("history"),
    reports: tNav("reports"),
    library: tNav("library"),
    chat: tNav("chat"),
    sources: tNav("sources"),
    settings: tNav("settings"),
    profile: tNav("profile"),
  };

  const segments = pathname.split("/").filter(Boolean);
  const crumbs: Array<{ label: string; href: string }> = [];
  let acc = "";
  for (const seg of segments) {
    acc += `/${seg}`;
    const label =
      routeLabels[seg] ?? (seg.length > 14 ? `${seg.slice(0, 8)}...` : seg);
    crumbs.push({ label, href: acc });
  }

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    dispatch(setQuickSearch(trimmed));
    router.push(trimmed ? `/history?q=${encodeURIComponent(trimmed)}` : "/history");
  };

  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } finally {
      toast.success(tNav("signedOutToast"));
      router.replace("/login");
    }
  };

  const displayName = user?.full_name ?? tCommon("researcherFallback");
  const displayEmail = user?.email ?? "";
  const initials = getUserInitials(displayName);

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-bg-surface/95 px-4 backdrop-blur-sm sm:px-6">
      {/* Left: Mobile drawer button + breadcrumbs */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => dispatch(setMobileSidebarOpen(true))}
          aria-label={tNav("openMenu")}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle text-fg-secondary hover:bg-bg-muted hover:text-fg-primary lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav
          aria-label={tNav("breadcrumb")}
          className="flex min-w-0 items-center gap-1.5 text-sm"
        >
          {crumbs.map((crumb, idx) => {
            const isLast = idx === crumbs.length - 1;
            return (
              <div key={crumb.href} className="flex min-w-0 items-center gap-1.5">
                {idx > 0 ? (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-fg-disabled" />
                ) : null}
                {isLast ? (
                  <span className="truncate font-semibold text-fg-primary">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="truncate text-fg-secondary transition-colors hover:text-fg-primary"
                  >
                    {crumb.label}
                  </Link>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Right: Quick search, language switcher, notifications, theme toggle, profile */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder={tNav("quickSearchPlaceholder")}
            aria-label={tNav("quickSearchAria")}
            className="h-9 w-48 rounded-lg border border-border-subtle bg-bg-app pl-9 pr-3 text-sm text-fg-primary placeholder:text-fg-disabled transition-all focus:w-60 focus:border-brand-primary focus:bg-bg-surface focus:outline-none focus:ring-2 focus:ring-brand-primary/30 xl:w-56"
          />
        </form>

        {/* Language Switcher */}
        <Suspense fallback={<div className="h-9 w-16 rounded-lg border border-border-subtle" />}>
          <LanguageSwitcher compact />
        </Suspense>

        {/* Notifications dropdown */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label={tNav("notificationsAria")}
              className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-fg-secondary transition-colors hover:bg-bg-muted hover:text-fg-primary"
            >
              <Bell className="h-[18px] w-[18px]" />
              {activeCount > 0 ? (
                <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-brand-accent" />
              ) : null}
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="z-50 w-80 rounded-xl border border-border-subtle bg-bg-surface p-2.5 shadow-[var(--shadow-md)]"
            >
              <div className="flex items-center justify-between px-2.5 py-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-fg-secondary">
                  {tNav("recentActivity")}
                </span>
                <Link
                  href="/history"
                  className="text-xs font-medium text-brand-primary hover:underline"
                >
                  {tCommon("viewAll")}
                </Link>
              </div>
              {recentSessions.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs leading-relaxed text-fg-secondary">
                  {tNav("noRecentActivity")}
                </div>
              ) : (
                <div className="space-y-1.5 pt-1">
                  {recentSessions.map((session) => (
                    <DropdownMenu.Item key={session.id} asChild>
                      <Link
                        href={
                          session.status === "completed" && session.has_report
                            ? `/research/${session.id}/report`
                            : `/research/${session.id}`
                        }
                        className="flex flex-col gap-1.5 rounded-lg px-3 py-2.5 text-left outline-none transition-colors hover:bg-bg-muted focus:bg-bg-muted"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-fg-primary">
                            {session.topic}
                          </span>
                          <StatusBadge status={session.status} />
                        </div>
                        <span className="text-xs text-fg-secondary">
                          {tNav("updatedRelative", {
                            time: formatRelativeTime(session.updated_at, locale),
                          })}
                        </span>
                      </Link>
                    </DropdownMenu.Item>
                  ))}
                </div>
              )}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          aria-label={tCommon("toggleTheme")}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-fg-secondary transition-colors hover:bg-bg-muted hover:text-fg-primary"
        >
          <Sun className="hidden h-[18px] w-[18px] dark:block" />
          <Moon className="block h-[18px] w-[18px] dark:hidden" />
        </button>

        {/* User profile dropdown */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label={tNav("userProfileMenuAria")}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-bg-surface px-2.5 text-sm font-medium text-fg-primary transition-colors hover:bg-bg-muted"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-primary-light text-[11px] font-semibold text-brand-primary">
                {initials}
              </span>
              <span className="hidden max-w-[110px] truncate sm:inline">
                {displayName}
              </span>
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="z-50 w-60 rounded-xl border border-border-subtle bg-bg-surface p-1.5 shadow-[var(--shadow-md)]"
            >
              <div className="border-b border-border-subtle px-2.5 py-2">
                <div className="truncate text-sm font-semibold text-fg-primary">
                  {displayName}
                </div>
                <div className="truncate text-xs text-fg-secondary">
                  {displayEmail}
                </div>
              </div>
              <div className="pt-1">
                <DropdownMenu.Item asChild>
                  <Link
                    href="/settings/profile"
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-fg-primary outline-none hover:bg-bg-muted"
                  >
                    <User className="h-4 w-4 text-fg-secondary" />
                    {tNav("accountProfile")}
                  </Link>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild>
                  <Link
                    href="/settings"
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-fg-primary outline-none hover:bg-bg-muted"
                  >
                    <Settings className="h-4 w-4 text-fg-secondary" />
                    {tNav("workspaceSettings")}
                  </Link>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild>
                  <Link
                    href="/"
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-fg-primary outline-none hover:bg-bg-muted"
                  >
                    <Home className="h-4 w-4 text-fg-secondary" />
                    {tNav("productLandingPage")}
                  </Link>
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-border-subtle" />
                <DropdownMenu.Item
                  onSelect={(e) => {
                    e.preventDefault();
                    void handleLogout();
                  }}
                  disabled={isLoggingOut}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-semantic-error outline-none hover:bg-semantic-error/10 focus:bg-semantic-error/10"
                >
                  <LogOut className="h-4 w-4" />
                  {isLoggingOut ? tNav("signingOut") : tNav("signOut")}
                </DropdownMenu.Item>
              </div>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
