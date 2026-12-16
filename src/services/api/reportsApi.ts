import { baseApi } from "@/services/api/baseApi";
import type { ReportItem, ReportListResponse } from "@/types/api";

export interface ListReportsParams {
  search?: string;
  limit?: number;
  offset?: number;
}

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listReports: builder.query<ReportListResponse, ListReportsParams | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.search?.trim()) searchParams.set("search", params.search.trim());
        if (params?.limit) searchParams.set("limit", String(params.limit));
        if (params?.offset) searchParams.set("offset", String(params.offset));
        const qs = searchParams.toString();
        return `/reports${qs ? `?${qs}` : ""}`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.reports.map(({ id }) => ({
                type: "Report" as const,
                id,
              })),
              { type: "Report", id: "LIST" },
            ]
          : [{ type: "Report", id: "LIST" }],
    }),

    getReportById: builder.query<ReportItem, string>({
      query: (reportId) => `/reports/${encodeURIComponent(reportId)}`,
      providesTags: (_result, _error, id) => [{ type: "Report", id }],
    }),

    deleteReport: builder.mutation<void, string>({
      query: (reportId) => ({
        url: `/reports/${encodeURIComponent(reportId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Report", id },
        { type: "Report", id: "LIST" },
        { type: "Research", id: "LIST" },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useListReportsQuery,
  useGetReportByIdQuery,
  useDeleteReportMutation,
} = reportsApi;
