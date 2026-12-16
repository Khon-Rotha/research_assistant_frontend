"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Bookmark,
  BookmarkCheck,
  FileDown,
  FileText,
  Globe,
  PlusCircle,
  Search,
  Trash2,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  useDeleteReportMutation,
  useListReportsQuery,
} from "@/services/api/reportsApi";
import {
  getReportDocxDownloadUrl,
  getReportDownloadUrl,
} from "@/services/api/baseApi";
import { useAppDispatch, useAppSelector } from "@/hooks/useAppStore";
import { toggleBookmarkReport } from "@/store/slices/uiSlice";
import type { ReportItem } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { extractApiErrorMessage, formatShortDate } from "@/lib/utils";

export default function SavedReportsPage() {
  const locale = useLocale();
  const t = useTranslations("reports");
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");
  const tErr = useTranslations("common.errors");
  const dispatch = useAppDispatch();
  const bookmarkedIds = useAppSelector((s) => s.ui.bookmarkedReportIds);

  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "bookmarked">("all");
  const [deleteTarget, setDeleteTarget] = useState<ReportItem | null>(null);

  const { data, isLoading, error } = useListReportsQuery({
    search: search.trim() || undefined,
    limit: 50,
  });

  const [deleteReport, { isLoading: isDeleting }] = useDeleteReportMutation();

  const reports = useMemo(() => {
    const list = data?.reports ?? [];
    if (tab === "bookmarked") {
      return list.filter((r) => bookmarkedIds.includes(r.id));
    }
    return list;
  }, [data?.reports, tab, bookmarkedIds]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteReport(deleteTarget.id).unwrap();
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

      {/* Filter Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-lg border border-border-subtle bg-bg-surface p-1">
          <button
            type="button"
            onClick={() => setTab("all")}
            className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === "all"
                ? "bg-brand-primary text-brand-primary-fg"
                : "text-fg-secondary hover:text-fg-primary"
            }`}
          >
            {t("allTab", { count: data?.total ?? 0 })}
          </button>
          <button
            type="button"
            onClick={() => setTab("bookmarked")}
            className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === "bookmarked"
                ? "bg-brand-primary text-brand-primary-fg"
                : "text-fg-secondary hover:text-fg-primary"
            }`}
          >
            {t("bookmarkedTab", { count: bookmarkedIds.length })}
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("filterPlaceholder")}
            className="pl-9"
            aria-label={t("filterAria")}
          />
        </div>
      </div>

      {/* Reports Grid */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-52 w-full" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-6 text-sm text-semantic-error">
            {extractApiErrorMessage(error, t("loadErrorFallback"), tErr("network"))}
          </CardContent>
        </Card>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={
            tab === "bookmarked" ? t("emptyBookmarkedTitle") : t("emptyAllTitle")
          }
          description={
            tab === "bookmarked" ? t("emptyBookmarkedDesc") : t("emptyAllDesc")
          }
          action={
            tab === "bookmarked" ? (
              <Button variant="outline" size="sm" onClick={() => setTab("all")}>
                {t("viewAllReports")}
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link href="/research/new">
                  <PlusCircle className="h-4 w-4" />
                  {t("startResearch")}
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {reports.map((report) => {
            const bookmarked = bookmarkedIds.includes(report.id);
            return (
              <Card key={report.id} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <Badge variant="primary" className="max-w-[180px] truncate">
                        {report.topic || t("defaultBadge")}
                      </Badge>
                      {report.language ? (
                        <Badge variant="outline" className="text-[10px]">
                          {report.language === "km"
                            ? tCommon("reportLanguage.shortKm")
                            : tCommon("reportLanguage.shortEn")}
                        </Badge>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => dispatch(toggleBookmarkReport(report.id))}
                      aria-label={
                        bookmarked ? t("removeBookmarkAria") : t("bookmarkAria")
                      }
                      className="cursor-pointer rounded-md p-1 text-fg-secondary hover:bg-bg-muted hover:text-brand-primary"
                    >
                      {bookmarked ? (
                        <BookmarkCheck className="h-4 w-4 text-brand-primary" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <CardTitle className="mt-2 line-clamp-2 text-base">
                    <Link
                      href={`/reports/${report.id}`}
                      className="hover:text-brand-primary"
                    >
                      {report.title}
                    </Link>
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-2.5 pb-5 text-xs text-fg-secondary">
                  <div className="flex items-center justify-between">
                    <span>{t("created")}</span>
                    <span className="font-medium text-fg-primary">
                      {formatShortDate(report.created_at, locale)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{t("lastUpdated")}</span>
                    <span className="font-medium text-fg-primary">
                      {formatShortDate(report.updated_at || report.created_at, locale)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{t("sourcesCited")}</span>
                    <span className="inline-flex items-center gap-1 font-medium text-fg-primary">
                      <Globe className="h-3.5 w-3.5 text-brand-secondary" />
                      {report.sources_count}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="flex items-center justify-between gap-2 border-t border-border-subtle">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button size="sm" asChild>
                      <Link href={`/reports/${report.id}`}>{tCommon("open")}</Link>
                    </Button>
                    {report.pdf_available ? (
                      <Button variant="outline" size="sm" asChild>
                        <a
                          href={getReportDownloadUrl(report.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <FileDown className="h-3.5 w-3.5" />
                          {t("pdf")}
                        </a>
                      </Button>
                    ) : null}
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={getReportDocxDownloadUrl(report.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {t("docx")}
                      </a>
                    </Button>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("deleteAria", { title: report.title })}
                    onClick={() => setDeleteTarget(report)}
                    className="shrink-0 text-fg-secondary hover:bg-semantic-error-light hover:text-semantic-error"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("deleteDialogTitle")}
        description={t("deleteDialogDesc", { title: deleteTarget?.title ?? "" })}
        confirmLabel={t("deleteConfirm")}
        destructive
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
