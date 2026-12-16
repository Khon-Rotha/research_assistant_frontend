"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  PlusCircle,
  Sparkles,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useAppSelector } from "@/hooks/useAppStore";
import { useGetCurrentUserQuery } from "@/services/api/authApi";
import { useListResearchSessionsQuery } from "@/services/api/researchApi";
import { useListReportsQuery } from "@/services/api/reportsApi";
import { useListSourcesQuery } from "@/services/api/sourcesApi";
import { useGetHealthQuery } from "@/services/api/healthApi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { extractApiErrorMessage, formatRelativeTime } from "@/lib/utils";

const QUICK_START_KEYS = ["aiEdu", "aiHealth", "llm", "energy"] as const;

export default function DashboardPage() {
  const locale = useLocale();
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const tErr = useTranslations("common.errors");
  const preferences = useAppSelector((s) => s.ui.preferences);
  const { data: currentUser } = useGetCurrentUserQuery();

  const {
    data: sessionsData,
    isLoading: sessionsLoading,
    error: sessionsError,
  } = useListResearchSessionsQuery({ limit: 20 });
  const { data: reportsData, isLoading: reportsLoading } = useListReportsQuery({
    limit: 20,
  });
  const { data: sourcesData, isLoading: sourcesLoading } = useListSourcesQuery({
    limit: 50,
  });
  const { data: healthData, isError: healthError } = useGetHealthQuery();

  const sessions = sessionsData?.sessions ?? [];
  const totalSessions = sessionsData?.total ?? 0;
  const completedReports = reportsData?.total ?? 0;
  const totalSources = sourcesData?.total ?? 0;
  const activeTasks = sessions.filter(
    (s) => s.status === "running" || s.status === "pending",
  ).length;

  const statsLoading = sessionsLoading || reportsLoading || sourcesLoading;

  const statCards = [
    {
      label: t("stats.totalSessions"),
      value: totalSessions,
      icon: Clock,
      tone: "primary" as const,
      helper: t("stats.totalSessionsHelper"),
    },
    {
      label: t("stats.completedReports"),
      value: completedReports,
      icon: FileText,
      tone: "success" as const,
      helper: t("stats.completedReportsHelper"),
    },
    {
      label: t("stats.sourcesCollected"),
      value: totalSources,
      icon: Globe,
      tone: "secondary" as const,
      helper: t("stats.sourcesCollectedHelper"),
    },
    {
      label: t("stats.activeTasks"),
      value: activeTasks,
      icon: Activity,
      tone: activeTasks > 0 ? ("accent" as const) : ("neutral" as const),
      helper:
        activeTasks > 0
          ? t("stats.activeTasksRunning")
          : t("stats.activeTasksIdle"),
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Welcome Section */}
      <Card className="border-border-subtle bg-bg-surface">
        <CardContent className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-fg-primary">
                {t("welcome", {
                  name: currentUser?.full_name ?? preferences.displayName,
                })}
              </h1>
              {healthData ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t("backendOnline")}
                </Badge>
              ) : healthError ? (
                <Badge variant="error">{t("backendUnreachable")}</Badge>
              ) : null}
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-fg-secondary">
              {t("welcomeDescription")}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <Button asChild>
              <Link href="/research/new">
                <PlusCircle className="h-4 w-4" />
                {t("newResearch")}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          const iconBoxClass =
            stat.tone === "primary"
              ? "bg-brand-primary-light text-brand-primary"
              : stat.tone === "success"
                ? "bg-semantic-success-light text-semantic-success"
                : stat.tone === "secondary"
                  ? "bg-brand-secondary-light text-brand-secondary"
                  : stat.tone === "accent"
                    ? "bg-brand-accent-light text-brand-accent-hover"
                    : "bg-bg-muted text-fg-secondary";

          return (
            <Card key={stat.label}>
              <CardContent className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-fg-secondary">
                      {stat.label}
                    </p>
                    {statsLoading ? (
                      <Skeleton className="mt-2.5 h-8 w-16" />
                    ) : (
                      <p className="mt-2 text-3xl font-bold leading-none tracking-tight text-fg-primary">
                        {stat.value}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-fg-secondary">{stat.helper}</p>
                  </div>
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconBoxClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main Content Grid: Recent Activity + Quick Start */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Activity */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle>{t("recentActivity.title")}</CardTitle>
              <CardDescription>{t("recentActivity.description")}</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/history">
                {tCommon("viewAll")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {sessionsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : sessionsError ? (
              <div className="rounded-lg border border-semantic-error/25 bg-semantic-error-light p-4 text-sm text-semantic-error">
                {extractApiErrorMessage(sessionsError, tErr("generic"), tErr("network"))}
              </div>
            ) : sessions.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title={t("recentActivity.emptyTitle")}
                description={t("recentActivity.emptyDescription")}
                action={
                  <Button asChild size="sm">
                    <Link href="/research/new">
                      <PlusCircle className="h-4 w-4" />
                      {t("recentActivity.startNew")}
                    </Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-border-subtle">
                {sessions.slice(0, 6).map((session) => {
                  const targetHref =
                    session.status === "completed" && session.has_report
                      ? `/research/${session.id}/report`
                      : `/research/${session.id}`;
                  return (
                    <div
                      key={session.id}
                      className="flex flex-col justify-between gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={targetHref}
                            className="truncate text-sm font-semibold text-fg-primary transition-colors hover:text-brand-primary"
                          >
                            {session.topic}
                          </Link>
                          <StatusBadge status={session.status} />
                          {session.report_language ? (
                            <Badge variant="outline" className="text-[11px]">
                              {session.report_language === "km"
                                ? tCommon("reportLanguage.shortKm")
                                : tCommon("reportLanguage.shortEn")}
                            </Badge>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-fg-secondary">
                          <span>{formatRelativeTime(session.created_at, locale)}</span>
                          <span>·</span>
                          <span>
                            {t("recentActivity.sourcesCount", {
                              count: session.sources_count,
                            })}
                          </span>
                          {session.current_iteration > 0 ? (
                            <>
                              <span>·</span>
                              <span>
                                {t("recentActivity.iterationCount", {
                                  current: session.current_iteration,
                                  max: session.max_iterations,
                                })}
                              </span>
                            </>
                          ) : null}
                        </div>
                      </div>
                      <Button variant="outline" size="sm" asChild className="shrink-0">
                        <Link href={targetHref}>
                          {session.status === "completed" && session.has_report
                            ? t("recentActivity.viewReport")
                            : t("recentActivity.viewDetails")}
                        </Link>
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Start Suggestions */}
        <Card className="lg:col-span-5">
          <CardHeader className="pb-4">
            <CardTitle>{t("quickStart.title")}</CardTitle>
            <CardDescription>{t("quickStart.description")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {QUICK_START_KEYS.map((key) => {
              const title = t(`quickStart.topics.${key}.title`);
              return (
                <Link
                  key={key}
                  href={`/research/new?topic=${encodeURIComponent(title)}`}
                  className="group block rounded-xl border border-border-subtle bg-bg-app p-4 transition-all hover:border-brand-primary/50 hover:bg-bg-surface sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <Badge variant="primary" className="text-[11px]">
                        {t(`quickStart.topics.${key}.category`)}
                      </Badge>
                      <h4 className="text-sm font-semibold leading-snug text-fg-primary group-hover:text-brand-primary">
                        {title}
                      </h4>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-fg-disabled transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-fg-secondary">
                    {t(`quickStart.topics.${key}.description`)}
                  </p>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
