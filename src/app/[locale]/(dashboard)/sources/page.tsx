"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Calendar,
  ExternalLink,
  Eye,
  Globe,
  Search,
  Sparkles,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useListSourcesQuery } from "@/services/api/sourcesApi";
import type { SourceItem } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  extractApiErrorMessage,
  extractDomain,
  formatShortDate,
  getSafeExternalUrl,
} from "@/lib/utils";

export default function SourcesPage() {
  const locale = useLocale();
  const t = useTranslations("sources");
  const tErr = useTranslations("common.errors");
  const [search, setSearch] = useState("");
  const [selectedSource, setSelectedSource] = useState<SourceItem | null>(null);

  const { data, isLoading, error } = useListSourcesQuery({
    search: search.trim() || undefined,
    limit: 100,
  });

  const sources = data?.sources ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg-primary">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-fg-secondary">{t("subtitle")}</p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="pl-9"
            aria-label={t("searchAria")}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-6 text-sm text-semantic-error">
            {extractApiErrorMessage(error, t("loadErrorFallback"), tErr("network"))}
          </CardContent>
        </Card>
      ) : sources.length === 0 ? (
        <EmptyState
          icon={Globe}
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Button asChild size="sm">
              <Link href="/research/new">
                <Sparkles className="h-4 w-4" />
                {t("startResearch")}
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sources.map((src) => {
            const safeUrl = getSafeExternalUrl(src.url);
            const domain = extractDomain(src.url);
            return (
              <Card key={src.id} className="flex flex-col justify-between">
                <CardContent className="space-y-3.5 p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{domain}</Badge>
                        {src.source_score !== null ? (
                          <Badge variant="accent">
                            {t("relevance", {
                              score: Math.round(src.source_score * 100),
                            })}
                          </Badge>
                        ) : null}
                      </div>
                      <h3 className="line-clamp-2 text-base font-semibold text-fg-primary">
                        {src.title}
                      </h3>
                    </div>
                  </div>

                  {src.snippet ? (
                    <p className="line-clamp-3 text-xs leading-relaxed text-fg-secondary">
                      {src.snippet}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-fg-secondary">
                    {src.session_topic ? (
                      <Link
                        href={`/research/${src.research_session_id}`}
                        className="font-medium text-brand-primary hover:underline"
                      >
                        {t("sessionPrefix", { topic: src.session_topic })}
                      </Link>
                    ) : null}
                    {src.publication_date ? (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {src.publication_date}
                      </span>
                    ) : (
                      <span>
                        {t("addedDate", {
                          date: formatShortDate(src.created_at, locale),
                        })}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
                    <span className="max-w-[230px] truncate text-[11px] text-fg-disabled">
                      {src.url}
                    </span>
                    <div className="flex items-center gap-2">
                      {src.extracted_content ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedSource(src)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {t("extractedText")}
                        </Button>
                      ) : null}
                      {safeUrl ? (
                        <Button variant="soft" size="sm" asChild>
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {t("openSite")}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Extracted Content Viewer Modal */}
      <Dialog
        open={Boolean(selectedSource)}
        onOpenChange={(open) => {
          if (!open) setSelectedSource(null);
        }}
      >
        <DialogContent className="max-h-[82vh] max-w-2xl overflow-hidden">
          <DialogHeader>
            <DialogTitle className="pr-6">{selectedSource?.title}</DialogTitle>
            <DialogDescription>
              {selectedSource ? extractDomain(selectedSource.url) : ""}
              {selectedSource?.publication_date
                ? ` · ${t("publishedDate", { date: selectedSource.publication_date })}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[55vh] overflow-y-auto whitespace-pre-wrap rounded-lg border border-border-subtle bg-bg-app p-5 text-sm leading-relaxed text-fg-primary">
            {selectedSource?.extracted_content || t("noExtractedText")}
          </div>
          {selectedSource && getSafeExternalUrl(selectedSource.url) ? (
            <div className="flex justify-end">
              <Button size="sm" asChild>
                <a
                  href={getSafeExternalUrl(selectedSource.url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("visitOriginal")}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
