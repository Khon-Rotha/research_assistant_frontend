import { z } from "zod";
import { stripLocalePrefix } from "@/i18n/routing";

export interface AuthValidationMessages {
  passwordMin: string;
  passwordMax: string;
  passwordUpper: string;
  passwordLower: string;
  passwordNumber: string;
  passwordSpecial: string;
  emailInvalid: string;
  passwordRequired: string;
  fullNameMin: string;
  fullNameMax: string;
  confirmPasswordRequired: string;
  passwordsMismatch: string;
  tokenInvalid: string;
  confirmNewPasswordRequired: string;
  currentPasswordRequired: string;
  newPasswordsMismatch: string;
  newPasswordMustDiffer: string;
}

export const DEFAULT_AUTH_VALIDATION_MESSAGES: AuthValidationMessages = {
  passwordMin: "Password must be at least 8 characters long.",
  passwordMax: "Password must not exceed 128 characters.",
  passwordUpper: "Include at least one uppercase letter.",
  passwordLower: "Include at least one lowercase letter.",
  passwordNumber: "Include at least one number.",
  passwordSpecial: "Include at least one special character.",
  emailInvalid: "Enter a valid email address.",
  passwordRequired: "Password is required.",
  fullNameMin: "Full name must be at least 2 characters.",
  fullNameMax: "Full name must not exceed 120 characters.",
  confirmPasswordRequired: "Please confirm your password.",
  passwordsMismatch: "Passwords do not match.",
  tokenInvalid: "A valid reset token is required.",
  confirmNewPasswordRequired: "Please confirm your new password.",
  currentPasswordRequired: "Current password is required.",
  newPasswordsMismatch: "New passwords do not match.",
  newPasswordMustDiffer: "New password must be different from your current password.",
};

export function createPasswordRuleSchema(m: AuthValidationMessages = DEFAULT_AUTH_VALIDATION_MESSAGES) {
  return z
    .string()
    .min(8, m.passwordMin)
    .max(128, m.passwordMax)
    .refine((v) => /[A-Z]/.test(v), m.passwordUpper)
    .refine((v) => /[a-z]/.test(v), m.passwordLower)
    .refine((v) => /[0-9]/.test(v), m.passwordNumber)
    .refine((v) => /[^A-Za-z0-9]/.test(v), m.passwordSpecial);
}

export function createLoginSchema(m: AuthValidationMessages = DEFAULT_AUTH_VALIDATION_MESSAGES) {
  return z.object({
    email: z.string().trim().email(m.emailInvalid),
    password: z.string().min(1, m.passwordRequired).max(128),
    remember_me: z.boolean(),
  });
}

export function createRegisterSchema(m: AuthValidationMessages = DEFAULT_AUTH_VALIDATION_MESSAGES) {
  return z
    .object({
      full_name: z.string().trim().min(2, m.fullNameMin).max(120, m.fullNameMax),
      email: z.string().trim().email(m.emailInvalid),
      password: createPasswordRuleSchema(m),
      confirm_password: z.string().min(1, m.confirmPasswordRequired),
    })
    .refine((data) => data.password === data.confirm_password, {
      message: m.passwordsMismatch,
      path: ["confirm_password"],
    });
}

export function createForgotPasswordSchema(
  m: AuthValidationMessages = DEFAULT_AUTH_VALIDATION_MESSAGES,
) {
  return z.object({
    email: z.string().trim().email(m.emailInvalid),
  });
}

export function createResetPasswordSchema(
  m: AuthValidationMessages = DEFAULT_AUTH_VALIDATION_MESSAGES,
) {
  return z
    .object({
      token: z.string().trim().min(16, m.tokenInvalid),
      new_password: createPasswordRuleSchema(m),
      confirm_password: z.string().min(1, m.confirmNewPasswordRequired),
    })
    .refine((data) => data.new_password === data.confirm_password, {
      message: m.passwordsMismatch,
      path: ["confirm_password"],
    });
}

export function createUpdateProfileSchema(
  m: AuthValidationMessages = DEFAULT_AUTH_VALIDATION_MESSAGES,
) {
  return z.object({
    full_name: z.string().trim().min(2, m.fullNameMin).max(120, m.fullNameMax),
    email: z.string().trim().email(m.emailInvalid),
  });
}

export function createChangePasswordSchema(
  m: AuthValidationMessages = DEFAULT_AUTH_VALIDATION_MESSAGES,
) {
  return z
    .object({
      current_password: z.string().min(1, m.currentPasswordRequired),
      new_password: createPasswordRuleSchema(m),
      confirm_password: z.string().min(1, m.confirmNewPasswordRequired),
    })
    .refine((data) => data.new_password === data.confirm_password, {
      message: m.newPasswordsMismatch,
      path: ["confirm_password"],
    })
    .refine((data) => data.new_password !== data.current_password, {
      message: m.newPasswordMustDiffer,
      path: ["new_password"],
    });
}

// Default English schemas exported for backward compatibility
export const passwordRuleSchema = createPasswordRuleSchema();
export const loginSchema = createLoginSchema();
export const registerSchema = createRegisterSchema();
export const forgotPasswordSchema = createForgotPasswordSchema();
export const resetPasswordSchema = createResetPasswordSchema();
export const updateProfileSchema = createUpdateProfileSchema();
export const changePasswordSchema = createChangePasswordSchema();

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  labelKey: "tooWeak" | "weak" | "fair" | "good" | "strong";
  label: "Too weak" | "Weak" | "Fair" | "Good" | "Strong";
  checks: {
    length: boolean;
    upper: boolean;
    lower: boolean;
    number: boolean;
    special: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  if (!password) {
    return { score: 0, labelKey: "tooWeak", label: "Too weak", checks };
  }

  const passed = Object.values(checks).filter(Boolean).length;
  if (passed <= 1) return { score: 1, labelKey: "weak", label: "Weak", checks };
  if (passed <= 3) return { score: 2, labelKey: "fair", label: "Fair", checks };
  if (passed === 4) return { score: 3, labelKey: "good", label: "Good", checks };
  return { score: 4, labelKey: "strong", label: "Strong", checks };
}

/**
 * Prevent open redirects by allowing only internal single-slash paths
 * and returning a logical (locale-stripped) path for next-intl router.replace().
 */
export function getSafeRedirectPath(
  nextParam: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  // Separate pathname and query string so we strip any locale prefix cleanly
  const qIdx = trimmed.indexOf("?");
  const rawPathname = qIdx >= 0 ? trimmed.slice(0, qIdx) : trimmed;
  const query = qIdx >= 0 ? trimmed.slice(qIdx) : "";
  const logicalPathname = stripLocalePrefix(rawPathname);

  if (
    logicalPathname.startsWith("/login") ||
    logicalPathname.startsWith("/register") ||
    logicalPathname.startsWith("/forgot-password") ||
    logicalPathname.startsWith("/reset-password")
  ) {
    return fallback;
  }
  return `${logicalPathname}${query}`;
}

export function getUserInitials(fullName?: string | null): string {
  if (!fullName) return "RA";
  const initials = fullName
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);
  return initials || "RA";
}
