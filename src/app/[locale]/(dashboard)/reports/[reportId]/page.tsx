"use client";

import { use } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useGetReportByIdQuery } from "@/services/api/reportsApi";
import { useGetSessionSourcesQuery } from "@/services/api/researchApi";
import { ReportViewer } from "@/components/reports/ReportViewer";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { extractApiErrorMessage } from "@/lib/utils";

export default function ReportDetailPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = use(params);
  const t = useTranslations("reports");
  const tErr = useTranslations("common.errors");
  const { data: report, isLoading, error } = useGetReportByIdQuery(reportId);
  const { data: sourcesData } = useGetSessionSourcesQuery(
    report?.research_session_id ?? "",
    { skip: !report?.research_session_id },
  );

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
          <AlertTriangle className="mx-auto h-10 w-10 text-semantic-error" />
          <h2 className="text-lg font-semibold text-fg-primary">
            {t("notFoundTitle")}
          </h2>
          <p className="text-sm text-fg-secondary">
            {extractApiErrorMessage(error, t("notFoundFallback"), tErr("network"))}
          </p>
          <Button asChild variant="outline">
            <Link href="/reports">
              <ArrowLeft className="h-4 w-4" />
              {t("backToSaved")}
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
      backHref="/reports"
      backLabel={t("backToSaved")}
    />
  );
}
