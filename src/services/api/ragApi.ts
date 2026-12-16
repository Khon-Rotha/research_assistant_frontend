import {
  API_BASE_URL,
  baseApi,
  getCsrfToken,
  setCsrfToken,
} from "@/services/api/baseApi";
import type {
  RAGChatMessage,
  RAGChatRequest,
  RAGChatResponse,
  RAGChatSessionDetail,
  RAGChatSessionListResponse,
  RAGCitation,
  RAGWebAnswerRequest,
  ReportIndexResponse,
} from "@/types/api";

export interface ListRagSessionsParams {
  research_report_id?: string;
  limit?: number;
  offset?: number;
}

export const ragApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    sendRagChat: builder.mutation<RAGChatResponse, RAGChatRequest>({
      query: (body) => ({
        url: "/rag/chat",
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, arg) => [
        { type: "RagSession", id: "LIST" },
        ...(arg.session_id
          ? [{ type: "RagSession" as const, id: arg.session_id }]
          : []),
      ],
    }),
    listRagSessions: builder.query<RAGChatSessionListResponse, ListRagSessionsParams | void>({
      query: (params) => ({
        url: "/rag/sessions",
        params: params || undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.sessions.map((s) => ({
                type: "RagSession" as const,
                id: s.id,
              })),
              { type: "RagSession" as const, id: "LIST" },
            ]
          : [{ type: "RagSession" as const, id: "LIST" }],
    }),
    getRagSessionById: builder.query<RAGChatSessionDetail, string>({
      query: (sessionId) => `/rag/sessions/${encodeURIComponent(sessionId)}`,
      providesTags: (_result, _error, sessionId) => [
        { type: "RagSession", id: sessionId },
      ],
    }),
    deleteRagSession: builder.mutation<void, string>({
      query: (sessionId) => ({
        url: `/rag/sessions/${encodeURIComponent(sessionId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, sessionId) => [
        { type: "RagSession", id: sessionId },
        { type: "RagSession", id: "LIST" },
      ],
    }),
    indexReportForRag: builder.mutation<
      ReportIndexResponse,
      { reportId: string; force?: boolean }
    >({
      query: ({ reportId, force = false }) => ({
        url: `/rag/reports/${encodeURIComponent(reportId)}/index`,
        method: "POST",
        params: force ? { force: true } : undefined,
      }),
      invalidatesTags: [{ type: "Document", id: "LIST" }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useSendRagChatMutation,
  useListRagSessionsQuery,
  useGetRagSessionByIdQuery,
  useDeleteRagSessionMutation,
  useIndexReportForRagMutation,
} = ragApi;

export interface RagStreamSessionEvent {
  session_id: string;
  session_title: string;
  knowledge_source_ids: string[];
  user_message: RAGChatMessage;
}

export interface RagStreamDoneEvent {
  session_id: string;
  assistant_message: RAGChatMessage;
  citations: RAGCitation[];
  retrieved_chunks_count: number;
  has_sufficient_context: boolean;
  duration_ms?: number;
}

export interface RagStreamStatusEvent {
  stage: "searching_web" | "generating_answer";
  sources_count?: number;
}

export interface RagStreamHandlers {
  onSession?: (event: RagStreamSessionEvent) => void;
  onStatus?: (event: RagStreamStatusEvent) => void;
  onReasoning?: (token: string) => void;
  onPromoteToReasoning?: (reasoning: string) => void;
  onToken?: (token: string) => void;
  onDone?: (event: RagStreamDoneEvent) => void;
  signal?: AbortSignal;
}

async function streamRagEndpoint(
  endpointPath: string,
  payload: object,
  handlers: RagStreamHandlers,
): Promise<void> {
  const executeFetch = async () => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    };
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
    return fetch(`${API_BASE_URL}${endpointPath}`, {
      method: "POST",
      credentials: "include",
      headers,
      body: JSON.stringify(payload),
      signal: handlers.signal,
    });
  };

  let response = await executeFetch();
  if (response.status === 401) {
    const csrfToken = getCsrfToken();
    const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: csrfToken ? { "X-CSRF-Token": csrfToken } : undefined,
    });
    if (refreshRes.ok) {
      try {
        const refreshData = (await refreshRes.json()) as { csrf_token?: string };
        if (refreshData.csrf_token) {
          setCsrfToken(refreshData.csrf_token);
        }
      } catch {
        // Ignore non-JSON body
      }
      response = await executeFetch();
    }
  }

  if (!response.ok || !response.body) {
    let errorMessage = `Request failed (${response.status})`;
    try {
      const json = (await response.json()) as { message?: string };
      if (json.message) errorMessage = json.message;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(errorMessage);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  const processBlock = (block: string) => {
    let eventName = "message";
    const dataLines: string[] = [];
    for (const line of block.split("\n")) {
      const trimmed = line.trimEnd();
      if (trimmed.startsWith("event:")) {
        eventName = trimmed.slice(6).trim();
      } else if (trimmed.startsWith("data:")) {
        dataLines.push(trimmed.slice(5).trim());
      }
    }
    if (dataLines.length === 0) return;
    const rawData = dataLines.join("\n");
    const parsed = JSON.parse(rawData) as Record<string, unknown>;

    if (eventName === "error") {
      throw new Error(String(parsed.message || "RAG streaming failed."));
    }
    if (eventName === "session") {
      handlers.onSession?.(parsed as unknown as RagStreamSessionEvent);
    } else if (eventName === "status") {
      handlers.onStatus?.(parsed as unknown as RagStreamStatusEvent);
    } else if (eventName === "reasoning") {
      handlers.onReasoning?.(String(parsed.token || ""));
    } else if (eventName === "promote_to_reasoning") {
      handlers.onPromoteToReasoning?.(String(parsed.reasoning || ""));
    } else if (eventName === "token") {
      handlers.onToken?.(String(parsed.token || ""));
    } else if (eventName === "done") {
      handlers.onDone?.(parsed as unknown as RagStreamDoneEvent);
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      if (part.trim()) {
        processBlock(part);
      }
    }
  }

  if (buffer.trim()) {
    processBlock(buffer);
  }
}

/**
 * Streams a RAG answer over Server-Sent Events (SSE) using the same cookie auth
 * and CSRF header as RTK Query. Automatically retries once after token refresh on 401.
 */
export async function streamRagChat(
  payload: RAGChatRequest,
  handlers: RagStreamHandlers,
): Promise<void> {
  return streamRagEndpoint("/rag/chat/stream", payload, handlers);
}

/**
 * Streams a live web-searched answer with cited web resources over Server-Sent Events (SSE).
 */
export async function streamRagWebAnswer(
  payload: RAGWebAnswerRequest,
  handlers: RagStreamHandlers,
): Promise<void> {
  return streamRagEndpoint("/rag/chat/web-answer/stream", payload, handlers);
}
