"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Globe,
  Sparkles,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getDocumentDownloadUrl } from "@/services/api/baseApi";
import type { RAGCitation } from "@/types/api";
import { cn, getSafeExternalUrl } from "@/lib/utils";

interface CitationListProps {
  citations: RAGCitation[];
  onJumpToReportSection?: (sectionTitle: string) => void;
}

function makeHeadingSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function getDomainLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function CitationList({
  citations,
  onJumpToReportSection,
}: CitationListProps) {
  const t = useTranslations("rag.citations");
  const hasWebCitations = citations.some((c) => c.source_type === "web_search");
  const [expanded, setExpanded] = useState(hasWebCitations);

  if (!citations || citations.length === 0) return null;

  return (
    <div className="mt-3 rounded-lg border border-border-subtle bg-bg-app/70 p-2.5">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-xs font-semibold text-fg-secondary transition-colors hover:text-fg-primary"
      >
        <span className="inline-flex items-center gap-1.5">
          {hasWebCitations ? (
            <Globe className="h-3.5 w-3.5 text-brand-primary" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-brand-primary" />
          )}
          {hasWebCitations
            ? t("webSourcesCount", { count: citations.length })
            : t("sourcesCount", { count: citations.length })}
        </span>
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" />
        )}
      </button>

      {!expanded ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {citations.map((cite) => {
            const citeKey =
              cite.chunk_id ?? `${cite.source_type}-${cite.source_number}-${cite.url ?? cite.document_name}`;
            const safeWebUrl =
              cite.source_type === "web_search" && cite.url
                ? getSafeExternalUrl(cite.url)
                : null;
            const label =
              cite.source_type === "web_search"
                ? `[S${cite.source_number}] ${cite.document_name}`
                : cite.page_number != null
                  ? `[S${cite.source_number}] ${cite.document_name} · ${t("pageShort", { page: cite.page_number })}`
                  : cite.section_title
                    ? `[S${cite.source_number}] ${cite.section_title}`
                    : `[S${cite.source_number}] ${cite.document_name}`;

            if (safeWebUrl) {
              return (
                <a
                  key={citeKey}
                  href={safeWebUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-[260px] items-center gap-1 rounded-md border border-border-subtle bg-bg-surface px-2 py-0.5 text-[11px] font-medium text-brand-primary transition-colors hover:border-brand-primary/50 hover:underline"
                  title={safeWebUrl}
                >
                  <Globe className="h-2.5 w-2.5 shrink-0" />
                  <span className="truncate">{label}</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                </a>
              );
            }

            return (
              <button
                key={citeKey}
                type="button"
                onClick={() => {
                  if (
                    onJumpToReportSection &&
                    cite.source_type === "research_report" &&
                    cite.section_title
                  ) {
                    onJumpToReportSection(cite.section_title);
                  } else {
                    setExpanded(true);
                  }
                }}
                className="inline-flex max-w-[260px] cursor-pointer items-center gap-1 rounded-md border border-border-subtle bg-bg-surface px-2 py-0.5 text-[11px] font-medium text-fg-secondary transition-colors hover:border-brand-primary/40 hover:text-brand-primary"
                title={label}
              >
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-2.5 space-y-2">
          {citations.map((cite) => {
            const citeKey =
              cite.chunk_id ?? `${cite.source_type}-${cite.source_number}-${cite.url ?? cite.document_name}`;
            const isWeb = cite.source_type === "web_search";
            const safeWebUrl = isWeb && cite.url ? getSafeExternalUrl(cite.url) : null;
            const isReport =
              cite.source_type === "research_report" && Boolean(cite.research_report_id);
            const sectionSlug = cite.section_title
              ? makeHeadingSlug(cite.section_title)
              : "";
            const reportHref =
              isReport && cite.research_report_id
                ? `/reports/${cite.research_report_id}${sectionSlug ? `#${sectionSlug}` : ""}`
                : null;
            const docDownloadHref =
              !isReport && !isWeb && cite.document_id
                ? getDocumentDownloadUrl(cite.document_id)
                : null;

            return (
              <div
                key={citeKey}
                className="rounded-lg border border-border-subtle bg-bg-surface p-2.5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="inline-flex shrink-0 items-center rounded bg-brand-primary-light px-1.5 py-0.5 text-[11px] font-semibold text-brand-primary">
                      S{cite.source_number}
                    </span>
                    {isWeb ? (
                      <Globe className="h-3.5 w-3.5 shrink-0 text-brand-primary" />
                    ) : isReport ? (
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-brand-primary" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 shrink-0 text-brand-secondary" />
                    )}
                    {safeWebUrl ? (
                      <a
                        href={safeWebUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate font-semibold text-fg-primary hover:text-brand-primary hover:underline"
                      >
                        {cite.document_name}
                      </a>
                    ) : (
                      <span className="truncate font-semibold text-fg-primary">
                        {cite.document_name}
                      </span>
                    )}
                  </div>
                  {isWeb && safeWebUrl ? (
                    <span className="shrink-0 text-[11px] text-fg-secondary">
                      {getDomainLabel(safeWebUrl)}
                    </span>
                  ) : (
                    <span className="shrink-0 text-[11px] text-fg-secondary">
                      {t("matchScore", { score: Math.round(cite.similarity_score * 100) })}
                    </span>
                  )}
                </div>

                {!isWeb ? (
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-fg-secondary">
                    {cite.section_title ? (
                      <span>
                        {t("section")}: <strong className="text-fg-primary">{cite.section_title}</strong>
                      </span>
                    ) : null}
                    {cite.page_number != null ? (
                      <span>
                        {t("page", { page: cite.page_number })}
                      </span>
                    ) : null}
                    <span>{t("chunkRef", { index: cite.chunk_index + 1 })}</span>
                  </div>
                ) : null}

                <p className="mt-1.5 line-clamp-3 leading-relaxed text-fg-secondary">
                  {cite.excerpt}
                </p>

                {cite.original_citations && cite.original_citations.length > 0 ? (
                  <div className="mt-2 border-t border-border-subtle pt-1.5">
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-fg-secondary">
                      {t("originalSources")}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {cite.original_citations.map((orig, idx) => {
                        const safe = getSafeExternalUrl(orig.url);
                        if (!safe) return null;
                        return (
                          <a
                            key={`${citeKey}-orig-${idx}`}
                            href={safe}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1 rounded bg-bg-muted px-1.5 py-0.5 text-[11px] text-brand-primary hover:underline"
                          >
                            <span className="truncate">
                              [{orig.citation_id}] {orig.title}
                            </span>
                            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="mt-2 flex items-center gap-3">
                  {safeWebUrl ? (
                    <a
                      href={safeWebUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-primary hover:underline"
                    >
                      {t("openWebSource")}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}

                  {isReport && onJumpToReportSection && cite.section_title ? (
                    <button
                      type="button"
                      onClick={() => onJumpToReportSection(cite.section_title!)}
                      className="cursor-pointer text-[11px] font-medium text-brand-primary hover:underline"
                    >
                      {t("jumpToSection")}
                    </button>
                  ) : reportHref ? (
                    <Link
                      href={reportHref}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-primary hover:underline"
                    >
                      {t("openReport")}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : null}

                  {docDownloadHref ? (
                    <a
                      href={docDownloadHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "inline-flex items-center gap-1 text-[11px] font-medium text-brand-primary hover:underline",
                      )}
                    >
                      {t("openDocument")}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
//hhh
