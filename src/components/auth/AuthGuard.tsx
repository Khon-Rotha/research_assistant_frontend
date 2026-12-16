"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useGetCurrentUserQuery } from "@/services/api/authApi";
import { BrandLogo } from "@/components/layout/BrandLogo";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const pathname = usePathname();
  const { data: user, isLoading, isError, isUninitialized } = useGetCurrentUserQuery();

  useEffect(() => {
    if (!isLoading && !isUninitialized && (isError || !user)) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    }
  }, [isLoading, isUninitialized, isError, user, pathname, router]);

  if (isLoading || isUninitialized || isError || !user) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg-app px-4"
        role="status"
        aria-live="polite"
      >
        <BrandLogo />
        <div className="flex items-center gap-2.5 rounded-full border border-border-subtle bg-bg-surface px-4 py-2 text-sm text-fg-secondary shadow-[var(--shadow-xs)]">
          <Loader2 className="h-4 w-4 animate-spin text-brand-primary" />
          <span>{t("verifyingSession")}</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
