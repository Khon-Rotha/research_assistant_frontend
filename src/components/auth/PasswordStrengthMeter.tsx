"use client";

import { useTranslations } from "next-intl";
import { Check, Circle } from "lucide-react";
import { evaluatePasswordStrength } from "@/lib/authValidation";
import { cn } from "@/lib/utils";

const SEGMENT_COLORS: Record<number, string> = {
  1: "bg-semantic-error",
  2: "bg-brand-accent",
  3: "bg-brand-secondary",
  4: "bg-brand-primary",
};

const LABEL_COLORS: Record<number, string> = {
  0: "text-fg-secondary",
  1: "text-semantic-error",
  2: "text-semantic-warning",
  3: "text-brand-secondary",
  4: "text-brand-primary",
};

export function PasswordStrengthMeter({ password }: { password: string }) {
  const t = useTranslations("auth.strength");
  const { score, labelKey, checks } = evaluatePasswordStrength(password);

  if (!password) return null;

  const requirements = [
    { key: "length", label: t("reqLength"), met: checks.length },
    { key: "upper", label: t("reqUpper"), met: checks.upper },
    { key: "lower", label: t("reqLower"), met: checks.lower },
    { key: "number", label: t("reqNumber"), met: checks.number },
    { key: "special", label: t("reqSpecial"), met: checks.special },
  ];

  return (
    <div className="space-y-2.5 rounded-lg border border-border-subtle bg-bg-app p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-fg-secondary">{t("label")}</span>
        <span className={cn("font-semibold", LABEL_COLORS[score])}>{t(labelKey)}</span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={cn(
              "h-1.5 rounded-full transition-colors duration-200",
              step <= score ? SEGMENT_COLORS[score] : "bg-border-subtle",
            )}
          />
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 pt-0.5 text-xs">
        {requirements.map((req) => (
          <li
            key={req.key}
            className={cn(
              "flex items-center gap-1.5",
              req.met ? "text-brand-primary" : "text-fg-secondary",
            )}
          >
            {req.met ? (
              <Check className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Circle className="h-3 w-3 shrink-0 opacity-45" />
            )}
            <span>{req.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
