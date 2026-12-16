"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Brain, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReasoningPanelProps {
  reasoning: string;
  isStreaming?: boolean;
  defaultExpanded?: boolean;
}

export function ReasoningPanel({
  reasoning,
  isStreaming = false,
  defaultExpanded = true,
}: ReasoningPanelProps) {
  const t = useTranslations("rag.chat");
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (!reasoning.trim()) return null;

  return (
    <div
      className={cn(
        "mb-3 overflow-hidden rounded-xl border border-amber-500/35 border-l-4 border-l-amber-500",
        "bg-amber-50/75 dark:bg-amber-950/25",
      )}
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-amber-500/10"
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold tracking-wide text-amber-800 dark:text-amber-300">
            <Brain className="h-3.5 w-3.5" />
            {t("reasoningLabel")}
          </span>
          {isStreaming ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
              <Loader2 className="h-3 w-3 animate-spin" />
              {t("thinkingNow")}
            </span>
          ) : null}
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800/80 dark:text-amber-300/80">
          {expanded ? t("hideReasoning") : t("showReasoning")}
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </span>
      </button>

      {expanded ? (
        <div className="max-h-56 overflow-y-auto border-t border-amber-500/20 px-3.5 py-2.5 text-xs leading-relaxed text-fg-secondary whitespace-pre-wrap">
          {reasoning}
          {isStreaming ? (
            <span
              aria-hidden="true"
              className="ml-1 inline-block h-3.5 w-1 animate-pulse rounded-xs bg-amber-500 align-middle"
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
