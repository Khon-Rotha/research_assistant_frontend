"use client";

import React, { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Bot,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  Globe,
  Languages,
  Printer,
  X,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { RagChatWorkspace } from "@/components/rag/RagChatWorkspace";
import { useAppDispatch, useAppSelector } from "@/hooks/useAppStore";
import { toggleBookmarkReport } from "@/store/slices/uiSlice";
import {
  getReportDocxDownloadUrl,
  getReportDownloadUrl,
} from "@/services/api/baseApi";
import type { ReportItem, SourceItem } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  cn,
  detectTextLanguageClient,
  extractDomain,
  formatDateTime,
  getSafeExternalUrl,
} from "@/lib/utils";

interface ReportViewerProps {
  report: ReportItem;
  sources: SourceItem[];
  backHref?: string;
  backLabel?: string;
}

const CITATION_REGEX = /(\[\d+\])/g;

function renderWithClickableCitations(
  children: React.ReactNode,
  onCiteClick: (num: number) => void,
  jumpLabel: (num: number) => string,
): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (typeof child !== "string") return child;
    const parts = child.split(CITATION_REGEX);
    if (parts.length === 1) return child;
    return parts.map((part, idx) => {
      const match = /^\[(\d+)\]$/.exec(part);
      if (!match) return <React.Fragment key={idx}>{part}</React.Fragment>;
      const num = Number(match[1]);
      return (
        <button
          key={`${num}-${idx}`}
          type="button"
          onClick={() => onCiteClick(num)}
          title={jumpLabel(num)}
          className="mx-0.5 inline-flex cursor-pointer items-center rounded bg-brand-primary-light px-1.5 py-0.5 align-baseline text-[11px] font-semibold leading-none text-brand-primary transition-colors hover:bg-brand-primary hover:text-brand-primary-fg"
        >
          [{num}]
        </button>
      );
    });
  });
}

function makeUnicodeHeadingId(text: string, index: number): string {
  const asciiSlug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return asciiSlug || `section-${index + 1}`;
}

function extractHeadings(markdown: string): Array<{ id: string; text: string }> {
  const headings: Array<{ id: string; text: string }> = [];
  let idx = 0;
  for (const line of markdown.split("\n")) {
    const match = /^##\s+(.+)$/.exec(line.trim());
    if (match) {
      const text = match[1].trim();
      headings.push({ id: makeUnicodeHeadingId(text, idx), text });
      idx += 1;
    }
  }
  return headings;
}

export function ReportViewer({
  report,
  sources,
  backHref = "/reports",
  backLabel,
}: ReportViewerProps) {
  const locale = useLocale();
  const t = useTranslations("reports.viewer");
  const tReports = useTranslations("reports");
  const tCommon = useTranslations("common");
  const dispatch = useAppDispatch();
  const bookmarkedIds = useAppSelector((s) => s.ui.bookmarkedReportIds);
  const isBookmarked = bookmarkedIds.includes(report.id);

  const [copied, setCopied] = useState(false);
  const [highlightedRef, setHighlightedRef] = useState<number | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMounted, setChatMounted] = useState(false);

  const toggleChatPopup = () => {
    setChatMounted(true);
    setChatOpen((prev) => !prev);
  };

  const headings = useMemo(
    () => extractHeadings(report.markdown_content),
    [report.markdown_content],
  );

  const headingIdByText = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of headings) {
      if (!map.has(h.text)) {
        map.set(h.text, h.id);
      }
    }
    return map;
  }, [headings]);

  const reportLang =
    report.language ??
    detectTextLanguageClient(`${report.title} ${report.markdown_content.slice(0, 400)}`);

  const handleCitationClick = (citationNumber: number) => {
    setHighlightedRef(citationNumber);
    const el = document.getElementById(`ref-${citationNumber}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    window.setTimeout(() => setHighlightedRef(null), 2600);
  };

  const handleJumpToSection = (sectionTitle: string) => {
    const exactId = headingIdByText.get(sectionTitle.trim());
    const targetId =
      exactId ??
      headings.find((h) =>
        h.text.toLowerCase().includes(sectionTitle.trim().toLowerCase()),
      )?.id ??
      makeUnicodeHeadingId(sectionTitle, 0);
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      if (typeof window !== "undefined" && window.innerWidth < 1280) {
        setChatOpen(false);
      }
    }
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(report.markdown_content);
      setCopied(true);
      toast.success(t("copiedToast"));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("copyErrorToast"));
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([report.markdown_content], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeSlug = report.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 60);
    link.href = url;
    link.download = `${safeSlug || "research_report"}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(t("markdownDownloadedToast"));
  };

  const handleToggleBookmark = () => {
    dispatch(toggleBookmarkReport(report.id));
    toast.success(
      isBookmarked ? t("bookmarkRemovedToast") : t("bookmarkAddedToast"),
    );
  };

  const handlePrint = () => {
    window.print();
  };

  const pdfDownloadUrl = getReportDownloadUrl(report.id);
  const docxDownloadUrl = getReportDocxDownloadUrl(report.id);
  const jumpLabel = (num: number) => t("jumpToRef", { num });

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="no-print flex flex-col justify-between gap-4 border-b border-border-subtle pb-5 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-secondary hover:text-fg-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel ?? tReports("backToSaved")}
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="primary">{t("badge")}</Badge>
            <Badge variant="secondary">
              {t("verifiedSources", { count: sources.length })}
            </Badge>
            <Badge variant="outline" className="gap-1">
              <Languages className="h-3 w-3 text-brand-primary" />
              {reportLang === "km"
                ? tCommon("reportLanguage.km")
                : tCommon("reportLanguage.en")}
            </Badge>
            <span className="text-xs text-fg-secondary">
              {t("generatedAt", { time: formatDateTime(report.created_at, locale) })}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void handleCopyMarkdown()}>
            {copied ? (
              <Check className="h-4 w-4 text-brand-primary" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copied ? t("copied") : t("copy")}
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadMarkdown}>
            <Download className="h-4 w-4" />
            {t("markdown")}
          </Button>
          <Button variant="outline" size="sm" onClick={handleToggleBookmark}>
            {isBookmarked ? (
              <BookmarkCheck className="h-4 w-4 text-brand-primary" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
            {isBookmarked ? t("saved") : t("save")}
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="h-4 w-4" />
            {t("print")}
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={docxDownloadUrl} target="_blank" rel="noopener noreferrer">
              <FileText className="h-4 w-4 text-brand-secondary" />
              {t("exportDocx")}
            </a>
          </Button>
          {report.pdf_available ? (
            <Button size="sm" asChild>
              <a href={pdfDownloadUrl} target="_blank" rel="noopener noreferrer">
                <FileDown className="h-4 w-4" />
                {t("exportPdf")}
              </a>
            </Button>
          ) : (
            <Button size="sm" disabled title={t("pdfUnavailableTooltip")}>
              <FileDown className="h-4 w-4" />
              {t("pdfUnavailable")}
            </Button>
          )}
        </div>
      </div>

      {/* Reading Layout: Comfortable Prose + Sticky Outline Sidebar */}
      <div className="grid gap-8 xl:grid-cols-12">
        <article className="xl:col-span-9">
          <Card className="p-6 sm:p-10">
            <div
              lang={reportLang}
              className={cn(
                "report-prose mx-auto max-w-3xl",
                reportLang === "km" ? "font-km" : "font-en",
              )}
            >
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h2: ({ children, ...props }) => {
                    const plain = String(children ?? "").trim();
                    const id =
                      headingIdByText.get(plain) ?? makeUnicodeHeadingId(plain, 0);
                    return (
                      <h2 id={id} {...props}>
                        {renderWithClickableCitations(children, handleCitationClick, jumpLabel)}
                      </h2>
                    );
                  },
                  h3: ({ children, ...props }) => (
                    <h3 {...props}>
                      {renderWithClickableCitations(children, handleCitationClick, jumpLabel)}
                    </h3>
                  ),
                  p: ({ children, ...props }) => (
                    <p {...props}>
                      {renderWithClickableCitations(children, handleCitationClick, jumpLabel)}
                    </p>
                  ),
                  li: ({ children, ...props }) => (
                    <li {...props}>
                      {renderWithClickableCitations(children, handleCitationClick, jumpLabel)}
                    </li>
                  ),
                  a: ({ href, children, ...props }) => {
                    const safe = href ? getSafeExternalUrl(href) : null;
                    if (!safe) return <span>{children}</span>;
                    return (
                      <a
                        href={safe}
                        target="_blank"
                        rel="noopener noreferrer"
                        {...props}
                      >
                        {children}
                      </a>
                    );
                  },
                }}
              >
                {report.markdown_content}
              </ReactMarkdown>
            </div>
          </Card>

          {/* Verified Citations & Source Reference Cards (original titles & URLs preserved untouched) */}
          <Card className="mt-6">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-brand-primary" />
                    {t("referencesTitle")}
                  </CardTitle>
                  <CardDescription>{t("referencesDesc")}</CardDescription>
                </div>
                <Badge variant="primary">
                  {t("sourcesBadge", { count: sources.length })}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {sources.length === 0 ? (
                <p className="text-sm text-fg-secondary">{t("noSourcesAttached")}</p>
              ) : (
                sources.map((src, idx) => {
                  const num = idx + 1;
                  const safeUrl = getSafeExternalUrl(src.url);
                  const isHighlighted = highlightedRef === num;
                  return (
                    <div
                      key={src.id}
                      id={`ref-${num}`}
                      className={cn(
                        "rounded-xl border p-4 transition-all sm:p-5",
                        isHighlighted
                          ? "border-brand-accent bg-brand-accent-light/50 ring-2 ring-brand-accent/40"
                          : "border-border-subtle bg-bg-app",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-brand-primary px-2 py-0.5 text-xs font-semibold text-brand-primary-fg">
                              [{num}]
                            </span>
                            <h4 className="text-sm font-semibold text-fg-primary">
                              {src.title}
                            </h4>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-fg-secondary">
                            <span>{extractDomain(src.url)}</span>
                            {src.publication_date ? (
                              <>
                                <span>·</span>
                                <span>{t("published", { date: src.publication_date })}</span>
                              </>
                            ) : null}
                            {src.source_score !== null ? (
                              <>
                                <span>·</span>
                                <span>
                                  {t("relevance", {
                                    score: Math.round(src.source_score * 100),
                                  })}
                                </span>
                              </>
                            ) : null}
                          </div>
                          {src.snippet ? (
                            <p className="pt-1 text-xs leading-relaxed text-fg-secondary">
                              {src.snippet}
                            </p>
                          ) : null}
                        </div>
                        {safeUrl ? (
                          <Button variant="outline" size="sm" asChild className="shrink-0">
                            <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                              {t("visit")}
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </article>

        {/* Right Sticky Outline Sidebar */}
        <aside className="no-print hidden xl:col-span-3 xl:block">
          <div className="sticky top-24 space-y-4">
            {headings.length > 0 ? (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">{t("onThisReport")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5 text-xs">
                  {headings.map((h) => (
                    <a
                      key={h.id}
                      href={`#${h.id}`}
                      className="block rounded-md px-2 py-1.5 text-fg-secondary transition-colors hover:bg-bg-muted hover:text-brand-primary"
                    >
                      {h.text}
                    </a>
                  ))}
                </CardContent>
              </Card>
            ) : null}

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">{t("sessionMetadata")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-fg-secondary">
                <div className="flex justify-between gap-2">
                  <span>{t("statusLabel")}</span>
                  <span className="font-medium text-fg-primary">
                    {tCommon(`status.${report.status}`)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>{t("languageLabel")}</span>
                  <span className="font-medium text-fg-primary">
                    {reportLang === "km"
                      ? tCommon("reportLanguage.km")
                      : tCommon("reportLanguage.en")}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>{t("sourcesLabel")}</span>
                  <span className="font-medium text-fg-primary">{sources.length}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>{t("pdfExportLabel")}</span>
                  <span className="font-medium text-fg-primary">
                    {report.pdf_available ? t("ready") : t("notGenerated")}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>{t("docxExportLabel")}</span>
                  <span className="font-medium text-fg-primary">{t("ready")}</span>
                </div>
                <div className="pt-2">
                  <Button variant="outline" size="sm" asChild className="w-full">
                    <Link href={`/research/${report.research_session_id}`}>
                      {t("viewSessionProgress")}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </aside>
      </div>

      {/* Floating Chatbot Popup Window */}
      {chatMounted ? (
        <div
          role="dialog"
          aria-label={t("chatWithReport")}
          className={cn(
            "no-print fixed bottom-24 right-4 z-50 flex h-[min(640px,calc(100vh-8rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-2xl transition-all duration-200 sm:right-6 sm:w-[440px]",
            chatOpen
              ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
              : "pointer-events-none translate-y-4 scale-95 opacity-0",
          )}
        >
          <div className="flex items-center justify-between border-b border-border-subtle bg-brand-primary px-4 py-3 text-brand-primary-fg">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15">
                <Bot className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">
                  {t("chatWithReport")}
                </div>
                <div className="truncate text-[11px] opacity-85">
                  {report.title}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Link
                href={`/chat?report=${encodeURIComponent(report.id)}`}
                title={t("openFullChat")}
                aria-label={t("openFullChat")}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-primary-fg/85 transition-colors hover:bg-white/15 hover:text-brand-primary-fg"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label={tCommon("close")}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-brand-primary-fg/85 transition-colors hover:bg-white/15 hover:text-brand-primary-fg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            <RagChatWorkspace
              fixedReportId={report.id}
              fixedReportTitle={report.title}
              compact
              onJumpToReportSection={handleJumpToSection}
            />
          </div>
        </div>
      ) : null}

      {/* Floating Chatbot Launcher Icon Button */}
      <div className="no-print fixed bottom-6 right-4 z-50 flex items-center gap-2.5 sm:right-6">
        {!chatOpen ? (
          <button
            type="button"
            onClick={toggleChatPopup}
            className="hidden cursor-pointer rounded-full border border-border-subtle bg-bg-surface/95 px-3.5 py-2 text-xs font-semibold text-fg-primary shadow-md backdrop-blur-sm transition-all hover:border-brand-primary/50 hover:text-brand-primary sm:inline-flex"
          >
            {t("chatWithReport")}
          </button>
        ) : null}
        <button
          type="button"
          onClick={toggleChatPopup}
          aria-label={chatOpen ? tCommon("close") : t("chatWithReport")}
          title={t("chatWithReport")}
          className={cn(
            "relative inline-flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-brand-primary text-brand-primary-fg shadow-lg ring-4 ring-brand-primary/20 transition-all duration-200 hover:scale-105 hover:shadow-xl focus:outline-none focus:ring-brand-primary/40",
            chatOpen && "rotate-90",
          )}
        >
          {chatOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <>
              <Bot className="h-6 w-6" />
              <span className="absolute right-1 top-1 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-brand-primary bg-emerald-400" />
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
