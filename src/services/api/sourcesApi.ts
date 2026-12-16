import { baseApi } from "@/services/api/baseApi";
import type { SourceItem, SourceListResponse } from "@/types/api";

export interface ListSourcesParams {
  search?: string;
  sessionId?: string;
  limit?: number;
  offset?: number;
}

export const sourcesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listSources: builder.query<SourceListResponse, ListSourcesParams | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.search?.trim()) searchParams.set("search", params.search.trim());
        if (params?.sessionId) searchParams.set("session_id", params.sessionId);
        if (params?.limit) searchParams.set("limit", String(params.limit));
        if (params?.offset) searchParams.set("offset", String(params.offset));
        const qs = searchParams.toString();
        return `/sources${qs ? `?${qs}` : ""}`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.sources.map(({ id }) => ({
                type: "Source" as const,
                id,
              })),
              { type: "Source", id: "LIST" },
            ]
          : [{ type: "Source", id: "LIST" }],
    }),

    getSourceById: builder.query<SourceItem, string>({
      query: (sourceId) => `/sources/${encodeURIComponent(sourceId)}`,
      providesTags: (_result, _error, id) => [{ type: "Source", id }],
    }),
  }),
  overrideExisting: false,
});

export const { useListSourcesQuery, useGetSourceByIdQuery } = sourcesApi;
