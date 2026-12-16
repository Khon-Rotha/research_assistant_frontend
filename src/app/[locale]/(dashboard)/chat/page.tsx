"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { RagChatWorkspace } from "@/components/rag/RagChatWorkspace";
import { Skeleton } from "@/components/ui/skeleton";

function ChatPageInner() {
  const searchParams = useSearchParams();
  const t = useTranslations("rag.chat");

  const sourcesParam = searchParams.get("sources") ?? "";
  const reportParam = searchParams.get("report") ?? undefined;
  const sessionParam = searchParams.get("session") ?? null;

  const initialSourceIds = useMemo(
    () =>
      sourcesParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [sourcesParam],
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-fg-primary">
          {t("pageTitle")}
        </h1>
        <p className="mt-1 text-sm text-fg-secondary">{t("pageSubtitle")}</p>
      </div>

      <RagChatWorkspace
        fixedReportId={reportParam}
        initialSourceIds={initialSourceIds}
        initialSessionId={sessionParam}
      />
    </div>
  );
}

export default function KnowledgeChatPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-[520px] w-full rounded-xl" />
        </div>
      }
    >
      <ChatPageInner />
    </Suspense>
  );
}
