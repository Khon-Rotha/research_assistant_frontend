"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useLocale, useTranslations } from "next-intl";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import * as Switch from "@radix-ui/react-switch";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Languages,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Save,
  Server,
  Sun,
  User,
  XCircle,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
  applyDocumentLocale,
  persistLocaleCookie,
  type AppLocale,
} from "@/i18n/routing";
import { useAppDispatch, useAppSelector } from "@/hooks/useAppStore";
import {
  resetPreferences,
  updatePreferences,
  type DefaultReportLanguage,
  type ResearchDepth,
} from "@/store/slices/uiSlice";
import { useUpdateProfileMutation } from "@/services/api/authApi";
import {
  useGetHealthQuery,
  useGetOllamaHealthQuery,
  useGetSearchHealthQuery,
} from "@/services/api/healthApi";
import { API_BASE_URL } from "@/services/api/baseApi";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";

type SettingsFormValues = {
  displayName: string;
  email: string;
  role: string;
  defaultDepth: ResearchDepth;
  defaultMaxSources: number;
  defaultReportLanguage: DefaultReportLanguage;
  generatePdfByDefault: boolean;
  notificationsEnabled: boolean;
};

export default function SettingsPage() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("settings");
  const tCommon = useTranslations("common");
  const tDepths = useTranslations("research.new.depths");
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const dispatch = useAppDispatch();
  const preferences = useAppSelector((s) => s.ui.preferences);
  const { theme, setTheme } = useTheme();
  const [resetOpen, setResetOpen] = useState(false);
  const [updateProfile] = useUpdateProfileMutation();

  const {
    data: apiHealth,
    isError: apiError,
    refetch: refetchApi,
  } = useGetHealthQuery();
  const {
    data: ollamaHealth,
    isError: ollamaError,
    refetch: refetchOllama,
  } = useGetOllamaHealthQuery();
  const {
    data: searchHealth,
    isError: searchError,
    refetch: refetchSearch,
  } = useGetSearchHealthQuery();

  const schema = useMemo(
    () =>
      z.object({
        displayName: z
          .string()
          .trim()
          .min(2, t("profileCard.validationDisplayName"))
          .max(60),
        email: z.string().trim().email(t("profileCard.validationEmail")),
        role: z.string().trim().min(2, t("profileCard.validationRole")).max(80),
        defaultDepth: z.enum(["quick", "standard", "comprehensive"]),
        defaultMaxSources: z.coerce.number().int().min(1).max(25),
        defaultReportLanguage: z.enum(["auto", "en", "km"]),
        generatePdfByDefault: z.boolean(),
        notificationsEnabled: z.boolean(),
      }),
    [t],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(schema),
    defaultValues: preferences,
  });

  useEffect(() => {
    reset(preferences);
  }, [preferences, reset]);

  const handleLanguageChange = async (nextLocale: AppLocale) => {
    if (nextLocale === locale) return;
    persistLocaleCookie(nextLocale);
    applyDocumentLocale(nextLocale);
    try {
      await updateProfile({ preferred_language: nextLocale }).unwrap();
    } catch {
      // Cookie still preserves preference even if profile update fails
    }
    toast.success(t("languageCard.savedToast"));
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  };

  const onSubmit = (values: SettingsFormValues) => {
    dispatch(updatePreferences(values));
    toast.success(t("preferencesCard.savedToast"));
  };

  const handleReset = () => {
    dispatch(resetPreferences());
    setResetOpen(false);
    toast.info(t("preferencesCard.resetToast"));
  };

  const refreshHealth = () => {
    void refetchApi();
    void refetchOllama();
    void refetchSearch();
    toast.info(t("healthCard.refreshToast"));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg-primary">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-fg-secondary">{t("subtitle")}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/settings/profile">
            <User className="h-4 w-4" />
            {t("manageAccount")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      {/* Language & Localization Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-brand-primary" />
            {t("languageCard.title")}
          </CardTitle>
          <CardDescription>{t("languageCard.description")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {(
            [
              { code: "en" as const, flag: "🇬🇧", label: "English", native: "English (Default)" },
              { code: "km" as const, flag: "🇰🇭", label: "ភាសាខ្មែរ", native: "Khmer · Kantumruy Pro" },
            ]
          ).map((lang) => {
            const active = locale === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                disabled={isPending}
                onClick={() => void handleLanguageChange(lang.code)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors",
                  lang.code === "km" ? "font-km" : "font-en",
                  active
                    ? "border-brand-primary bg-brand-primary-light/50 text-brand-primary ring-1 ring-brand-primary"
                    : "border-border-subtle bg-bg-app text-fg-primary hover:bg-bg-surface",
                )}
              >
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="text-xl leading-none">
                    {lang.flag}
                  </span>
                  <div>
                    <div className="text-sm font-semibold">{lang.label}</div>
                    <div className="text-xs text-fg-secondary">{lang.native}</div>
                  </div>
                </div>
                {active ? <Check className="h-4 w-4 shrink-0 text-brand-primary" /> : null}
              </button>
            );
          })}
        </CardContent>
      </Card>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Profile Settings */}
        <Card>
          <CardHeader>
            <CardTitle>{t("profileCard.title")}</CardTitle>
            <CardDescription>{t("profileCard.description")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="displayName" className="text-sm font-medium text-fg-primary">
                {t("profileCard.displayName")}
              </label>
              <Input id="displayName" {...register("displayName")} />
              {errors.displayName ? (
                <p className="text-xs text-semantic-error">{errors.displayName.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium text-fg-primary">
                {t("profileCard.email")}
              </label>
              <Input id="email" type="email" {...register("email")} />
              {errors.email ? (
                <p className="text-xs text-semantic-error">{errors.email.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="role" className="text-sm font-medium text-fg-primary">
                {t("profileCard.role")}
              </label>
              <Input id="role" {...register("role")} />
              {errors.role ? (
                <p className="text-xs text-semantic-error">{errors.role.message}</p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        {/* Application Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>{t("preferencesCard.title")}</CardTitle>
            <CardDescription>{t("preferencesCard.description")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="defaultDepth" className="text-sm font-medium text-fg-primary">
                  {t("preferencesCard.defaultDepth")}
                </label>
                <select
                  id="defaultDepth"
                  {...register("defaultDepth")}
                  className="h-10 w-full rounded-lg border border-border-subtle bg-bg-input px-3 text-sm text-fg-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/35"
                >
                  {(["quick", "standard", "comprehensive"] as ResearchDepth[]).map((d) => (
                    <option key={d} value={d}>
                      {tDepths(`${d}.label`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="defaultReportLanguage" className="text-sm font-medium text-fg-primary">
                  {t("preferencesCard.defaultReportLanguage")}
                </label>
                <select
                  id="defaultReportLanguage"
                  {...register("defaultReportLanguage")}
                  className="h-10 w-full rounded-lg border border-border-subtle bg-bg-input px-3 text-sm text-fg-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/35"
                >
                  <option value="auto">{tCommon("reportLanguage.auto")}</option>
                  <option value="en">{tCommon("reportLanguage.en")}</option>
                  <option value="km">{tCommon("reportLanguage.km")}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="defaultMaxSources" className="text-sm font-medium text-fg-primary">
                  {t("preferencesCard.defaultMaxSources")}
                </label>
                <Input
                  id="defaultMaxSources"
                  type="number"
                  min={1}
                  max={25}
                  {...register("defaultMaxSources")}
                />
                {errors.defaultMaxSources ? (
                  <p className="text-xs text-semantic-error">
                    {errors.defaultMaxSources.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-border-subtle bg-bg-app p-4">
              <div>
                <div className="text-sm font-medium text-fg-primary">
                  {t("preferencesCard.generatePdfTitle")}
                </div>
                <p className="text-xs text-fg-secondary">
                  {t("preferencesCard.generatePdfDesc")}
                </p>
              </div>
              <Controller
                control={control}
                name="generatePdfByDefault"
                render={({ field }) => (
                  <Switch.Root
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    aria-label={t("preferencesCard.generatePdfAria")}
                    className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full bg-border-subtle transition-colors data-[state=checked]:bg-brand-primary"
                  >
                    <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow-xs transition-transform data-[state=checked]:translate-x-[22px]" />
                  </Switch.Root>
                )}
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-border-subtle bg-bg-app p-4">
              <div>
                <div className="text-sm font-medium text-fg-primary">
                  {t("preferencesCard.notificationsTitle")}
                </div>
                <p className="text-xs text-fg-secondary">
                  {t("preferencesCard.notificationsDesc")}
                </p>
              </div>
              <Controller
                control={control}
                name="notificationsEnabled"
                render={({ field }) => (
                  <Switch.Root
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    aria-label={t("preferencesCard.notificationsAria")}
                    className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full bg-border-subtle transition-colors data-[state=checked]:bg-brand-primary"
                  >
                    <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow-xs transition-transform data-[state=checked]:translate-x-[22px]" />
                  </Switch.Root>
                )}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setResetOpen(true)}
              >
                <RotateCcw className="h-4 w-4" />
                {t("preferencesCard.resetDefaults")}
              </Button>
              <Button type="submit" disabled={!isDirty}>
                <Save className="h-4 w-4" />
                {t("preferencesCard.savePreferences")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Theme Settings */}
      <Card>
        <CardHeader>
          <CardTitle>{t("themeCard.title")}</CardTitle>
          <CardDescription>{t("themeCard.description")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {[
            { id: "light", label: t("themeCard.light"), icon: Sun },
            { id: "dark", label: t("themeCard.dark"), icon: Moon },
            { id: "system", label: t("themeCard.system"), icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm font-medium transition-colors",
                  active
                    ? "border-brand-primary bg-brand-primary-light/50 text-brand-primary ring-1 ring-brand-primary"
                    : "border-border-subtle bg-bg-app text-fg-primary hover:bg-bg-surface",
                )}
              >
                <Icon className="h-4 w-4" />
                {opt.label}
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Backend Connection & Account Diagnostics */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Server className="h-4 w-4 text-brand-secondary" />
              {t("healthCard.title")}
            </CardTitle>
            <CardDescription>
              {t("healthCard.connectedTo")} <code className="text-xs">{API_BASE_URL}</code>
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={refreshHealth}>
            <RefreshCw className="h-3.5 w-3.5" />
            {t("healthCard.refresh")}
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          {[
            {
              label: t("healthCard.fastapi"),
              ok: Boolean(apiHealth && !apiError),
              detail: apiHealth ? `v${apiHealth.version}` : t("healthCard.unreachable"),
            },
            {
              label: t("healthCard.ollama"),
              ok: Boolean(ollamaHealth?.model_available && !ollamaError),
              detail: ollamaHealth
                ? `${ollamaHealth.configured_model} (${ollamaHealth.status})`
                : t("healthCard.unavailable"),
            },
            {
              label:
                searchHealth?.provider === "duckduckgo"
                  ? t("healthCard.duckduckgo")
                  : searchHealth?.provider === "tavily"
                    ? t("healthCard.tavily")
                    : t("healthCard.webSearch"),
              ok: Boolean(searchHealth?.status === "healthy" && !searchError),
              detail: searchHealth
                ? searchHealth.configured
                  ? searchHealth.status
                  : t("healthCard.apiKeyMissing")
                : t("healthCard.unavailable"),
            },
          ].map((svc) => (
            <div
              key={svc.label}
              className="rounded-xl border border-border-subtle bg-bg-app p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-fg-primary">
                  {svc.label}
                </span>
                {svc.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-semantic-success" />
                ) : (
                  <XCircle className="h-4 w-4 text-semantic-error" />
                )}
              </div>
              <div className="mt-2.5">
                <Badge variant={svc.ok ? "success" : "error"}>{svc.detail}</Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title={t("resetDialog.title")}
        description={t("resetDialog.description")}
        confirmLabel={t("resetDialog.confirm")}
        onConfirm={handleReset}
      />
    </div>
  );
}
