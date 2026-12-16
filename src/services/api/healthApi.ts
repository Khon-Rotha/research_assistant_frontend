import { baseApi } from "@/services/api/baseApi";
import type {
  HealthResponse,
  OllamaHealthResponse,
  SearchHealthResponse,
} from "@/types/api";

export const healthApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getHealth: builder.query<HealthResponse, void>({
      query: () => "/health",
      providesTags: ["Health"],
    }),
    getOllamaHealth: builder.query<OllamaHealthResponse, void>({
      query: () => "/health/ollama",
      providesTags: ["Health"],
    }),
    getSearchHealth: builder.query<SearchHealthResponse, void>({
      query: () => "/health/search",
      providesTags: ["Health"],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetHealthQuery,
  useGetOllamaHealthQuery,
  useGetSearchHealthQuery,
} = healthApi;
