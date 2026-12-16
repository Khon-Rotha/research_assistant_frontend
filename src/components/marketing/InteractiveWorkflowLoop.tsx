"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const PHASE_KEYS = ["plan", "act", "observe", "evaluate", "report"] as const;

export function InteractiveWorkflowLoop() {
  const t = useTranslations("landing.workflow");
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (paused) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PHASE_KEYS.length);
    }, 2400);

    return () => window.clearInterval(timer);
  }, [paused]);

  const activeKey = PHASE_KEYS[activeIndex];

  return (
    <div
      className="mt-8 space-y-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="grid gap-3 sm:grid-cols-5">
        {PHASE_KEYS.map((key, idx) => {
          const isActive = idx === activeIndex;
          const isPassed = idx < activeIndex;

          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={cn(
                "group relative flex cursor-pointer flex-col justify-between rounded-xl border p-4 text-left transition-all duration-300",
                isActive
                  ? "-translate-y-0.5 border-brand-primary bg-brand-primary-light/45 shadow-[var(--shadow-sm)] ring-1 ring-brand-primary/30"
                  : isPassed
                    ? "border-brand-primary/30 bg-bg-surface"
                    : "border-border-subtle bg-bg-app hover:border-brand-primary/40 hover:bg-bg-surface",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-xs font-bold tracking-wide transition-colors",
                    isActive ? "text-brand-primary" : "text-fg-primary",
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full transition-all",
                      isActive
                        ? "scale-110 bg-brand-primary ring-4 ring-brand-primary/20"
                        : isPassed
                          ? "bg-brand-secondary"
                          : "bg-border-subtle",
                    )}
                  />
                  {t(`phases.${key}.label`)}
                </span>
                <span className="text-xs font-medium text-fg-disabled">
                  0{idx + 1}
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-fg-secondary">
                {t(`phases.${key}.detail`)}
              </p>

              {idx < PHASE_KEYS.length - 1 ? (
                <ArrowRight
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute -right-2.5 top-1/2 z-10 hidden h-4 w-4 -translate-y-1/2 rounded-full bg-bg-surface p-0.5 transition-colors sm:block",
                    isActive || isPassed ? "text-brand-primary" : "text-fg-disabled",
                  )}
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Live phase explanation bar */}
      <div className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-bg-app px-5 py-3.5 text-xs sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <span className="shrink-0 rounded-md bg-brand-primary px-2 py-0.5 font-semibold text-brand-primary-fg">
            {t(`phases.${activeKey}.label`)}
          </span>
          <span className="leading-relaxed text-fg-primary">
            {t(`phases.${activeKey}.summary`)}
          </span>
        </div>
        <span className="shrink-0 text-[11px] font-medium text-fg-secondary">
          {t("clickHint")}
        </span>
      </div>
    </div>
  );
}
