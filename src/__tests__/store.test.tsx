import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "../../messages/en.json";
import { AppProviders } from "@/components/providers/AppProviders";
import { useTheme } from "@/components/providers/ThemeProvider";
import { getClientStore } from "@/store";
import { useListResearchSessionsQuery } from "@/services/api/researchApi";

function SessionsProbe() {
  const { resolvedTheme, setTheme } = useTheme();
  const { data, isLoading } = useListResearchSessionsQuery({
    limit: 10,
    offset: 0,
  });

  if (isLoading) return <div>loading-sessions</div>;
  return (
    <div>
      <span>sessions-count:{data?.total ?? 0}</span>
      <span data-testid="theme-state">{resolvedTheme}</span>
      <button type="button" onClick={() => setTheme("dark")}>
        switch-dark
      </button>
    </div>
  );
}

describe("Redux store & RTK Query middleware", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reuses a single client store instance across renders for the active baseApi", () => {
    const first = getClientStore();
    const second = getClientStore();
    expect(first).toBe(second);
  });

  it("mounts RTK Query researchApi hooks under AppProviders without middleware warnings", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          sessions: [],
          total: 0,
          limit: 10,
          offset: 0,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AppProviders locale="en">
          <SessionsProbe />
        </AppProviders>
      </NextIntlClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("sessions-count:0")).toBeInTheDocument();
    });

    expect(fetchSpy).toHaveBeenCalled();
    const middlewareWarnings = errorSpy.mock.calls.filter((args) =>
      String(args[0] ?? "").includes("Middleware for RTK-Query API"),
    );
    expect(middlewareWarnings).toHaveLength(0);

    const scriptWarnings = errorSpy.mock.calls.filter((args) =>
      String(args[0] ?? "").includes("Encountered a script tag"),
    );
    expect(scriptWarnings).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "switch-dark" }));
    expect(screen.getByTestId("theme-state")).toHaveTextContent("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
