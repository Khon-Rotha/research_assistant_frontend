"use client";

import { use } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  useGetSessionReportQuery,
  useGetSessionSourcesQuery,
} from "@/services/api/researchApi";
import { ReportViewer } from "@/components/reports/ReportViewer";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { extractApiErrorMessage } from "@/lib/utils";

export default function SessionReportPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = use(params);
  const t = useTranslations("research.sessionReport");
  const tErr = useTranslations("common.errors");
  const {
    data: report,
    isLoading,
    error,
  } = useGetSessionReportQuery(sessionId);
  const { data: sourcesData } = useGetSessionSourcesQuery(sessionId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-[520px] w-full" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="space-y-4 p-6 text-center sm:p-8">
          <AlertTriangle className="mx-auto h-10 w-10 text-brand-accent" />
          <h2 className="text-lg font-semibold text-fg-primary">
            {t("notAvailableTitle")}
          </h2>
          <p className="text-sm text-fg-secondary">
            {extractApiErrorMessage(error, t("notAvailableFallback"), tErr("network"))}
          </p>
          <Button asChild variant="outline">
            <Link href={`/research/${sessionId}`}>
              <ArrowLeft className="h-4 w-4" />
              {t("viewProgress")}
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <ReportViewer
      report={report}
      sources={sourcesData?.sources ?? []}
      backHref={`/research/${sessionId}`}
      backLabel={t("backToSession")}
    />
  );
}
