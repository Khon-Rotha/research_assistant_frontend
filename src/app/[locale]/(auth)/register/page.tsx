"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, User } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { persistLocaleCookie, type AppLocale } from "@/i18n/routing";
import { useRegisterMutation } from "@/services/api/authApi";
import {
  createRegisterSchema,
  DEFAULT_AUTH_VALIDATION_MESSAGES,
  getSafeRedirectPath,
  type RegisterFormValues,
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
import { PasswordStrengthMeter } from "@/components/auth/PasswordStrengthMeter";

export function RegisterForm() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("auth.register");
  const tVal = useTranslations("auth.validation");
  const tErr = useTranslations("common.errors");
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeRedirectPath(searchParams.get("next"));
  const [serverError, setServerError] = useState<string | null>(null);
  const [registerAccount, { isLoading }] = useRegisterMutation();

  const schema = useMemo(
    () =>
      createRegisterSchema({
        ...DEFAULT_AUTH_VALIDATION_MESSAGES,
        fullNameMin: tVal("fullNameMin"),
        fullNameMax: tVal("fullNameMax"),
        emailInvalid: tVal("emailInvalid"),
        passwordMin: tVal("passwordMin"),
        passwordMax: tVal("passwordMax"),
        passwordUpper: tVal("passwordUpper"),
        passwordLower: tVal("passwordLower"),
        passwordNumber: tVal("passwordNumber"),
        passwordSpecial: tVal("passwordSpecial"),
        confirmPasswordRequired: tVal("confirmPasswordRequired"),
        passwordsMismatch: tVal("passwordsMismatch"),
      }),
    [tVal],
  );

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      confirm_password: "",
    },
  });

  const watchedPassword = useWatch({ control, name: "password", defaultValue: "" });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const response = await registerAccount({
        ...values,
        preferred_language: locale,
      }).unwrap();
      persistLocaleCookie(locale);
      toast.success(t("welcomeToast", { name: response.user.full_name }));
      router.replace(nextPath);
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
            <label htmlFor="full_name" className="text-sm font-medium text-fg-primary">
              {t("fullNameLabel")}
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
              <Input
                id="full_name"
                type="text"
                autoComplete="name"
                placeholder={t("fullNamePlaceholder")}
                className="pl-9"
                aria-invalid={Boolean(errors.full_name)}
                {...register("full_name")}
              />
            </div>
            {errors.full_name ? (
              <p className="text-xs text-semantic-error">{errors.full_name.message}</p>
            ) : null}
          </div>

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
            <label htmlFor="password" className="text-sm font-medium text-fg-primary">
              {t("passwordLabel")}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
              <PasswordInput
                id="password"
                autoComplete="new-password"
                placeholder={t("passwordPlaceholder")}
                className="pl-9"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
            </div>
            {errors.password ? (
              <p className="text-xs text-semantic-error">{errors.password.message}</p>
            ) : null}
            <PasswordStrengthMeter password={watchedPassword} />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="confirm_password" className="text-sm font-medium text-fg-primary">
              {t("confirmPasswordLabel")}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
              <PasswordInput
                id="confirm_password"
                autoComplete="new-password"
                placeholder={t("confirmPasswordPlaceholder")}
                className="pl-9"
                aria-invalid={Boolean(errors.confirm_password)}
                {...register("confirm_password")}
              />
            </div>
            {errors.confirm_password ? (
              <p className="text-xs text-semantic-error">
                {errors.confirm_password.message}
              </p>
            ) : null}
          </div>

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
          {t("hasAccount")}{" "}
          <Link
            href={
              nextPath !== "/dashboard"
                ? `/login?next=${encodeURIComponent(nextPath)}`
                : "/login"
            }
            className="font-semibold text-brand-primary transition-colors hover:text-brand-primary-hover hover:underline"
          >
            {t("signIn")}
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}

export default function RegisterPage() {
  const t = useTranslations("auth.register");
  return (
    <Suspense
      fallback={
        <Card className="border-border-subtle p-8 text-center text-sm text-fg-secondary">
          {t("loading")}
        </Card>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
