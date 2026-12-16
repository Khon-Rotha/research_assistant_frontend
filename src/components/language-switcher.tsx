"use client";

import { useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, Globe } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import {
  applyDocumentLocale,
  persistLocaleCookie,
  type AppLocale,
} from "@/i18n/routing";
import { authApi, useUpdateProfileMutation } from "@/services/api/authApi";
import { useAppSelector } from "@/hooks/useAppStore";
import { cn } from "@/lib/utils";

const LANGUAGE_OPTIONS: ReadonlyArray<{
  locale: AppLocale;
  flag: string;
  label: string;
  shortLabel: string;
}> = [
  { locale: "en", flag: "🇬🇧", label: "English", shortLabel: "EN" },
  { locale: "km", flag: "🇰🇭", label: "ភាសាខ្មែរ", shortLabel: "ខ្មែរ" },
];

interface LanguageSwitcherProps {
  className?: string;
  compact?: boolean;
  onLanguageChanged?: (nextLocale: AppLocale) => void;
}

export function LanguageSwitcher({
  className,
  compact = false,
  onLanguageChanged,
}: LanguageSwitcherProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [updateProfile] = useUpdateProfileMutation();

  // Check if user is already authenticated in RTK Query cache without triggering a 401 on public pages
  const currentUser = useAppSelector(
    (state) => authApi.endpoints.getCurrentUser.select(undefined)(state).data,
  );

  const activeOption =
    LANGUAGE_OPTIONS.find((opt) => opt.locale === locale) ?? LANGUAGE_OPTIONS[0];

  const handleSelectLocale = (nextLocale: AppLocale) => {
    if (nextLocale === locale) return;

    // 1. Persist anonymous & immediate cookie preference
    persistLocaleCookie(nextLocale);

    // 2. Immediately update html lang + font class so transition feels instant
    applyDocumentLocale(nextLocale);

    // 3. Persist to authenticated user profile in background when signed in
    if (currentUser && currentUser.preferred_language !== nextLocale) {
      void updateProfile({ preferred_language: nextLocale });
    }

    onLanguageChanged?.(nextLocale);

    // 4. Preserve current route and query string without full page reload
    const queryStr = searchParams.toString();
    const targetHref = queryStr ? `${pathname}?${queryStr}` : pathname;

    startTransition(() => {
      router.replace(targetHref, { locale: nextLocale });
    });
  };

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          disabled={isPending}
          aria-label={t("selectLanguage")}
          data-testid="language-switcher"
          className={cn(
            "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-surface px-2.5 text-sm font-medium text-fg-primary transition-colors hover:bg-bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 disabled:opacity-60",
            className,
          )}
        >
          <span aria-hidden="true" className="text-base leading-none">
            {activeOption.flag}
          </span>
          <span className={cn("truncate", compact ? "hidden sm:inline" : "inline")}>
            {compact ? activeOption.shortLabel : activeOption.label}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-fg-secondary" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-[172px] rounded-xl border border-border-subtle bg-bg-surface p-1.5 shadow-[var(--shadow-md)]"
        >
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-fg-secondary">
            <Globe className="h-3.5 w-3.5 text-brand-primary" />
            <span>{t("language")}</span>
          </div>
          {LANGUAGE_OPTIONS.map((opt) => {
            const isSelected = opt.locale === locale;
            return (
              <DropdownMenu.Item
                key={opt.locale}
                onSelect={() => handleSelectLocale(opt.locale)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none transition-colors",
                  opt.locale === "km" ? "font-km" : "font-en",
                  isSelected
                    ? "bg-brand-primary-light/60 font-semibold text-brand-primary"
                    : "text-fg-primary hover:bg-bg-muted focus:bg-bg-muted",
                )}
              >
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="text-base leading-none">
                    {opt.flag}
                  </span>
                  <span>{opt.label}</span>
                </span>
                {isSelected ? (
                  <Check className="h-4 w-4 shrink-0 text-brand-primary" />
                ) : null}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
