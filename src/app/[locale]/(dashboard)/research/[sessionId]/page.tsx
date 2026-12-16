"use client";

import { use, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileDown,
  FileText,
  Globe,
  Languages,
  Loader2,
  RefreshCw,
  Terminal,
  XCircle,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  useCancelResearchMutation,
  useGetResearchSessionQuery,
  useGetSessionSourcesQuery,
} from "@/services/api/researchApi";
import {
  getSessionReportDocxDownloadUrl,
  getSessionReportDownloadUrl,
} from "@/services/api/baseApi";
import { deriveResearchStages, type StageState } from "@/lib/research-stages";
import {
  cn,
  extractApiErrorMessage,
  extractDomain,
  formatDateTime,
  getSafeExternalUrl,
} from "@/lib/utils";
import type { ResearchStatus } from "@/types/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface ActivityEntry {
  id: string;
  timestamp: string;
  status: ResearchStatus;
  iteration: number;
  message: string;
}

function StageIcon({ state }: { state: StageState }) {
  switch (state) {
    case "completed":
      return <CheckCircle2 className="h-5 w-5 text-brand-primary" />;
    case "running":
      return <Loader2 className="h-5 w-5 animate-spin text-brand-secondary" />;
    case "failed":
      return <XCircle className="h-5 w-5 text-semantic-error" />;
    case "cancelled":
      return <Ban className="h-5 w-5 text-fg-disabled" />;
    default:
      return <Clock className="h-5 w-5 text-fg-disabled" />;
  }
}

export default function ResearchProgressPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = use(params);
  const locale = useLocale();
  const t = useTranslations("research.progress");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("common.status");
  const tErr = useTranslations("common.errors");
  const [cancelOpen, setCancelOpen] = useState(false);

  const {
    data: session,
    isLoading,
    error,
    refetch,
  } = useGetResearchSessionQuery(sessionId);

  const { data: sourcesData, refetch: refetchSources } =
    useGetSessionSourcesQuery(sessionId);

  const [cancelResearch, { isLoading: isCancelling }] = useCancelResearchMutation();

  const isSessionActive =
    session?.status === "pending" || session?.status === "running";

  useEffect(() => {
    if (!isSessionActive) return;
    const timer = window.setInterval(() => {
      void refetch();
      void refetchSources();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isSessionActive, refetch, refetchSources]);

  const activityLog = useMemo<ActivityEntry[]>(() => {
    if (!session) return [];
    const entries: ActivityEntry[] = [
      {
        id: "created",
        timestamp: session.created_at,
        status: "pending",
        iteration: 0,
        message: t("createdLog"),
      },
    ];
    if (session.plan) {
      entries.push({
        id: "plan",
        timestamp: session.updated_at,
        status: "running",
        iteration: 0,
        message: t("planReadyLog", {
          questions: session.plan.research_questions.length,
          queries: session.plan.search_queries.length,
        }),
      });
    }
    if (session.progress_message) {
      entries.push({
        id: "latest",
        timestamp: session.updated_at,
        status: session.status,
        iteration: session.current_iteration,
        message: session.progress_message,
      });
    }
    if (session.error_message) {
      entries.push({
        id: "error",
        timestamp: session.updated_at,
        status: session.status,
        iteration: session.current_iteration,
        message: t("errorPrefix", { message: session.error_message }),
      });
    }
    return entries.reverse();
  }, [session, t]);

  const handleConfirmCancel = async () => {
    try {
      await cancelResearch(sessionId).unwrap();
      setCancelOpen(false);
      toast.info(t("cancelToast"));
      void refetch();
    } catch (err) {
      toast.error(extractApiErrorMessage(err, t("cancelErrorFallback"), tErr("network")));
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-[460px] lg:col-span-7" />
          <Skeleton className="h-[460px] lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="space-y-4 p-6 text-center sm:p-8">
          <AlertTriangle className="mx-auto h-10 w-10 text-semantic-error" />
          <h2 className="text-lg font-semibold text-fg-primary">
            {t("loadErrorTitle")}
          </h2>
          <p className="text-sm text-fg-secondary">
            {extractApiErrorMessage(error, t("loadErrorFallback"), tErr("network"))}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Button variant="outline" asChild>
              <Link href="/history">{t("backToHistoryBtn")}</Link>
            </Button>
            <Button onClick={() => void refetch()}>
              <RefreshCw className="h-4 w-4" />
              {tCommon("retry")}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { stages, progressPercent } = deriveResearchStages(session);
  const sources = sourcesData?.sources ?? [];
  const isActive = session.status === "pending" || session.status === "running";
  const reportLangLabel =
    session.report_language === "km"
      ? tCommon("reportLanguage.km")
      : tCommon("reportLanguage.en");

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="space-y-2">
          <Link
            href="/history"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-secondary hover:text-fg-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("backToHistory")}
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-fg-primary">
              {session.topic}
            </h1>
            <StatusBadge status={session.status} />
            <Badge variant="outline" className="gap-1">
              <Languages className="h-3 w-3 text-brand-primary" />
              {t("reportLanguageBadge", { lang: reportLangLabel })}
            </Badge>
          </div>
          {session.objective ? (
            <p className="max-w-3xl text-sm leading-relaxed text-fg-secondary">
              {session.objective}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {isActive ? (
            <Button
              variant="outline"
              onClick={() => setCancelOpen(true)}
              disabled={isCancelling}
              className="border-semantic-error/40 text-semantic-error hover:bg-semantic-error-light hover:text-semantic-error"
            >
              <Ban className="h-4 w-4" />
              {t("cancelResearch")}
            </Button>
          ) : null}

          {session.status === "completed" && session.has_report ? (
            <>
              <Button variant="outline" asChild>
                <a
                  href={getSessionReportDocxDownloadUrl(session.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FileDown className="h-4 w-4" />
                  {t("exportDocx")}
                </a>
              </Button>
              <Button variant="outline" asChild>
                <a
                  href={getSessionReportDownloadUrl(session.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FileDown className="h-4 w-4" />
                  {t("exportPdf")}
                </a>
              </Button>
              <Button asChild>
                <Link href={`/research/${session.id}/report`}>
                  <FileText className="h-4 w-4" />
                  {t("openFullReport")}
                </Link>
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {/* Overall Progress Bar Card */}
      <Card>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2.5 font-medium text-fg-primary">
              {isActive ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-secondary" />
              ) : null}
              <span className="leading-snug">
                {session.progress_message || t("waitingUpdates")}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-fg-secondary">
              <span className="rounded-md bg-bg-muted px-2.5 py-1 font-medium text-fg-primary">
                {t("iteration", {
                  current: session.current_iteration,
                  max: session.max_iterations,
                })}
              </span>
              <span className="font-semibold text-fg-primary">
                {progressPercent}%
              </span>
            </div>
          </div>

          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2.5 w-full overflow-hidden rounded-full bg-bg-muted"
          >
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                session.status === "failed"
                  ? "bg-semantic-error"
                  : session.status === "cancelled"
                    ? "bg-fg-disabled"
                    : session.status === "completed"
                      ? "bg-brand-primary"
                      : "bg-brand-secondary",
              )}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs text-fg-secondary">
            <span>{t("started", { time: formatDateTime(session.created_at, locale) })}</span>
            <span>{t("lastUpdated", { time: formatDateTime(session.updated_at, locale) })}</span>
          </div>

          {session.error_message ? (
            <div className="mt-1 rounded-lg border border-semantic-error/30 bg-semantic-error-light p-4 text-sm leading-relaxed text-semantic-error">
              <strong>{t("sessionError")}</strong> {session.error_message}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Main Split View: 7-Stage Pipeline + Sources & Activity Log */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 7 Research Stages */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>{t("stagesTitle")}</CardTitle>
            <CardDescription>{t("stagesDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {stages.map((stage) => (
              <div
                key={stage.id}
                className={cn(
                  "flex items-start gap-3.5 rounded-xl border p-4 transition-colors sm:p-5",
                  stage.state === "running"
                    ? "border-brand-secondary/50 bg-brand-secondary-light/35"
                    : stage.state === "completed"
                      ? "border-brand-primary/25 bg-bg-surface"
                      : stage.state === "failed"
                        ? "border-semantic-error/40 bg-semantic-error-light/40"
                        : "border-border-subtle bg-bg-app/60",
                )}
              >
                <div className="mt-0.5 shrink-0">
                  <StageIcon state={stage.state} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-fg-disabled">
                        0{stage.stepNumber}
                      </span>
                      <h3 className="text-sm font-semibold leading-snug text-fg-primary">
                        {t(`stages.${stage.id}.title`)}
                      </h3>
                    </div>
                    <Badge
                      variant={
                        stage.state === "completed"
                          ? "success"
                          : stage.state === "running"
                            ? "secondary"
                            : stage.state === "failed"
                              ? "error"
                              : "outline"
                      }
                    >
                      {tStatus(stage.state)}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-fg-secondary">
                    {t(`stages.${stage.id}.description`)}
                  </p>
                  {stage.timestamp ? (
                    <p className="mt-2 text-[11px] text-fg-disabled">
                      {formatDateTime(stage.timestamp, locale)}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Right: Collected Sources + Plan + Activity Log */}
        <div className="space-y-6 lg:col-span-5">
          {/* Collected Sources */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-brand-secondary" />
                  {t("collectedSourcesTitle")}
                </CardTitle>
                <Badge variant="secondary">{sources.length}</Badge>
              </div>
              <CardDescription>{t("collectedSourcesDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              {sources.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-subtle bg-bg-app p-5 text-center text-xs leading-relaxed text-fg-secondary">
                  {isActive ? t("sourcesPending") : t("sourcesEmpty")}
                </p>
              ) : (
                <div className="space-y-3">
                  {sources.map((src, idx) => {
                    const safeUrl = getSafeExternalUrl(src.url);
                    return (
                      <div
                        key={src.id}
                        className="rounded-xl border border-border-subtle bg-bg-app p-4"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-brand-primary-light px-1.5 py-0.5 text-[11px] font-semibold text-brand-primary">
                                [{idx + 1}]
                              </span>
                              <span className="truncate text-sm font-medium text-fg-primary">
                                {src.title}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-fg-secondary">
                              <span>{extractDomain(src.url)}</span>
                              {src.source_score !== null ? (
                                <Badge variant="accent" className="text-[10px]">
                                  {t("scoreBadge", {
                                    score: Math.round(src.source_score * 100),
                                  })}
                                </Badge>
                              ) : null}
                            </div>
                          </div>
                          {safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={t("openSourceAria", { title: src.title })}
                              className="shrink-0 rounded-md p-1.5 text-fg-secondary hover:bg-bg-muted hover:text-brand-primary"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Research Plan Snapshot */}
          {session.plan ? (
            <Card>
              <CardHeader>
                <CardTitle>{t("planTitle")}</CardTitle>
                <CardDescription>{t("planDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div>
                  <div className="mb-2 font-semibold uppercase tracking-wider text-fg-secondary">
                    {t("questionsCount", {
                      count: session.plan.research_questions.length,
                    })}
                  </div>
                  <ul className="space-y-1.5 text-fg-primary">
                    {session.plan.research_questions.map((q) => (
                      <li key={q} className="leading-relaxed">
                        • {q}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="mb-2 font-semibold uppercase tracking-wider text-fg-secondary">
                    {t("searchQueries")}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {session.plan.search_queries.map((q) => (
                      <Badge key={q} variant="outline" className="text-[11px]">
                        {q}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* Research Activity Log */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-brand-primary" />
                {t("activityLogTitle")}
              </CardTitle>
              <CardDescription>{t("activityLogDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              {activityLog.length === 0 ? (
                <p className="py-2 text-xs text-fg-secondary">{t("waitingEntries")}</p>
              ) : (
                <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                  {activityLog.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-border-subtle bg-bg-app px-4 py-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-fg-secondary">
                        <span className="font-medium">
                          {t("iterationNum", { num: entry.iteration })}
                        </span>
                        <span>{formatDateTime(entry.timestamp, locale)}</span>
                      </div>
                      <p className="mt-1 font-medium leading-relaxed text-fg-primary">
                        {entry.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={t("cancelDialogTitle")}
        description={t("cancelDialogDesc")}
        confirmLabel={t("cancelConfirm")}
        destructive
        loading={isCancelling}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}
