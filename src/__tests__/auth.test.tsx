import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import enMessages from "../../messages/en.json";
import kmMessages from "../../messages/km.json";
import {
  evaluatePasswordStrength,
  getSafeRedirectPath,
} from "@/lib/authValidation";
import { proxy } from "@/proxy";

const mockReplace = vi.fn();
const mockPush = vi.fn();
let mockPathname = "/dashboard";
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
  usePathname: () => mockPathname,
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

const mockLoginMutate = vi.fn();
const mockRegisterMutate = vi.fn();
const mockLogoutMutate = vi.fn();
const mockUpdateProfileMutate = vi.fn();
let mockLoginIsLoading = false;
let mockRegisterIsLoading = false;
let mockCurrentUserState: {
  data?: {
    id: string;
    full_name: string;
    email: string;
    is_active: boolean;
    is_verified: boolean;
    preferred_language?: "en" | "km";
    created_at: string;
    updated_at: string;
  };
  isLoading: boolean;
  isError: boolean;
  isUninitialized: boolean;
} = {
  data: undefined,
  isLoading: false,
  isError: false,
  isUninitialized: false,
};

vi.mock("@/services/api/authApi", () => ({
  authApi: {
    endpoints: {
      getCurrentUser: {
        select: () => () => ({ data: mockCurrentUserState.data }),
      },
    },
  },
  useLoginMutation: () => [mockLoginMutate, { isLoading: mockLoginIsLoading }],
  useRegisterMutation: () => [mockRegisterMutate, { isLoading: mockRegisterIsLoading }],
  useLogoutMutation: () => [mockLogoutMutate, { isLoading: false }],
  useUpdateProfileMutation: () => [mockUpdateProfileMutate, { isLoading: false }],
  useGetCurrentUserQuery: () => mockCurrentUserState,
}));

const mockDispatch = vi.fn();
vi.mock("@/hooks/useAppStore", () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: (s: unknown) => unknown) =>
    selector({
      ui: {
        sidebarCollapsed: false,
        mobileSidebarOpen: false,
        preferences: { displayName: "Fallback", email: "", role: "" },
      },
    }),
}));

import { LoginForm } from "@/app/[locale]/(auth)/login/page";
import { RegisterForm } from "@/app/[locale]/(auth)/register/page";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Sidebar } from "@/components/layout/Sidebar";
import { LanguageSwitcher } from "@/components/language-switcher";

function renderWithIntl(ui: React.ReactElement, locale: "en" | "km" = "en") {
  const messages = locale === "km" ? kmMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("Authentication validation & security helpers", () => {
  it("scores password strength accurately across weak to strong passwords", () => {
    expect(evaluatePasswordStrength("").score).toBe(0);
    expect(evaluatePasswordStrength("abc").score).toBe(1);
    expect(evaluatePasswordStrength("abcdef12").score).toBe(2);
    expect(evaluatePasswordStrength("Abcdef12").score).toBe(3);
    expect(evaluatePasswordStrength("StrongPass!2026").score).toBe(4);
  });

  it("blocks open redirect attempts and strips locale prefix in ?next= parameter", () => {
    expect(getSafeRedirectPath("/research/new")).toBe("/research/new");
    expect(getSafeRedirectPath("/km/research/new")).toBe("/research/new");
    expect(getSafeRedirectPath("https://evil.example/phish")).toBe("/dashboard");
    expect(getSafeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(getSafeRedirectPath("/en/login")).toBe("/dashboard");
    expect(getSafeRedirectPath("/km/register")).toBe("/dashboard");
  });
});

describe("LoginForm (English & Khmer)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLoginIsLoading = false;
    mockSearchParams = new URLSearchParams("next=/en/research/new");
  });

  it("displays validation errors for empty/invalid inputs in English", async () => {
    const user = userEvent.setup();
    renderWithIntl(<LoginForm />, "en");

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
    expect(mockLoginMutate).not.toHaveBeenCalled();
  });

  it("displays localized Khmer labels and validation errors when Khmer is active", async () => {
    const user = userEvent.setup();
    renderWithIntl(<LoginForm />, "km");

    expect(screen.getByText("ចូលទៅកាន់គណនីរបស់អ្នក")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /ចូលគណនី/i }));

    expect(
      await screen.findByText("សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលដែលត្រឹមត្រូវ។"),
    ).toBeInTheDocument();
    expect(await screen.findByText("សូមបញ្ចូលពាក្យសម្ងាត់។")).toBeInTheDocument();
  });

  it("shows API error message when credentials are rejected", async () => {
    const user = userEvent.setup();
    mockLoginMutate.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue({
        data: { message: "Invalid email or password." },
      }),
    });

    renderWithIntl(<LoginForm />, "en");
    await user.type(screen.getByLabelText(/email address/i), "ada@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "WrongPass!1");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password.",
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("submits credentials and redirects to preserved next destination", async () => {
    const user = userEvent.setup();
    mockLoginMutate.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        user: { full_name: "Ada Lovelace", email: "ada@example.com", preferred_language: "en" },
      }),
    });

    renderWithIntl(<LoginForm />, "en");
    await user.type(screen.getByLabelText(/email address/i), "ada@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "StrongPass!2026");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/research/new");
    });
  });

  it("disables submit button and renders loading indicator while authenticating", () => {
    mockLoginIsLoading = true;
    renderWithIntl(<LoginForm />, "en");
    const btn = screen.getByRole("button", { name: /signing in/i });
    expect(btn).toBeDisabled();
  });
});

describe("RegisterForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRegisterIsLoading = false;
    mockSearchParams = new URLSearchParams();
  });

  it("validates weak passwords and confirm password mismatch", async () => {
    const user = userEvent.setup();
    renderWithIntl(<RegisterForm />, "en");

    await user.type(screen.getByLabelText(/full name/i), "Ada Lovelace");
    await user.type(screen.getByLabelText(/email address/i), "ada@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "weak");
    await user.type(screen.getByLabelText(/confirm password/i), "different");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(
      await screen.findByText(/password must be at least 8 characters long/i),
    ).toBeInTheDocument();
    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(mockRegisterMutate).not.toHaveBeenCalled();
  });

  it("renders password strength meter and submits valid registration with preferred_language", async () => {
    const user = userEvent.setup();
    mockRegisterMutate.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        user: { full_name: "Ada Lovelace", email: "ada@example.com", preferred_language: "en" },
      }),
    });

    renderWithIntl(<RegisterForm />, "en");
    await user.type(screen.getByLabelText(/full name/i), "Ada Lovelace");
    await user.type(screen.getByLabelText(/email address/i), "ada@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "StrongPass!2026");
    await user.type(screen.getByLabelText(/confirm password/i), "StrongPass!2026");

    expect(screen.getByText(/strong/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(mockRegisterMutate).toHaveBeenCalledWith(
        expect.objectContaining({ preferred_language: "en" }),
      );
      expect(mockReplace).toHaveBeenCalledWith("/dashboard");
    });
  });
});

describe("AuthGuard & Session Restoration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/history";
  });

  it("prevents protected content flash while checking session", () => {
    mockCurrentUserState = {
      data: undefined,
      isLoading: true,
      isError: false,
      isUninitialized: false,
    };

    renderWithIntl(
      <AuthGuard>
        <div>Secret Research Dashboard</div>
      </AuthGuard>,
      "en",
    );

    expect(screen.getByText(/verifying your session/i)).toBeInTheDocument();
    expect(screen.queryByText(/secret research dashboard/i)).not.toBeInTheDocument();
  });

  it("redirects unauthenticated user to login preserving destination", async () => {
    mockCurrentUserState = {
      data: undefined,
      isLoading: false,
      isError: true,
      isUninitialized: false,
    };

    renderWithIntl(
      <AuthGuard>
        <div>Secret Research Dashboard</div>
      </AuthGuard>,
      "en",
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/login?next=%2Fhistory");
    });
    expect(screen.queryByText(/secret research dashboard/i)).not.toBeInTheDocument();
  });

  it("renders protected children once session is restored", () => {
    mockCurrentUserState = {
      data: {
        id: "u1",
        full_name: "Ada Lovelace",
        email: "ada@example.com",
        is_active: true,
        is_verified: true,
        preferred_language: "en",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      isLoading: false,
      isError: false,
      isUninitialized: false,
    };

    renderWithIntl(
      <AuthGuard>
        <div>Secret Research Dashboard</div>
      </AuthGuard>,
      "en",
    );

    expect(screen.getByText(/secret research dashboard/i)).toBeInTheDocument();
  });
});

describe("LanguageSwitcher, Sidebar & Bilingual Proxy Route Protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/dashboard";
    mockSearchParams = new URLSearchParams("tab=recent");
    mockCurrentUserState = {
      data: {
        id: "u1",
        full_name: "Ada Lovelace",
        email: "ada@example.com",
        is_active: true,
        is_verified: true,
        preferred_language: "en",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      isLoading: false,
      isError: false,
      isUninitialized: false,
    };
  });

  it("switches from English to Khmer preserving query params and updating cookie & profile", async () => {
    const user = userEvent.setup();
    renderWithIntl(<LanguageSwitcher />, "en");

    await user.click(screen.getByTestId("language-switcher"));
    const khmerOption = await screen.findByText("ភាសាខ្មែរ");
    await user.click(khmerOption);

    expect(document.cookie).toContain("NEXT_LOCALE=km");
    expect(document.documentElement.lang).toBe("km");
    expect(mockUpdateProfileMutate).toHaveBeenCalledWith({ preferred_language: "km" });
    expect(mockReplace).toHaveBeenCalledWith("/dashboard?tab=recent", { locale: "km" });
  });

  it("displays authenticated user info and logs out to /login", async () => {
    const user = userEvent.setup();
    mockLogoutMutate.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ message: "Signed out successfully." }),
    });

    renderWithIntl(<Sidebar />, "en");
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(mockLogoutMutate).toHaveBeenCalled();
      expect(mockReplace).toHaveBeenCalledWith("/login");
    });
  });

  it("redirects first-time visitors on / to /en and honors NEXT_LOCALE=km cookie", () => {
    const firstVisit = new NextRequest("http://localhost:3000/");
    const resEn = proxy(firstVisit);
    expect(resEn.status).toBe(307);
    expect(resEn.headers.get("location")).toBe("http://localhost:3000/en");

    const returningKm = new NextRequest("http://localhost:3000/", {
      headers: { cookie: "NEXT_LOCALE=km" },
    });
    const resKm = proxy(returningKm);
    expect(resKm.status).toBe(307);
    expect(resKm.headers.get("location")).toBe("http://localhost:3000/km");
  });

  it("protects localized routes in both English and Khmer", () => {
    const reqEn = new NextRequest("http://localhost:3000/en/dashboard");
    const resEn = proxy(reqEn);
    expect(resEn.status).toBe(307);
    expect(resEn.headers.get("location")).toBe(
      "http://localhost:3000/en/login?next=%2Fen%2Fdashboard",
    );

    const reqKm = new NextRequest("http://localhost:3000/km/settings");
    const resKm = proxy(reqKm);
    expect(resKm.status).toBe(307);
    expect(resKm.headers.get("location")).toBe(
      "http://localhost:3000/km/login?next=%2Fkm%2Fsettings",
    );
  });

  it("redirects authenticated users away from /km/login to /km/dashboard", () => {
    const req = new NextRequest("http://localhost:3000/km/login", {
      headers: { cookie: "ra_access_token=valid.jwt.cookie" },
    });
    const res = proxy(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/km/dashboard");
  });
});
