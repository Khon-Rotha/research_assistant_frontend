"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import {
  useChangePasswordMutation,
  useGetCurrentUserQuery,
  useLogoutMutation,
  useUpdateProfileMutation,
} from "@/services/api/authApi";
import {
  createChangePasswordSchema,
  createUpdateProfileSchema,
  DEFAULT_AUTH_VALIDATION_MESSAGES,
  getUserInitials,
  type ChangePasswordFormValues,
  type UpdateProfileFormValues,
} from "@/lib/authValidation";
import { extractApiErrorMessage, formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrengthMeter } from "@/components/auth/PasswordStrengthMeter";

export default function ProfileSettingsPage() {
  const locale = useLocale();
  const t = useTranslations("settings.profilePage");
  const tNav = useTranslations("nav");
  const tVal = useTranslations("auth.validation");
  const tErr = useTranslations("common.errors");
  const router = useRouter();
  const { data: user, isLoading: isLoadingUser } = useGetCurrentUserQuery();
  const [updateProfile, { isLoading: isUpdatingProfile }] = useUpdateProfileMutation();
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();

  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const profileSchema = useMemo(
    () =>
      createUpdateProfileSchema({
        ...DEFAULT_AUTH_VALIDATION_MESSAGES,
        fullNameMin: tVal("fullNameMin"),
        fullNameMax: tVal("fullNameMax"),
        emailInvalid: tVal("emailInvalid"),
      }),
    [tVal],
  );

  const passwordSchema = useMemo(
    () =>
      createChangePasswordSchema({
        ...DEFAULT_AUTH_VALIDATION_MESSAGES,
        currentPasswordRequired: tVal("currentPasswordRequired"),
        passwordMin: tVal("passwordMin"),
        passwordMax: tVal("passwordMax"),
        passwordUpper: tVal("passwordUpper"),
        passwordLower: tVal("passwordLower"),
        passwordNumber: tVal("passwordNumber"),
        passwordSpecial: tVal("passwordSpecial"),
        confirmNewPasswordRequired: tVal("confirmNewPasswordRequired"),
        newPasswordsMismatch: tVal("newPasswordsMismatch"),
        newPasswordMustDiffer: tVal("newPasswordMustDiffer"),
      }),
    [tVal],
  );

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfileForm,
    formState: { errors: profileErrors, isDirty: isProfileDirty },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name ?? "",
      email: user?.email ?? "",
    },
  });

  useEffect(() => {
    if (user) {
      resetProfileForm({
        full_name: user.full_name,
        email: user.email,
      });
    }
  }, [user, resetProfileForm]);

  const {
    register: registerPassword,
    control: passwordControl,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const watchedNewPassword = useWatch({
    control: passwordControl,
    name: "new_password",
    defaultValue: "",
  });

  const onUpdateProfile = async (values: UpdateProfileFormValues) => {
    setProfileError(null);
    try {
      await updateProfile(values).unwrap();
      toast.success(t("profileUpdatedToast"));
    } catch (err) {
      setProfileError(
        extractApiErrorMessage(err, t("profileErrorFallback"), tErr("network")),
      );
    }
  };

  const onChangePassword = async (values: ChangePasswordFormValues) => {
    setPasswordError(null);
    try {
      await changePassword(values).unwrap();
      resetPasswordForm();
      toast.success(t("passwordUpdatedToast"));
    } catch (err) {
      setPasswordError(
        extractApiErrorMessage(err, t("passwordErrorFallback"), tErr("network")),
      );
    }
  };

  const handleSignOut = async () => {
    try {
      await logout().unwrap();
    } finally {
      toast.success(tNav("signedOutToast"));
      router.replace("/login");
    }
  };

  if (isLoadingUser) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/settings"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-fg-secondary transition-colors hover:text-brand-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("backToSettings")}
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-fg-primary">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-fg-secondary">{t("subtitle")}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleSignOut}
          disabled={isLoggingOut}
          className="text-semantic-error hover:bg-semantic-error/10 hover:text-semantic-error"
        >
          {isLoggingOut ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4" />
          )}
          {tNav("signOut")}
        </Button>
      </div>

      {/* Account Summary Banner */}
      <Card>
        <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-primary-light text-xl font-bold text-brand-primary">
              {getUserInitials(user?.full_name)}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-semibold text-fg-primary">
                  {user?.full_name}
                </h2>
                <Badge variant={user?.is_active ? "success" : "error"}>
                  {user?.is_active ? t("active") : t("inactive")}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {user?.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {t("memberSince", {
                    date: formatShortDate(user?.created_at, locale),
                  })}
                </span>
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-app px-3.5 py-2 text-xs text-fg-secondary">
            <ShieldCheck className="h-4 w-4 text-brand-primary" />
            <span>{t("cookieSession")}</span>
          </div>
        </CardContent>
      </Card>

      {/* Update Profile Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-4 w-4 text-brand-primary" />
            {t("personalInfoTitle")}
          </CardTitle>
          <CardDescription>{t("personalInfoDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-4" noValidate>
            {profileError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-semantic-error/30 bg-semantic-error/10 p-3.5 text-sm text-semantic-error"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="profile_full_name" className="text-sm font-medium text-fg-primary">
                  {t("fullName")}
                </label>
                <Input
                  id="profile_full_name"
                  {...registerProfile("full_name")}
                />
                {profileErrors.full_name ? (
                  <p className="text-xs text-semantic-error">
                    {profileErrors.full_name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile_email" className="text-sm font-medium text-fg-primary">
                  {t("emailAddress")}
                </label>
                <Input
                  id="profile_email"
                  type="email"
                  {...registerProfile("email")}
                />
                {profileErrors.email ? (
                  <p className="text-xs text-semantic-error">
                    {profileErrors.email.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="submit"
                disabled={!isProfileDirty || isUpdatingProfile}
              >
                {isUpdatingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {t("saveProfile")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Change Password Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-brand-secondary" />
            {t("securityTitle")}
          </CardTitle>
          <CardDescription>{t("securityDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSubmit(onChangePassword)} className="space-y-4" noValidate>
            {passwordError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-semantic-error/30 bg-semantic-error/10 p-3.5 text-sm text-semantic-error"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="current_password" className="text-sm font-medium text-fg-primary">
                {t("currentPassword")}
              </label>
              <PasswordInput
                id="current_password"
                autoComplete="current-password"
                {...registerPassword("current_password")}
              />
              {passwordErrors.current_password ? (
                <p className="text-xs text-semantic-error">
                  {passwordErrors.current_password.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="new_password" className="text-sm font-medium text-fg-primary">
                  {t("newPassword")}
                </label>
                <PasswordInput
                  id="new_password"
                  autoComplete="new-password"
                  {...registerPassword("new_password")}
                />
                {passwordErrors.new_password ? (
                  <p className="text-xs text-semantic-error">
                    {passwordErrors.new_password.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="confirm_password" className="text-sm font-medium text-fg-primary">
                  {t("confirmNewPassword")}
                </label>
                <PasswordInput
                  id="confirm_password"
                  autoComplete="new-password"
                  {...registerPassword("confirm_password")}
                />
                {passwordErrors.confirm_password ? (
                  <p className="text-xs text-semantic-error">
                    {passwordErrors.confirm_password.message}
                  </p>
                ) : null}
              </div>
            </div>

            <PasswordStrengthMeter password={watchedNewPassword} />

            <div className="flex justify-end pt-1">
              <Button type="submit" disabled={isChangingPassword}>
                {isChangingPassword ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                {t("updatePassword")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
