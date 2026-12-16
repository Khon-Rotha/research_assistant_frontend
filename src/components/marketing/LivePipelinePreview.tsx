"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, FileText, Globe, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const STAGE_KEYS = ["plan", "search", "extract", "report"] as const;

export function LivePipelinePreview() {
  const t = useTranslations("landing.pipeline");
  // 0..3 = active stage index, 4 = all stages completed
  const [step, setStep] = useState(4);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (paused) return;

    const timer = window.setInterval(() => {
      setStep((prev) => (prev >= STAGE_KEYS.length ? 0 : prev + 1));
    }, 1800);

    return () => window.clearInterval(timer);
  }, [paused]);

  const progressPct =
    step >= STAGE_KEYS.length
      ? 100
      : Math.round(((step + 0.65) / STAGE_KEYS.length) * 100);

  return (
    <Card
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="overflow-hidden border-border-subtle shadow-[var(--shadow-md)] transition-shadow duration-300 hover:shadow-lg"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-bg-muted/60 px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-fg-primary">
          <FileText className="h-4 w-4 shrink-0 text-brand-primary" />
          <span className="truncate">{t("header")}</span>
        </div>
        <Badge
          variant={step >= STAGE_KEYS.length ? "success" : "secondary"}
          className="shrink-0"
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              step >= STAGE_KEYS.length
                ? "bg-semantic-success"
                : "animate-pulse bg-brand-secondary",
            )}
          />
          {step >= STAGE_KEYS.length ? t("badgeReady") : t("badgeRunning")}
        </Badge>
      </div>

      {/* Live sweeping progress indicator */}
      <div className="h-1 w-full bg-bg-muted">
        <div
          className="h-full bg-brand-primary transition-all duration-700 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="rounded-lg border border-border-subtle bg-bg-app p-4">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-fg-secondary">
            <span>{t("exampleLabel")}</span>
            <span className="font-semibold text-brand-primary">{progressPct}%</span>
          </div>
          <div className="mt-1 text-sm font-semibold text-fg-primary">
            {t("exampleTopic")}
          </div>
        </div>

        <div className="space-y-2.5">
          {STAGE_KEYS.map((key, idx) => {
            const isDone = idx < step;
            const isActive = idx === step;

            return (
              <button
                key={key}
                type="button"
                onClick={() => setStep(idx)}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-all duration-300",
                  isActive
                    ? "scale-[1.01] border-brand-secondary/50 bg-brand-secondary-light/35 shadow-[var(--shadow-xs)]"
                    : isDone
                      ? "border-brand-primary/25 bg-bg-surface"
                      : "border-border-subtle bg-bg-app/60 opacity-75 hover:opacity-100",
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {isActive ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-secondary" />
                  ) : (
                    <CheckCircle2
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors duration-300",
                        isDone ? "text-brand-primary" : "text-fg-disabled",
                      )}
                    />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-fg-primary">
                      {t(`stages.${key}.title`)}
                    </div>
                    <div className="text-xs text-fg-secondary">
                      {t(`stages.${key}.meta`)}
                    </div>
                  </div>
                </div>
                <Badge
                  variant={isActive ? "secondary" : isDone ? "primary" : "outline"}
                  className="shrink-0"
                >
                  {isActive
                    ? t(`stages.${key}.active`)
                    : isDone
                      ? t(`stages.${key}.done`)
                      : t("queued")}
                </Badge>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-brand-accent-light px-4 py-3 text-xs font-medium text-brand-accent-fg">
          <span>{t("footerNote")}</span>
          <Globe className="h-4 w-4 shrink-0 text-brand-accent-hover" />
        </div>
      </CardContent>
    </Card>
  );
}
