"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft, KeyRound, Loader2, Lock } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { useResetPasswordMutation } from "@/services/api/authApi";
import {
  createResetPasswordSchema,
  DEFAULT_AUTH_VALIDATION_MESSAGES,
  type ResetPasswordFormValues,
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

function ResetPasswordForm() {
  const t = useTranslations("auth.resetPassword");
  const tVal = useTranslations("auth.validation");
  const tErr = useTranslations("common.errors");
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialToken = searchParams.get("token") ?? "";
  const [serverError, setServerError] = useState<string | null>(null);
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  const schema = useMemo(
    () =>
      createResetPasswordSchema({
        ...DEFAULT_AUTH_VALIDATION_MESSAGES,
        tokenInvalid: tVal("tokenInvalid"),
        passwordMin: tVal("passwordMin"),
        passwordMax: tVal("passwordMax"),
        passwordUpper: tVal("passwordUpper"),
        passwordLower: tVal("passwordLower"),
        passwordNumber: tVal("passwordNumber"),
        passwordSpecial: tVal("passwordSpecial"),
        confirmNewPasswordRequired: tVal("confirmNewPasswordRequired"),
        passwordsMismatch: tVal("passwordsMismatch"),
      }),
    [tVal],
  );

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      token: initialToken,
      new_password: "",
      confirm_password: "",
    },
  });

  const watchedPassword = useWatch({ control, name: "new_password", defaultValue: "" });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null);
    try {
      const response = await resetPassword(values).unwrap();
      toast.success(response.message);
      router.replace("/login");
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

          {!initialToken ? (
            <div className="space-y-1.5">
              <label htmlFor="token" className="text-sm font-medium text-fg-primary">
                {t("tokenLabel")}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
                <Input
                  id="token"
                  type="text"
                  placeholder={t("tokenPlaceholder")}
                  className="pl-9 font-mono text-xs"
                  aria-invalid={Boolean(errors.token)}
                  {...register("token")}
                />
              </div>
              {errors.token ? (
                <p className="text-xs text-semantic-error">{errors.token.message}</p>
              ) : null}
            </div>
          ) : (
            <input type="hidden" {...register("token")} />
          )}

          <div className="space-y-1.5">
            <label htmlFor="new_password" className="text-sm font-medium text-fg-primary">
              {t("newPasswordLabel")}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
              <PasswordInput
                id="new_password"
                autoComplete="new-password"
                placeholder={t("newPasswordPlaceholder")}
                className="pl-9"
                aria-invalid={Boolean(errors.new_password)}
                {...register("new_password")}
              />
            </div>
            {errors.new_password ? (
              <p className="text-xs text-semantic-error">{errors.new_password.message}</p>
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
              t("submit")
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-border-subtle pt-5 text-sm">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-medium text-fg-secondary transition-colors hover:text-brand-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("backToSignIn")}
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function ResetPasswordPage() {
  const t = useTranslations("auth.resetPassword");
  return (
    <Suspense
      fallback={
        <Card className="border-border-subtle p-8 text-center text-sm text-fg-secondary">
          {t("loading")}
        </Card>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
