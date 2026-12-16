"use client";

import { useTranslations } from "next-intl";
import { BookOpenCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({ collapsed = false, className }: BrandLogoProps) {
  const t = useTranslations("common");

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-primary text-brand-primary-fg shadow-[var(--shadow-xs)]">
        <BookOpenCheck className="h-5 w-5" />
      </div>
      {!collapsed ? (
        <div className="min-w-0">
          <div className="truncate text-[15px] font-semibold leading-snug text-fg-primary">
            {t("brandName")}
          </div>
          <div className="truncate text-[11px] font-medium text-fg-secondary">
            {t("brandTagline")}
          </div>
        </div>
      ) : null}
    </div>
  );
}
