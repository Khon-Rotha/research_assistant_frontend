"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Loader2,
  Mail,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useForgotPasswordMutation } from "@/services/api/authApi";
import {
  createForgotPasswordSchema,
  DEFAULT_AUTH_VALIDATION_MESSAGES,
  type ForgotPasswordFormValues,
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

export default function ForgotPasswordPage() {
  const t = useTranslations("auth.forgotPassword");
  const tVal = useTranslations("auth.validation");
  const tErr = useTranslations("common.errors");
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    message: string;
    emailConfigured: boolean | null;
  } | null>(null);

  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const schema = useMemo(
    () =>
      createForgotPasswordSchema({
        ...DEFAULT_AUTH_VALIDATION_MESSAGES,
        emailInvalid: tVal("emailInvalid"),
      }),
    [tVal],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null);
    try {
      const response = await forgotPassword(values).unwrap();
      setSubmittedResult({
        message: response.message,
        emailConfigured: response.email_delivery_configured ?? null,
      });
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
        {submittedResult ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-brand-primary/30 bg-brand-primary-light/50 p-4 text-sm text-fg-primary">
              {submittedResult.emailConfigured === false ? (
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-primary" />
              )}
              <div className="space-y-1">
                <p className="font-semibold text-fg-primary">{t("processedTitle")}</p>
                <p className="leading-relaxed text-fg-secondary">
                  {submittedResult.message}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button asChild variant="outline" className="w-full">
                <Link href="/reset-password">{t("haveToken")}</Link>
              </Button>
              <Button asChild className="w-full">
                <Link href="/login">{t("returnToSignIn")}</Link>
              </Button>
            </div>
          </div>
        ) : (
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
        )}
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
