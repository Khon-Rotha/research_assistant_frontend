"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  PlusCircle,
  Search,
  Trash2,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  useDeleteResearchSessionMutation,
  useListResearchSessionsQuery,
} from "@/services/api/researchApi";
import type { ResearchSession, ResearchStatus } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { extractApiErrorMessage, formatDateTime } from "@/lib/utils";

const PAGE_SIZE = 10;

type DateRangeFilter = "all" | "today" | "7d" | "30d";
type SortOption = "newest" | "oldest" | "sources";

function matchesDateFilter(iso: string, range: DateRangeFilter): boolean {
  if (range === "all") return true;
  const created = new Date(iso).getTime();
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  if (range === "today") return now - created <= dayMs;
  if (range === "7d") return now - created <= 7 * dayMs;
  return now - created <= 30 * dayMs;
}

function ResearchHistoryContent() {
  const locale = useLocale();
  const t = useTranslations("history");
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("common.status");
  const tErr = useTranslations("common.errors");
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<ResearchStatus | "all">("all");
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [page, setPage] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<ResearchSession | null>(null);

  const { data, isLoading, error } = useListResearchSessionsQuery({
    status: statusFilter === "all" ? undefined : statusFilter,
    search: search.trim() || undefined,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });

  const [deleteSession, { isLoading: isDeleting }] =
    useDeleteResearchSessionMutation();

  const filteredSessions = useMemo(() => {
    const raw = (data?.sessions ?? []).filter((s) =>
      matchesDateFilter(s.created_at, dateFilter),
    );
    return [...raw].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === "sources") {
        return b.sources_count - a.sources_count;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [data?.sessions, dateFilter, sortBy]);

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSession(deleteTarget.id).unwrap();
      toast.success(t("deletedToast"));
      setDeleteTarget(null);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, t("deleteErrorFallback"), tErr("network")));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg-primary">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-fg-secondary">{t("subtitle")}</p>
        </div>
        <Button asChild>
          <Link href="/research/new">
            <PlusCircle className="h-4 w-4" />
            {tNav("newResearch")}
          </Link>
        </Button>
      </div>

      {/* Filters Toolbar */}
      <Card>
        <CardContent className="grid gap-3.5 p-4 sm:grid-cols-12 sm:p-5">
          <div className="relative sm:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
            <Input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder={t("searchPlaceholder")}
              className="pl-9"
              aria-label={t("searchAria")}
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ResearchStatus | "all");
                setPage(0);
              }}
              aria-label={t("filterStatusAria")}
              className="h-10 w-full rounded-lg border border-border-subtle bg-bg-input px-3 text-sm text-fg-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/35"
            >
              <option value="all">{t("allStatuses")}</option>
              <option value="pending">{tStatus("pending")}</option>
              <option value="running">{tStatus("running")}</option>
              <option value="completed">{tStatus("completed")}</option>
              <option value="failed">{tStatus("failed")}</option>
              <option value="cancelled">{tStatus("cancelled")}</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateRangeFilter)}
              aria-label={t("filterDateAria")}
              className="h-10 w-full rounded-lg border border-border-subtle bg-bg-input px-3 text-sm text-fg-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/35"
            >
              <option value="all">{t("anyDate")}</option>
              <option value="today">{t("last24h")}</option>
              <option value="7d">{t("last7d")}</option>
              <option value="30d">{t("last30d")}</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label={t("sortAria")}
              className="h-10 w-full rounded-lg border border-border-subtle bg-bg-input px-3 text-sm text-fg-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/35"
            >
              <option value="newest">{t("sortNewest")}</option>
              <option value="oldest">{t("sortOldest")}</option>
              <option value="sources">{t("sortSources")}</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Session List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-6 text-sm text-semantic-error">
            {extractApiErrorMessage(error, t("loadErrorFallback"), tErr("network"))}
          </CardContent>
        </Card>
      ) : filteredSessions.length === 0 ? (
        <EmptyState
          icon={Clock}
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Button asChild size="sm">
              <Link href="/research/new">
                <PlusCircle className="h-4 w-4" />
                {t("startNew")}
              </Link>
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border-subtle bg-bg-muted/60 text-xs font-semibold uppercase tracking-wider text-fg-secondary">
                <tr>
                  <th className="px-5 py-3.5">{t("colTopic")}</th>
                  <th className="px-4 py-3.5">{t("colStatus")}</th>
                  <th className="px-4 py-3.5">{t("colLanguage")}</th>
                  <th className="px-4 py-3.5">{t("colSources")}</th>
                  <th className="px-4 py-3.5">{t("colCreated")}</th>
                  <th className="px-5 py-3.5 text-right">{t("colActions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredSessions.map((session) => (
                  <tr
                    key={session.id}
                    className="transition-colors hover:bg-bg-app/70"
                  >
                    <td className="max-w-sm px-5 py-4">
                      <Link
                        href={`/research/${session.id}`}
                        className="block truncate font-semibold text-fg-primary hover:text-brand-primary"
                      >
                        {session.topic}
                      </Link>
                      {session.progress_message ? (
                        <p className="mt-0.5 truncate text-xs text-fg-secondary">
                          {session.progress_message}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={session.status} />
                    </td>
                    <td className="px-4 py-4">
                      <Badge variant="outline" className="text-[11px]">
                        {session.report_language === "km"
                          ? tCommon("reportLanguage.shortKm")
                          : tCommon("reportLanguage.shortEn")}
                      </Badge>
                    </td>
                    <td className="px-4 py-4 text-fg-secondary">
                      {session.sources_count}
                    </td>
                    <td className="px-4 py-4 text-xs text-fg-secondary">
                      {formatDateTime(session.created_at, locale)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {session.has_report ? (
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/research/${session.id}/report`}>
                              <FileText className="h-3.5 w-3.5" />
                              {t("viewReport")}
                            </Link>
                          </Button>
                        ) : (
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/research/${session.id}`}>
                              {t("progress")}
                            </Link>
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("deleteAria", { topic: session.topic })}
                          onClick={() => setDeleteTarget(session)}
                          className="text-fg-secondary hover:bg-semantic-error-light hover:text-semantic-error"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {total > PAGE_SIZE ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle px-5 py-3 text-xs text-fg-secondary">
              <span>
                {t("paginationSummary", {
                  page: page + 1,
                  totalPages,
                  total,
                })}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                >
                  <ChevronLeft className="h-4 w-4" />
                  {tCommon("previous")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                >
                  {tCommon("next")}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : null}
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("deleteDialogTitle")}
        description={t("deleteDialogDesc", { topic: deleteTarget?.topic ?? "" })}
        confirmLabel={t("deleteConfirm")}
        destructive
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default function ResearchHistoryPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <ResearchHistoryContent />
    </Suspense>
  );
}
