import { baseApi } from "@/services/api/baseApi";
import type {
  ReportItem,
  ResearchCancelResponse,
  ResearchPlanRequest,
  ResearchPlanResponse,
  ResearchRunRequest,
  ResearchRunResponse,
  ResearchSession,
  ResearchSessionListResponse,
  ResearchStatus,
  SourceListResponse,
} from "@/types/api";

export interface ListResearchParams {
  status?: ResearchStatus;
  search?: string;
  limit?: number;
  offset?: number;
}

export const researchApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listResearchSessions: builder.query<
      ResearchSessionListResponse,
      ListResearchParams | void
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.status) searchParams.set("status", params.status);
        if (params?.search?.trim()) searchParams.set("search", params.search.trim());
        if (params?.limit) searchParams.set("limit", String(params.limit));
        if (params?.offset) searchParams.set("offset", String(params.offset));
        const qs = searchParams.toString();
        return `/research${qs ? `?${qs}` : ""}`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.sessions.map(({ id }) => ({
                type: "Research" as const,
                id,
              })),
              { type: "Research", id: "LIST" },
            ]
          : [{ type: "Research", id: "LIST" }],
    }),

    getResearchSession: builder.query<ResearchSession, string>({
      query: (sessionId) => `/research/${encodeURIComponent(sessionId)}`,
      providesTags: (_result, _error, id) => [{ type: "Research", id }],
    }),

    createResearchPlan: builder.mutation<ResearchPlanResponse, ResearchPlanRequest>({
      query: (body) => ({
        url: "/research/plan",
        method: "POST",
        body,
      }),
    }),

    runResearch: builder.mutation<ResearchRunResponse, ResearchRunRequest>({
      query: (body) => ({
        url: "/research/run",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Research", id: "LIST" }],
    }),

    cancelResearch: builder.mutation<ResearchCancelResponse, string>({
      query: (sessionId) => ({
        url: `/research/${encodeURIComponent(sessionId)}/cancel`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Research", id },
        { type: "Research", id: "LIST" },
      ],
    }),

    deleteResearchSession: builder.mutation<void, string>({
      query: (sessionId) => ({
        url: `/research/${encodeURIComponent(sessionId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Research", id },
        { type: "Research", id: "LIST" },
        { type: "Report", id: "LIST" },
        { type: "Source", id: "LIST" },
      ],
    }),

    getSessionSources: builder.query<SourceListResponse, string>({
      query: (sessionId) => `/research/${encodeURIComponent(sessionId)}/sources`,
      providesTags: (_result, _error, sessionId) => [
        { type: "Source", id: `SESSION_${sessionId}` },
      ],
    }),

    getSessionReport: builder.query<ReportItem, string>({
      query: (sessionId) => `/research/${encodeURIComponent(sessionId)}/report`,
      providesTags: (result, _error, sessionId) => [
        { type: "Report", id: `SESSION_${sessionId}` },
        ...(result ? [{ type: "Report" as const, id: result.id }] : []),
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useListResearchSessionsQuery,
  useGetResearchSessionQuery,
  useCreateResearchPlanMutation,
  useRunResearchMutation,
  useCancelResearchMutation,
  useDeleteResearchSessionMutation,
  useGetSessionSourcesQuery,
  useGetSessionReportQuery,
} = researchApi;
