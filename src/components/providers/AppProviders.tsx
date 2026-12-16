"use client";

import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { Toaster } from "sonner";
import { getClientStore, makeStore, type AppStore } from "@/store";
import { hydrateUiState, loadPersistedUiState } from "@/store/slices/uiSlice";
import {
  applyDocumentLocale,
  persistLocaleCookie,
  type AppLocale,
} from "@/i18n/routing";

function LocaleDocumentSync({ locale }: { locale: AppLocale }) {
  useEffect(() => {
    applyDocumentLocale(locale);
    persistLocaleCookie(locale);
  }, [locale]);

  return null;
}

function ReduxProviderWithHydration({ children }: { children: React.ReactNode }) {
  const [ssrStore] = useState<AppStore | null>(() =>
    typeof window === "undefined" ? makeStore() : null,
  );
  const store = ssrStore ?? getClientStore();

  useEffect(() => {
    store.dispatch(hydrateUiState(loadPersistedUiState()));
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}

export function AppProviders({
  children,
  locale = "en",
}: {
  children: React.ReactNode;
  locale?: AppLocale;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <LocaleDocumentSync locale={locale} />
      <ReduxProviderWithHydration>
        {children}
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            className: locale === "km" ? "font-km" : "font-en",
          }}
        />
      </ReduxProviderWithHydration>
    </ThemeProvider>
  );
}
