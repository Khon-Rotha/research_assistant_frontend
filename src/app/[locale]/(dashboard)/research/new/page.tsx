"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import * as Switch from "@radix-ui/react-switch";
import { toast } from "sonner";
import {
  CheckCircle2,
  Compass,
  FileDown,
  Languages,
  Loader2,
  Play,
  Search,
  Sparkles,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { useAppSelector } from "@/hooks/useAppStore";
import {
  useCreateResearchPlanMutation,
  useRunResearchMutation,
} from "@/services/api/researchApi";
import type { ReportLanguageOption, ResearchPlan } from "@/types/api";
import type { ResearchDepth } from "@/store/slices/uiSlice";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn, detectTextLanguageClient, extractApiErrorMessage } from "@/lib/utils";

const DEPTH_OPTIONS: ReadonlyArray<{
  value: ResearchDepth;
  sources: number;
}> = [
  { value: "quick", sources: 3 },
  { value: "standard", sources: 5 },
  { value: "comprehensive", sources: 10 },
];

const REPORT_LANG_OPTIONS: ReadonlyArray<{
  value: ReportLanguageOption;
  badge: string;
}> = [
  { value: "auto", badge: "AUTO" },
  { value: "en", badge: "🇬🇧 EN" },
  { value: "km", badge: "🇰🇭 ខ្មែរ" },
];

type ResearchFormValues = {
  topic: string;
  objective?: string;
  depth: ResearchDepth;
  maxSources: number;
  reportLanguage: ReportLanguageOption;
  generatePdf: boolean;
};

function NewResearchWorkspace() {
  const t = useTranslations("research.new");
  const tCommon = useTranslations("common");
  const tErr = useTranslations("common.errors");
  const router = useRouter();
  const searchParams = useSearchParams();
  const preferences = useAppSelector((s) => s.ui.preferences);

  const [previewPlan, setPreviewPlan] = useState<ResearchPlan | null>(null);

  const [createPlan, { isLoading: isPlanning }] = useCreateResearchPlanMutation();
  const [runResearch, { isLoading: isSubmitting }] = useRunResearchMutation();

  const initialTopic = searchParams.get("topic") ?? "";

  const schema = useMemo(
    () =>
      z.object({
        topic: z
          .string()
          .trim()
          .min(3, t("validation.topicMin"))
          .max(500, t("validation.topicMax")),
        objective: z
          .string()
          .trim()
          .max(1000, t("validation.objectiveMax"))
          .optional(),
        depth: z.enum(["quick", "standard", "comprehensive"]),
        maxSources: z.coerce
          .number()
          .int(t("validation.maxSourcesInt"))
          .min(1, t("validation.maxSourcesMin"))
          .max(25, t("validation.maxSourcesMax")),
        reportLanguage: z.enum(["auto", "en", "km"]),
        generatePdf: z.boolean(),
      }),
    [t],
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    trigger,
    formState: { errors },
  } = useForm<ResearchFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      topic: initialTopic,
      objective: "",
      depth: preferences.defaultDepth,
      maxSources: preferences.defaultMaxSources,
      reportLanguage: preferences.defaultReportLanguage ?? "auto",
      generatePdf: preferences.generatePdfByDefault,
    },
  });

  useEffect(() => {
    const topicParam = searchParams.get("topic");
    if (topicParam) {
      setValue("topic", topicParam, { shouldValidate: true });
    }
    const depthParam = searchParams.get("depth");
    if (
      depthParam === "quick" ||
      depthParam === "standard" ||
      depthParam === "comprehensive"
    ) {
      setValue("depth", depthParam);
    }
    const maxSourcesParam = searchParams.get("max_sources");
    if (maxSourcesParam) {
      const parsed = Number(maxSourcesParam);
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 25) {
        setValue("maxSources", parsed, { shouldValidate: true });
      }
    }
  }, [searchParams, setValue]);

  const selectedDepth = useWatch({ control, name: "depth" });
  const selectedReportLang = useWatch({ control, name: "reportLanguage" });
  const watchedTopic = useWatch({ control, name: "topic", defaultValue: initialTopic });

  const detectedTopicLang = useMemo(
    () => (watchedTopic?.trim() ? detectTextLanguageClient(watchedTopic) : null),
    [watchedTopic],
  );

  const handleDepthSelect = (depth: ResearchDepth, sources: number) => {
    setValue("depth", depth);
    setValue("maxSources", sources, { shouldValidate: true });
  };

  const handlePreviewPlan = async () => {
    const valid = await trigger("topic");
    if (!valid) return;

    try {
      const currentTopic = getValues("topic").trim();
      const reportLang = getValues("reportLanguage");
      const result = await createPlan({
        topic: currentTopic,
        report_language: reportLang,
      }).unwrap();
      setPreviewPlan(result.plan);
      toast.success(t("planSuccessToast"));
    } catch (err) {
      toast.error(extractApiErrorMessage(err, t("planErrorFallback"), tErr("network")));
    }
  };

  const onSubmit = async (values: ResearchFormValues) => {
    try {
      const response = await runResearch({
        topic: values.topic,
        objective: values.objective || undefined,
        max_sources: values.maxSources,
        generate_pdf: values.generatePdf,
        generate_docx: true,
        report_language: values.reportLanguage,
      }).unwrap();

      toast.success(t("runSuccessToast"));
      router.push(`/research/${response.session_id}`);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, t("runErrorFallback"), tErr("network")));
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-fg-primary">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-fg-secondary">{t("subtitle")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("briefTitle")}</CardTitle>
          <CardDescription>{t("briefDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
            {/* Prominent Topic Input */}
            <div className="space-y-2">
              <label
                htmlFor="topic"
                className="block text-sm font-medium text-fg-primary"
              >
                {t("topicLabel")} <span className="text-semantic-error">*</span>
              </label>
              <Input
                id="topic"
                placeholder={t("topicPlaceholder")}
                className="h-12 text-base"
                aria-invalid={Boolean(errors.topic)}
                {...register("topic")}
              />
              {errors.topic ? (
                <p className="text-xs font-medium text-semantic-error">
                  {errors.topic.message}
                </p>
              ) : (
                <p className="text-xs text-fg-secondary">{t("topicHint")}</p>
              )}
            </div>

            {/* Optional Objective / Instructions */}
            <div className="space-y-2">
              <label
                htmlFor="objective"
                className="block text-sm font-medium text-fg-primary"
              >
                {t("objectiveLabel")}{" "}
                <span className="font-normal text-fg-secondary">{t("optional")}</span>
              </label>
              <Textarea
                id="objective"
                rows={3}
                placeholder={t("objectivePlaceholder")}
                aria-invalid={Boolean(errors.objective)}
                {...register("objective")}
              />
              {errors.objective ? (
                <p className="text-xs font-medium text-semantic-error">
                  {errors.objective.message}
                </p>
              ) : null}
            </div>

            {/* Report Output Language Selector */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-medium text-fg-primary">
                  <Languages className="h-4 w-4 text-brand-primary" />
                  {t("reportLanguageLabel")}
                </span>
                {selectedReportLang === "auto" && detectedTopicLang ? (
                  <Badge variant="secondary" className="text-[11px]">
                    {t("detectedPreview", {
                      lang:
                        detectedTopicLang === "km"
                          ? tCommon("reportLanguage.km")
                          : tCommon("reportLanguage.en"),
                    })}
                  </Badge>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {REPORT_LANG_OPTIONS.map((opt) => {
                  const selected = selectedReportLang === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setValue("reportLanguage", opt.value)}
                      className={cn(
                        "cursor-pointer rounded-xl border p-3.5 text-left transition-all",
                        selected
                          ? "border-brand-primary bg-brand-primary-light/50 ring-1 ring-brand-primary"
                          : "border-border-subtle bg-bg-app hover:border-brand-primary/40 hover:bg-bg-surface",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-fg-primary">
                          {tCommon(`reportLanguage.${opt.value}`)}
                        </span>
                        <Badge variant={selected ? "primary" : "outline"} className="shrink-0 text-[10px]">
                          {opt.badge}
                        </Badge>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-fg-secondary">{t("reportLanguageHint")}</p>
            </div>

            {/* Research Depth Selection */}
            <div className="space-y-2.5">
              <span className="block text-sm font-medium text-fg-primary">
                {t("depthLabel")}
              </span>
              <div className="grid gap-3 sm:grid-cols-3">
                {DEPTH_OPTIONS.map((option) => {
                  const selected = selectedDepth === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleDepthSelect(option.value, option.sources)}
                      className={cn(
                        "cursor-pointer rounded-xl border p-4 text-left transition-all",
                        selected
                          ? "border-brand-primary bg-brand-primary-light/50 ring-1 ring-brand-primary"
                          : "border-border-subtle bg-bg-app hover:border-brand-primary/40 hover:bg-bg-surface",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-fg-primary">
                          {t(`depths.${option.value}.label`)}
                        </span>
                        <Badge variant={selected ? "primary" : "outline"} className="shrink-0">
                          {t("depthSourcesBadge", { count: option.sources })}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-fg-secondary">
                        {t(`depths.${option.value}.summary`)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Max Sources + PDF Toggle */}
            <div className="grid gap-5 rounded-xl border border-border-subtle bg-bg-app p-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="maxSources"
                  className="block text-sm font-medium text-fg-primary"
                >
                  {t("maxSourcesLabel")}
                </label>
                <Input
                  id="maxSources"
                  type="number"
                  min={1}
                  max={25}
                  className="max-w-[140px]"
                  aria-invalid={Boolean(errors.maxSources)}
                  {...register("maxSources")}
                />
                {errors.maxSources ? (
                  <p className="text-xs font-medium text-semantic-error">
                    {errors.maxSources.message}
                  </p>
                ) : (
                  <p className="text-xs text-fg-secondary">{t("maxSourcesHint")}</p>
                )}
              </div>

              <div className="flex items-start justify-between gap-4 sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-medium text-fg-primary">
                    <FileDown className="h-4 w-4 text-brand-secondary" />
                    {t("generatePdfTitle")}
                  </div>
                  <p className="text-xs text-fg-secondary">{t("generatePdfDesc")}</p>
                </div>
                <Controller
                  control={control}
                  name="generatePdf"
                  render={({ field }) => (
                    <Switch.Root
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      aria-label={t("generatePdfAria")}
                      className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full bg-border-subtle transition-colors data-[state=checked]:bg-brand-primary"
                    >
                      <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow-xs transition-transform data-[state=checked]:translate-x-[22px]" />
                    </Switch.Root>
                  )}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse gap-3 border-t border-border-subtle pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => void handlePreviewPlan()}
                disabled={isPlanning || isSubmitting}
              >
                {isPlanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("generatingPlan")}
                  </>
                ) : (
                  <>
                    <Compass className="h-4 w-4" />
                    {t("previewPlan")}
                  </>
                )}
              </Button>

              <Button type="submit" size="lg" disabled={isSubmitting || isPlanning}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("startingResearch")}
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    {t("startResearch")}
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Optional Live Plan Preview */}
      {previewPlan ? (
        <Card className="border-brand-primary/35">
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-primary" />
                <CardTitle>{t("preview.title")}</CardTitle>
              </div>
              <Badge variant="primary">{t("preview.validatedBadge")}</Badge>
            </div>
            <CardDescription>{previewPlan.objective}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div>
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-fg-secondary">
                <CheckCircle2 className="h-3.5 w-3.5 text-brand-primary" />
                {t("preview.questions")}
              </h4>
              <ol className="space-y-2 text-sm text-fg-primary">
                {previewPlan.research_questions.map((q, idx) => (
                  <li key={q} className="flex gap-2">
                    <span className="font-semibold text-brand-primary">{idx + 1}.</span>
                    <span>{q}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-5">
              <div>
                <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-fg-secondary">
                  <Search className="h-3.5 w-3.5 text-brand-secondary" />
                  {t("preview.queries")}
                </h4>
                <div className="flex flex-wrap gap-2">
                  {previewPlan.search_queries.map((query) => (
                    <Badge key={query} variant="secondary" className="rounded-md py-1">
                      {query}
                    </Badge>
                  ))}
                </div>
              </div>

              {previewPlan.expected_report_sections.length > 0 ? (
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-secondary">
                    {t("preview.sections")}
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {previewPlan.expected_report_sections.map((section) => (
                      <Badge key={section} variant="outline">
                        {section}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export default function NewResearchPage() {
  const t = useTranslations("research.new");
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl py-8 text-sm text-fg-secondary">
          {t("loading")}
        </div>
      }
    >
      <NewResearchWorkspace />
    </Suspense>
  );
}
