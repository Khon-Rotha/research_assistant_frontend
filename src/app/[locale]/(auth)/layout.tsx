"use client";

import { Suspense } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useTranslations } from "next-intl";
import { ArrowLeft, Moon, ShieldCheck, Sun } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const tCommon = useTranslations("common");
  const tAuth = useTranslations("auth");

  return (
    <div className="relative flex min-h-screen flex-col bg-bg-app">
      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(var(--border-subtle)_1px,transparent_1px)] [background-size:24px_24px] opacity-60"
      />

      {/* Minimal top header */}
      <header className="relative z-10 flex h-16 items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface/90 px-4 backdrop-blur-sm sm:px-8">
        <Link href="/" className="min-w-0 transition-opacity hover:opacity-90">
          <BrandLogo />
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-fg-secondary transition-colors hover:bg-bg-muted hover:text-fg-primary sm:px-3"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">{tCommon("backToHome")}</span>
          </Link>
          <Suspense fallback={<div className="h-9 w-16 rounded-lg border border-border-subtle" />}>
            <LanguageSwitcher compact />
          </Suspense>
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label={tCommon("toggleTheme")}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-bg-surface text-fg-secondary transition-colors hover:bg-bg-muted hover:text-fg-primary"
          >
            <Sun className="hidden h-4 w-4 dark:block" />
            <Moon className="block h-4 w-4 dark:hidden" />
          </button>
        </div>
      </header>

      {/* Main centered auth card area */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        <div className="w-full max-w-md">{children}</div>
      </main>

      {/* Security footer */}
      <footer className="relative z-10 border-t border-border-subtle bg-bg-surface/80 px-4 py-4 text-center text-xs text-fg-secondary">
        <div className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-brand-primary" />
          <span>{tAuth("securityFooter")}</span>
        </div>
      </footer>
    </div>
  );
}
