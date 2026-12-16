"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertCircle, ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import {
  extractLocaleFromPathname,
  isSupportedLocale,
  persistLocaleCookie,
  type AppLocale,
} from "@/i18n/routing";
import { useLoginMutation } from "@/services/api/authApi";
import {
  createLoginSchema,
  DEFAULT_AUTH_VALIDATION_MESSAGES,
  getSafeRedirectPath,
  type LoginFormValues,
} from "@/lib/authValidation";
import { extractApiErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/auth/PasswordInput";

export function LoginForm() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("auth.login");
  const tVal = useTranslations("auth.validation");
  const tErr = useTranslations("common.errors");
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const nextPath = getSafeRedirectPath(rawNext);
  const explicitNextLocale = rawNext ? extractLocaleFromPathname(rawNext) : null;
  const [serverError, setServerError] = useState<string | null>(null);
  const [login, { isLoading }] = useLoginMutation();

  const schema = useMemo(
    () =>
      createLoginSchema({
        ...DEFAULT_AUTH_VALIDATION_MESSAGES,
        emailInvalid: tVal("emailInvalid"),
        passwordRequired: tVal("passwordRequired"),
      }),
    [tVal],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
      remember_me: false,
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const response = await login(values).unwrap();
      toast.success(t("welcomeBackToast", { name: response.user.full_name }));
      const accountLocale = isSupportedLocale(response.user.preferred_language)
        ? response.user.preferred_language
        : null;
      const targetLocale: AppLocale = explicitNextLocale ?? accountLocale ?? locale;
      persistLocaleCookie(targetLocale);
      if (targetLocale !== locale) {
        router.replace(nextPath, { locale: targetLocale });
      } else {
        router.replace(nextPath);
      }
    } catch (err) {
      setServerError(
        extractApiErrorMessage(err, t("errorFallback"), tErr("network")),
      );
    }
  };

  return (
    <Card className="border-border-subtle shadow-[var(--shadow-md)]">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-2xl font-bold tracking-tight">
          {t("title")}
        </CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-semantic-error/30 bg-semantic-error/10 p-3.5 text-sm text-semantic-error"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium text-fg-primary">
              {t("emailLabel")}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder={t("emailPlaceholder")}
                className="pl-9"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
            </div>
            {errors.email ? (
              <p className="text-xs text-semantic-error">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="password" className="text-sm font-medium text-fg-primary">
                {t("passwordLabel")}
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-brand-primary transition-colors hover:text-brand-primary-hover hover:underline"
              >
                {t("forgotPassword")}
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder={t("passwordPlaceholder")}
                className="pl-9"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
            </div>
            {errors.password ? (
              <p className="text-xs text-semantic-error">{errors.password.message}</p>
            ) : null}
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 pt-0.5 text-sm text-fg-secondary select-none">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border-subtle accent-brand-primary"
              {...register("remember_me")}
            />
            <span>{t("rememberMe")}</span>
          </label>

          <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("submitting")}
              </>
            ) : (
              <>
                {t("submit")}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-border-subtle pt-5 text-sm text-fg-secondary">
        <span>
          {t("noAccount")}{" "}
          <Link
            href={
              nextPath !== "/dashboard"
                ? `/register?next=${encodeURIComponent(nextPath)}`
                : "/register"
            }
            className="font-semibold text-brand-primary transition-colors hover:text-brand-primary-hover hover:underline"
          >
            {t("createAccount")}
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  const t = useTranslations("auth.login");
  return (
    <Suspense
      fallback={
        <Card className="border-border-subtle p-8 text-center text-sm text-fg-secondary">
          {t("loading")}
        </Card>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
