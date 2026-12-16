import { baseApi } from "@/services/api/baseApi";
import type {
  DocumentSourceType,
  DocumentStatus,
  DocumentStatusResponse,
  DocumentUploadResponse,
  KnowledgeDocumentDetail,
  KnowledgeDocumentItem,
  KnowledgeDocumentListResponse,
} from "@/types/api";

export interface ListDocumentsParams {
  source_type?: DocumentSourceType;
  status?: DocumentStatus;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface UploadDocumentPayload {
  file: File;
  name?: string;
}

export const documentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listDocuments: builder.query<KnowledgeDocumentListResponse, ListDocumentsParams | void>({
      query: (params) => ({
        url: "/documents",
        params: params || undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.documents.map((doc) => ({
                type: "Document" as const,
                id: doc.id,
              })),
              { type: "Document" as const, id: "LIST" },
            ]
          : [{ type: "Document" as const, id: "LIST" }],
    }),
    getDocumentById: builder.query<KnowledgeDocumentDetail, string>({
      query: (documentId) => `/documents/${encodeURIComponent(documentId)}`,
      providesTags: (_result, _error, documentId) => [
        { type: "Document", id: documentId },
      ],
    }),
    getDocumentStatus: builder.query<DocumentStatusResponse, string>({
      query: (documentId) => `/documents/${encodeURIComponent(documentId)}/status`,
      providesTags: (_result, _error, documentId) => [
        { type: "Document", id: documentId },
      ],
    }),
    uploadDocument: builder.mutation<DocumentUploadResponse, UploadDocumentPayload>({
      query: ({ file, name }) => {
        const formData = new FormData();
        formData.append("file", file);
        if (name && name.trim()) {
          formData.append("name", name.trim());
        }
        return {
          url: "/documents/upload",
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: [{ type: "Document", id: "LIST" }],
    }),
    reindexDocument: builder.mutation<KnowledgeDocumentItem, string>({
      query: (documentId) => ({
        url: `/documents/${encodeURIComponent(documentId)}/reindex`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, documentId) => [
        { type: "Document", id: documentId },
        { type: "Document", id: "LIST" },
      ],
    }),
    deleteDocument: builder.mutation<void, string>({
      query: (documentId) => ({
        url: `/documents/${encodeURIComponent(documentId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, documentId) => [
        { type: "Document", id: documentId },
        { type: "Document", id: "LIST" },
        { type: "RagSession", id: "LIST" },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useListDocumentsQuery,
  useGetDocumentByIdQuery,
  useGetDocumentStatusQuery,
  useUploadDocumentMutation,
  useReindexDocumentMutation,
  useDeleteDocumentMutation,
} = documentsApi;
