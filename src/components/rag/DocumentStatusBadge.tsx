"use client";

import { useTranslations } from "next-intl";
import { AlertCircle, CheckCircle2, Loader2, Upload } from "lucide-react";
import type { DocumentStatus } from "@/types/api";
import { cn } from "@/lib/utils";

interface DocumentStatusBadgeProps {
  status: DocumentStatus;
  className?: string;
}

const STATUS_STYLES: Record<DocumentStatus, string> = {
  uploading: "border-brand-primary/30 bg-brand-primary-light text-brand-primary",
  processing: "border-brand-secondary/30 bg-brand-secondary/10 text-brand-secondary",
  indexing: "border-brand-accent/30 bg-brand-accent/10 text-brand-accent",
  ready: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  failed: "border-semantic-error/30 bg-semantic-error/10 text-semantic-error",
};

export function DocumentStatusBadge({ status, className }: DocumentStatusBadgeProps) {
  const t = useTranslations("rag.docStatus");

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        STATUS_STYLES[status],
        className,
      )}
    >
      {status === "uploading" ? <Upload className="h-3 w-3 animate-pulse" /> : null}
      {status === "processing" || status === "indexing" ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : null}
      {status === "ready" ? <CheckCircle2 className="h-3 w-3" /> : null}
      {status === "failed" ? <AlertCircle className="h-3 w-3" /> : null}
      <span>{t(status)}</span>
    </span>
  );
}
