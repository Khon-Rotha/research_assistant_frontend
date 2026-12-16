import { configureStore } from "@reduxjs/toolkit";
import { baseApi } from "@/services/api/baseApi";
import uiReducer from "@/store/slices/uiSlice";

export function makeStore() {
  return configureStore({
    reducer: {
      ui: uiReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(baseApi.middleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

// Key client-side singleton stores by the live `baseApi` instance so:
// 1. Navigating between locales (/en <-> /km) preserves the Redux/RTK Query cache.
// 2. If Turbopack HMR re-evaluates `baseApi.ts`, a fresh store bound to the new
//    `baseApi.middleware` is created automatically, avoiding stale middleware mismatches.
const clientStoresByApi = new WeakMap<typeof baseApi, AppStore>();

export function getClientStore(): AppStore {
  if (typeof window === "undefined") {
    return makeStore();
  }
  let store = clientStoresByApi.get(baseApi);
  if (!store) {
    store = makeStore();
    clientStoresByApi.set(baseApi, store);
  }
  return store;
}
