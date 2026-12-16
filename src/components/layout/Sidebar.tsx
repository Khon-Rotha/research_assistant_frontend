"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Clock,
  FileText,
  FolderOpen,
  Globe,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Settings,
  X,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { useAppDispatch, useAppSelector } from "@/hooks/useAppStore";
import {
  setMobileSidebarOpen,
  toggleSidebarCollapsed,
} from "@/store/slices/uiSlice";
import { useGetCurrentUserQuery, useLogoutMutation } from "@/services/api/authApi";
import { getUserInitials } from "@/lib/authValidation";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    groupKey: "overview",
    items: [{ key: "dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    groupKey: "research",
    items: [
      { key: "newResearch", href: "/research/new", icon: PlusCircle },
      { key: "history", href: "/history", icon: Clock },
      { key: "reports", href: "/reports", icon: FileText },
      { key: "sources", href: "/sources", icon: Globe },
    ],
  },
  {
    groupKey: "knowledge",
    items: [
      { key: "library", href: "/library", icon: FolderOpen },
      { key: "chat", href: "/chat", icon: MessageSquare },
    ],
  },
  {
    groupKey: "workspace",
    items: [{ key: "settings", href: "/settings", icon: Settings }],
  },
] as const;

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/research/new") {
    return pathname === "/research/new" || pathname === "/research";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data: user } = useGetCurrentUserQuery();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();

  const displayName = user?.full_name ?? tCommon("researcherFallback");
  const displayEmail = user?.email ?? "";
  const initials = getUserInitials(displayName);

  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } finally {
      onNavigate?.();
      toast.success(tNav("signedOutToast"));
      router.replace("/login");
    }
  };

  return (
    <div className="flex h-full flex-col bg-bg-surface">
      {/* Brand header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-border-subtle px-4",
          collapsed ? "justify-center" : "justify-between",
        )}
      >
        <Link href="/dashboard" onClick={onNavigate} className="min-w-0">
          <BrandLogo collapsed={collapsed} />
        </Link>

        {!collapsed ? (
          <button
            type="button"
            onClick={() => dispatch(toggleSidebarCollapsed())}
            aria-label={tNav("collapseSidebar")}
            className="hidden h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-secondary transition-colors hover:bg-bg-muted hover:text-fg-primary lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Navigation links grouped by feature area */}
      <nav
        aria-label={tNav("mainNavigation")}
        className="flex-1 space-y-4 overflow-y-auto p-3"
      >
        {NAV_GROUPS.map((group, groupIndex) => (
          <div key={group.groupKey} className="space-y-1">
            {collapsed ? (
              groupIndex > 0 ? (
                <div
                  role="separator"
                  className="mx-2 my-2 border-t border-border-subtle"
                />
              ) : null
            ) : (
              <div className="px-3 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wider text-fg-disabled">
                {tNav(`groups.${group.groupKey}`)}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActivePath(pathname, item.href);
              const label = tNav(item.key);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? label : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    collapsed && "justify-center px-0 py-2.5",
                    active
                      ? "bg-brand-primary text-brand-primary-fg shadow-[var(--shadow-xs)]"
                      : "text-fg-secondary hover:bg-bg-muted hover:text-fg-primary",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-[18px] w-[18px] shrink-0",
                      active
                        ? "text-brand-primary-fg"
                        : "text-fg-secondary group-hover:text-fg-primary",
                    )}
                  />
                  {!collapsed ? <span className="truncate">{label}</span> : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Expand toggle when collapsed */}
      {collapsed ? (
        <div className="hidden justify-center border-t border-border-subtle p-2 lg:flex">
          <button
            type="button"
            onClick={() => dispatch(toggleSidebarCollapsed())}
            aria-label={tNav("expandSidebar")}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-fg-secondary transition-colors hover:bg-bg-muted hover:text-fg-primary"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* User profile & logout section */}
      <div className="shrink-0 space-y-1.5 border-t border-border-subtle p-3">
        <Link
          href="/settings/profile"
          onClick={onNavigate}
          title={collapsed ? `${displayName} (${displayEmail})` : undefined}
          className={cn(
            "flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-bg-muted",
            collapsed && "justify-center p-1.5",
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-primary-light text-xs font-semibold text-brand-primary">
            {initials}
          </div>
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-fg-primary">
                {displayName}
              </div>
              <div className="truncate text-xs text-fg-secondary">
                {displayEmail}
              </div>
            </div>
          ) : null}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          title={collapsed ? tNav("signOut") : undefined}
          className={cn(
            "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-fg-secondary transition-colors hover:bg-semantic-error/10 hover:text-semantic-error disabled:opacity-50",
            collapsed && "justify-center px-0",
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed ? (
            <span>{isLoggingOut ? tNav("signingOut") : tNav("signOut")}</span>
          ) : null}
        </button>
      </div>
    </div>
  );
}

export function Sidebar() {
  const tNav = useTranslations("nav");
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  const mobileOpen = useAppSelector((s) => s.ui.mobileSidebarOpen);

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          "no-print hidden shrink-0 border-r border-border-subtle transition-[width] duration-200 lg:block",
          collapsed ? "w-[72px]" : "w-64",
        )}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent collapsed={collapsed} />
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => dispatch(setMobileSidebarOpen(false))}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border-subtle bg-bg-surface shadow-[var(--shadow-md)]">
            <button
              type="button"
              onClick={() => dispatch(setMobileSidebarOpen(false))}
              aria-label={tNav("closeMenu")}
              className="absolute right-3 top-4 z-20 rounded-md p-1.5 text-fg-secondary hover:bg-bg-muted hover:text-fg-primary"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent
              collapsed={false}
              onNavigate={() => dispatch(setMobileSidebarOpen(false))}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
