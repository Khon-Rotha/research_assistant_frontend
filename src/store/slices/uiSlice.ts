import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ResearchDepth = "quick" | "standard" | "comprehensive";
export type DefaultReportLanguage = "auto" | "en" | "km";

export interface UserPreferences {
  displayName: string;
  email: string;
  role: string;
  defaultDepth: ResearchDepth;
  defaultMaxSources: number;
  defaultReportLanguage: DefaultReportLanguage;
  generatePdfByDefault: boolean;
  notificationsEnabled: boolean;
}

export interface UiState {
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  quickSearch: string;
  bookmarkedReportIds: string[];
  preferences: UserPreferences;
  hydrated: boolean;
}

const STORAGE_KEY = "research_assistant_ui_prefs_v1";

export const DEFAULT_PREFERENCES: UserPreferences = {
  displayName: "Researcher",
  email: "researcher@workspace.local",
  role: "AI Research Analyst",
  defaultDepth: "standard",
  defaultMaxSources: 5,
  defaultReportLanguage: "auto",
  generatePdfByDefault: true,
  notificationsEnabled: true,
};

const initialState: UiState = {
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  quickSearch: "",
  bookmarkedReportIds: [],
  preferences: DEFAULT_PREFERENCES,
  hydrated: false,
};

function persistToStorage(state: UiState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        sidebarCollapsed: state.sidebarCollapsed,
        bookmarkedReportIds: state.bookmarkedReportIds,
        preferences: state.preferences,
      }),
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadPersistedUiState(): Partial<UiState> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<UiState>;
  } catch {
    return null;
  }
}

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    hydrateUiState(state, action: PayloadAction<Partial<UiState> | null>) {
      const saved = action.payload;
      if (saved) {
        if (typeof saved.sidebarCollapsed === "boolean") {
          state.sidebarCollapsed = saved.sidebarCollapsed;
        }
        if (Array.isArray(saved.bookmarkedReportIds)) {
          state.bookmarkedReportIds = saved.bookmarkedReportIds;
        }
        if (saved.preferences) {
          state.preferences = { ...DEFAULT_PREFERENCES, ...saved.preferences };
        }
      }
      state.hydrated = true;
    },
    toggleSidebarCollapsed(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      persistToStorage(state);
    },
    setMobileSidebarOpen(state, action: PayloadAction<boolean>) {
      state.mobileSidebarOpen = action.payload;
    },
    setQuickSearch(state, action: PayloadAction<string>) {
      state.quickSearch = action.payload;
    },
    toggleBookmarkReport(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (state.bookmarkedReportIds.includes(id)) {
        state.bookmarkedReportIds = state.bookmarkedReportIds.filter((x) => x !== id);
      } else {
        state.bookmarkedReportIds.push(id);
      }
      persistToStorage(state);
    },
    updatePreferences(state, action: PayloadAction<Partial<UserPreferences>>) {
      state.preferences = { ...state.preferences, ...action.payload };
      persistToStorage(state);
    },
    resetPreferences(state) {
      state.preferences = DEFAULT_PREFERENCES;
      persistToStorage(state);
    },
  },
});

export const {
  hydrateUiState,
  toggleSidebarCollapsed,
  setMobileSidebarOpen,
  setQuickSearch,
  toggleBookmarkReport,
  updatePreferences,
  resetPreferences,
} = uiSlice.actions;

export default uiSlice.reducer;
