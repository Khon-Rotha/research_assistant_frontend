"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const THEME_MODES = new Set<string>(["light", "dark", "system"]);
const MEDIA_QUERY = "(prefers-color-scheme: dark)";
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  systemTheme: ResolvedTheme;
  setTheme: (theme: string | ((prev: ThemeMode) => string)) => void;
  themes: ThemeMode[];
}

const DEFAULT_CONTEXT: ThemeContextValue = {
  theme: "light",
  resolvedTheme: "light",
  systemTheme: "light",
  setTheme: () => {},
  themes: ["light", "dark", "system"],
};

const ThemeContext = createContext<ThemeContextValue>(DEFAULT_CONTEXT);

const themeListeners = new Set<() => void>();

function notifyThemeListeners(): void {
  themeListeners.forEach((listener) => listener());
}

function normalizeTheme(value: string | null | undefined, fallback: ThemeMode): ThemeMode {
  return value && THEME_MODES.has(value) ? (value as ThemeMode) : fallback;
}

function readStoredTheme(storageKey: string, fallback: ThemeMode): ThemeMode {
  if (typeof window === "undefined") return fallback;
  try {
    return normalizeTheme(window.localStorage.getItem(storageKey), fallback);
  } catch {
    return fallback;
  }
}

function readSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia(MEDIA_QUERY).matches ? "dark" : "light";
}

function subscribeSystemTheme(onStoreChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const media = window.matchMedia(MEDIA_QUERY);
  if (typeof media.addEventListener === "function") {
    media.addEventListener("change", onStoreChange);
    return () => media.removeEventListener("change", onStoreChange);
  }
  media.addListener(onStoreChange);
  return () => media.removeListener(onStoreChange);
}

function disableTransitionsTemporarily(): () => void {
  const style = document.createElement("style");
  style.appendChild(
    document.createTextNode(
      "*,*::before,*::after{-webkit-transition:none!important;-moz-transition:none!important;-o-transition:none!important;-ms-transition:none!important;transition:none!important}",
    ),
  );
  document.head.appendChild(style);
  return () => {
    window.getComputedStyle(document.body);
    window.setTimeout(() => {
      style.remove();
    }, 1);
  };
}

function applyThemeToDocument(
  resolved: ResolvedTheme,
  attribute: "class" | `data-${string}`,
  disableTransitionOnChange: boolean,
): void {
  const cleanupTransitions = disableTransitionOnChange
    ? disableTransitionsTemporarily()
    : null;
  const root = document.documentElement;
  if (attribute === "class") {
    root.classList.remove("light", "dark");
    root.classList.add(resolved);
  } else {
    root.setAttribute(attribute, resolved);
  }
  root.style.colorScheme = resolved;
  cleanupTransitions?.();
}

export interface ThemeProviderProps {
  children: ReactNode;
  attribute?: "class" | `data-${string}`;
  defaultTheme?: ThemeMode;
  enableSystem?: boolean;
  disableTransitionOnChange?: boolean;
  storageKey?: string;
}

export function ThemeProvider({
  children,
  attribute = "class",
  defaultTheme = "light",
  enableSystem = true,
  disableTransitionOnChange = false,
  storageKey = "theme",
}: ThemeProviderProps) {
  const subscribeTheme = useCallback(
    (onStoreChange: () => void) => {
      themeListeners.add(onStoreChange);
      const handleStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === storageKey) {
          onStoreChange();
        }
      };
      window.addEventListener("storage", handleStorage);
      return () => {
        themeListeners.delete(onStoreChange);
        window.removeEventListener("storage", handleStorage);
      };
    },
    [storageKey],
  );

  const theme = useSyncExternalStore(
    subscribeTheme,
    () => readStoredTheme(storageKey, defaultTheme),
    () => defaultTheme,
  );

  const systemTheme = useSyncExternalStore(
    subscribeSystemTheme,
    readSystemTheme,
    () => "light" as ResolvedTheme,
  );

  const resolvedTheme: ResolvedTheme =
    theme === "system" && enableSystem
      ? systemTheme
      : theme === "dark"
        ? "dark"
        : "light";

  useIsomorphicLayoutEffect(() => {
    applyThemeToDocument(resolvedTheme, attribute, disableTransitionOnChange);
  }, [resolvedTheme, attribute, disableTransitionOnChange]);

  const setTheme = useCallback(
    (next: string | ((prev: ThemeMode) => string)) => {
      const current = readStoredTheme(storageKey, defaultTheme);
      const rawNext = typeof next === "function" ? next(current) : next;
      const normalized = normalizeTheme(rawNext, defaultTheme);
      try {
        window.localStorage.setItem(storageKey, normalized);
      } catch {
        // Ignore storage errors (e.g. private browsing restrictions).
      }
      notifyThemeListeners();
    },
    [storageKey, defaultTheme],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme,
      systemTheme,
      setTheme,
      themes: enableSystem ? ["light", "dark", "system"] : ["light", "dark"],
    }),
    [theme, resolvedTheme, systemTheme, setTheme, enableSystem],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
