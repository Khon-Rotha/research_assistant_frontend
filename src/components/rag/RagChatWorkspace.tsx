"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Globe,
  History,
  Layers,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  User,
  Zap,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useAppDispatch } from "@/hooks/useAppStore";
import { baseApi } from "@/services/api/baseApi";
import { useListDocumentsQuery } from "@/services/api/documentsApi";
import {
  streamRagChat,
  streamRagWebAnswer,
  useDeleteRagSessionMutation,
  useGetRagSessionByIdQuery,
  useIndexReportForRagMutation,
  useListRagSessionsQuery,
} from "@/services/api/ragApi";
import type { KnowledgeDocumentItem, RAGChatMessage } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DocumentStatusBadge } from "@/components/rag/DocumentStatusBadge";
import { CitationList } from "@/components/rag/CitationList";
import { FormattedAnswer } from "@/components/rag/FormattedAnswer";
import { ReasoningPanel } from "@/components/rag/ReasoningPanel";
import { cn, detectTextLanguageClient, formatRelativeTime } from "@/lib/utils";

type SourceDepthLevel = "low" | "medium" | "high";

const SOURCE_DEPTH_OPTIONS: ReadonlyArray<{
  key: SourceDepthLevel;
  count: number;
  researchDepth: "quick" | "standard" | "comprehensive";
}> = [
  { key: "low", count: 3, researchDepth: "quick" },
  { key: "medium", count: 5, researchDepth: "standard" },
  { key: "high", count: 10, researchDepth: "comprehensive" },
];

const questionSchema = z.object({
  question: z.string().trim().min(1).max(4000),
});

type QuestionFormValues = z.infer<typeof questionSchema>;

const HISTORY_INITIAL_LIMIT = 8;

interface RagChatWorkspaceProps {
  /** When bound to a specific research report (e.g., inside ReportViewer drawer) */
  fixedReportId?: string;
  fixedReportTitle?: string;
  initialSourceIds?: string[];
  initialSessionId?: string | null;
  compact?: boolean;
  onJumpToReportSection?: (sectionTitle: string) => void;
}

export function RagChatWorkspace({
  fixedReportId,
  fixedReportTitle,
  initialSourceIds,
  initialSessionId = null,
  compact = false,
  onJumpToReportSection,
}: RagChatWorkspaceProps) {
  const locale = useLocale();
  const t = useTranslations("rag.chat");
  const tCommon = useTranslations("common");
  const dispatch = useAppDispatch();

  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>(
    initialSourceIds ?? [],
  );
  const [sourceSearch, setSourceSearch] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    initialSessionId,
  );
  const [localMessages, setLocalMessages] = useState<RAGChatMessage[]>([]);
  const [streamingContent, setStreamingContent] = useState<string>("");
  const [streamingReasoning, setStreamingReasoning] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingStatusText, setStreamingStatusText] = useState<string | null>(null);
  const [sourceDepth, setSourceDepth] = useState<SourceDepthLevel>("medium");
  const [messageDurationsMs, setMessageDurationsMs] = useState<Record<string, number>>({});
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(null);
  const [showSidebarTab, setShowSidebarTab] = useState<"sources" | "history">(
    fixedReportId ? "history" : "sources",
  );

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const tempMsgCounterRef = useRef(0);

  const { data: docsData, isLoading: docsLoading } = useListDocumentsQuery(
    { limit: 100 },
    { skip: Boolean(fixedReportId) },
  );
  const { data: sessionsData } = useListRagSessionsQuery({
    research_report_id: fixedReportId,
    limit: 30,
  });
  const { data: activeSessionDetail } = useGetRagSessionByIdQuery(
    activeSessionId ?? "",
    { skip: !activeSessionId },
  );
  const [deleteSession, { isLoading: isDeleting }] = useDeleteRagSessionMutation();
  const [indexReport, { isLoading: isIndexingReport }] = useIndexReportForRagMutation();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { isValid },
  } = useForm<QuestionFormValues>({
    resolver: zodResolver(questionSchema),
    mode: "onChange",
    defaultValues: { question: "" },
  });

  // Combine server-persisted session messages with any in-flight local messages
  const messages = useMemo(() => {
    const serverMessages =
      activeSessionId && activeSessionDetail?.id === activeSessionId
        ? activeSessionDetail.messages
        : [];
    if (localMessages.length === 0) return serverMessages;
    const seen = new Set(serverMessages.map((m) => m.id));
    const extras = localMessages.filter((m) => !seen.has(m.id));
    return [...serverMessages, ...extras];
  }, [activeSessionId, activeSessionDetail, localMessages]);

  // Auto-index report when opening Report Chat
  useEffect(() => {
    if (!fixedReportId) return;
    let cancelled = false;
    void indexReport({ reportId: fixedReportId })
      .unwrap()
      .then((res) => {
        if (!cancelled) {
          setSelectedSourceIds([res.document.id]);
        }
      })
      .catch(() => {
        // Error surfaces cleanly if user sends a question or Ollama is offline
      });
    return () => {
      cancelled = true;
    };
  }, [fixedReportId, indexReport]);

  // Auto-scroll to latest message or streaming tokens
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent, streamingReasoning, isStreaming]);

  // Cleanup active stream on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const allDocuments = useMemo(
    () => docsData?.documents ?? [],
    [docsData?.documents],
  );
  const readyDocuments = useMemo(
    () => allDocuments.filter((d) => d.status === "ready"),
    [allDocuments],
  );

  const filteredDocuments = useMemo(() => {
    const q = sourceSearch.trim().toLowerCase();
    if (!q) return allDocuments;
    return allDocuments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.original_filename.toLowerCase().includes(q),
    );
  }, [allDocuments, sourceSearch]);

  const reportDocs = useMemo(
    () => filteredDocuments.filter((d) => d.source_type === "research_report"),
    [filteredDocuments],
  );
  const uploadedDocs = useMemo(
    () => filteredDocuments.filter((d) => d.source_type === "uploaded_document"),
    [filteredDocuments],
  );

  const selectedDocObjects = useMemo(() => {
    const set = new Set(selectedSourceIds);
    return allDocuments.filter((d) => set.has(d.id));
  }, [allDocuments, selectedSourceIds]);

  const toggleSource = (doc: KnowledgeDocumentItem) => {
    if (doc.status !== "ready") return;
    setSelectedSourceIds((prev) =>
      prev.includes(doc.id) ? prev.filter((id) => id !== doc.id) : [...prev, doc.id],
    );
  };

  const handleSelectAllReady = () => {
    setSelectedSourceIds(readyDocuments.map((d) => d.id));
  };

  const handleClearSelection = () => {
    setSelectedSourceIds([]);
  };

  const handleNewConversation = () => {
    abortRef.current?.abort();
    setActiveSessionId(null);
    setLocalMessages([]);
    setStreamingContent("");
    setStreamingReasoning("");
    setLastError(null);
    setLastFailedQuestion(null);
  };

  const handleSelectSession = (sessionId: string, sourceIds: string[]) => {
    abortRef.current?.abort();
    setActiveSessionId(sessionId);
    setLocalMessages([]);
    setStreamingContent("");
    setStreamingReasoning("");
    setLastError(null);
    setLastFailedQuestion(null);
    if (!fixedReportId && sourceIds.length > 0) {
      setSelectedSourceIds(sourceIds);
    }
  };

  const sendQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || isStreaming) return;

    if (!fixedReportId && selectedSourceIds.length === 0) {
      toast.error(t("selectSourceWarning"));
      return;
    }

    setLastError(null);
    setLastFailedQuestion(null);
    setIsStreaming(true);
    setStreamingStatusText(null);
    setStreamingContent("");
    setStreamingReasoning("");

    tempMsgCounterRef.current += 1;
    const optimisticUserMsg: RAGChatMessage = {
      id: `temp-user-${tempMsgCounterRef.current}`,
      session_id: activeSessionId ?? "pending",
      role: "user",
      content: question,
      citations: [],
      created_at: new Date().toISOString(),
    };
    setLocalMessages((prev) => [...prev, optimisticUserMsg]);

    const controller = new AbortController();
    abortRef.current = controller;

    const activeDepthOption =
      SOURCE_DEPTH_OPTIONS.find((opt) => opt.key === sourceDepth) ?? SOURCE_DEPTH_OPTIONS[1];
    let resolvedSessionId = activeSessionId;
    try {
      await streamRagChat(
        {
          question,
          session_id: activeSessionId,
          knowledge_source_ids: fixedReportId ? [] : selectedSourceIds,
          research_report_id: fixedReportId ?? null,
          top_k: activeDepthOption.count,
        },
        {
          signal: controller.signal,
          onSession: (ev) => {
            resolvedSessionId = ev.session_id;
            setActiveSessionId(ev.session_id);
            setLocalMessages((prev) =>
              prev.map((m) => (m.id === optimisticUserMsg.id ? ev.user_message : m)),
            );
          },
          onReasoning: (token) => {
            setStreamingReasoning((prev) => prev + token);
          },
          onPromoteToReasoning: (reasoning) => {
            setStreamingReasoning(reasoning);
            setStreamingContent("");
          },
          onToken: (token) => {
            setStreamingContent((prev) => prev + token);
          },
          onDone: (ev) => {
            setLocalMessages((prev) => [...prev, ev.assistant_message]);
            if (typeof ev.duration_ms === "number") {
              setMessageDurationsMs((prev) => ({
                ...prev,
                [ev.assistant_message.id]: ev.duration_ms!,
              }));
            }
            setStreamingContent("");
            setStreamingReasoning("");
            dispatch(
              baseApi.util.invalidateTags([
                { type: "RagSession", id: "LIST" },
                { type: "RagSession", id: ev.session_id },
              ]),
            );
          },
        },
      );
      reset({ question: "" });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      const errMsg = err instanceof Error ? err.message : t("genericError");
      setLastError(errMsg);
      setLastFailedQuestion(question);
      // Roll back optimistic user message if session never persisted it
      if (!resolvedSessionId || resolvedSessionId === activeSessionId) {
        setLocalMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      }
      setStreamingContent("");
      setStreamingReasoning("");
      toast.error(errMsg);
    } finally {
      setIsStreaming(false);
      setStreamingStatusText(null);
      abortRef.current = null;
    }
  };

  const handleWebAnswer = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || isStreaming) return;

    setLastError(null);
    setLastFailedQuestion(null);
    setIsStreaming(true);
    setStreamingStatusText(t("searchingWebAndGenerating"));
    setStreamingContent("");
    setStreamingReasoning("");

    const controller = new AbortController();
    abortRef.current = controller;

    const activeDepthOption =
      SOURCE_DEPTH_OPTIONS.find((opt) => opt.key === sourceDepth) ?? SOURCE_DEPTH_OPTIONS[1];
    try {
      await streamRagWebAnswer(
        {
          question,
          session_id: activeSessionId,
          knowledge_source_ids: fixedReportId ? [] : selectedSourceIds,
          research_report_id: fixedReportId ?? null,
          max_results: activeDepthOption.count,
        },
        {
          signal: controller.signal,
          onSession: (ev) => {
            setActiveSessionId(ev.session_id);
          },
          onStatus: (ev) => {
            if (ev.stage === "searching_web") {
              setStreamingStatusText(t("searchingWebAndGenerating"));
            } else if (ev.stage === "generating_answer") {
              setStreamingStatusText(
                t("webSourcesFoundGenerating", { count: ev.sources_count ?? 0 }),
              );
            }
          },
          onReasoning: (token) => {
            setStreamingReasoning((prev) => prev + token);
          },
          onPromoteToReasoning: (reasoning) => {
            setStreamingReasoning(reasoning);
            setStreamingContent("");
          },
          onToken: (token) => {
            setStreamingContent((prev) => prev + token);
          },
          onDone: (ev) => {
            setActiveSessionId(ev.session_id);
            setLocalMessages((prev) => [...prev, ev.assistant_message]);
            if (typeof ev.duration_ms === "number") {
              setMessageDurationsMs((prev) => ({
                ...prev,
                [ev.assistant_message.id]: ev.duration_ms!,
              }));
            }
            setStreamingContent("");
            setStreamingReasoning("");
            dispatch(
              baseApi.util.invalidateTags([
                { type: "RagSession", id: "LIST" },
                { type: "RagSession", id: ev.session_id },
              ]),
            );
          },
        },
      );
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      const errMsg = err instanceof Error ? err.message : t("webAnswerError");
      setLastError(errMsg);
      setStreamingContent("");
      setStreamingReasoning("");
      toast.error(errMsg);
    } finally {
      setIsStreaming(false);
      setStreamingStatusText(null);
      abortRef.current = null;
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    void handleSubmit((values) => {
      void sendQuestion(values.question);
    })(e);
  };

  const handleCopyMessage = async (msg: RAGChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      toast.success(t("copiedToast"));
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error(t("copyErrorToast"));
    }
  };

  const handleConfirmDeleteSession = async () => {
    if (!confirmDeleteSessionId) return;
    try {
      await deleteSession(confirmDeleteSessionId).unwrap();
      if (activeSessionId === confirmDeleteSessionId) {
        handleNewConversation();
      }
      toast.success(t("sessionDeletedToast"));
    } catch {
      toast.error(t("sessionDeleteErrorToast"));
    } finally {
      setConfirmDeleteSessionId(null);
    }
  };

  const starterPrompts = fixedReportId
    ? [
        t("starters.reportFindings"),
        t("starters.reportLimitations"),
        t("starters.reportSummarize"),
        t("starters.reportEvidence"),
      ]
    : [
        t("starters.docSummarize"),
        t("starters.docKeyPoints"),
        t("starters.docCompare"),
        t("starters.docRisks"),
      ];

  const sessions = useMemo(
    () => sessionsData?.sessions ?? [],
    [sessionsData?.sessions],
  );
  const filteredSessions = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => s.title.toLowerCase().includes(q));
  }, [sessions, historySearch]);
  const visibleSessions = useMemo(
    () =>
      showAllHistory || historySearch.trim().length > 0
        ? filteredSessions
        : filteredSessions.slice(0, HISTORY_INITIAL_LIMIT),
    [filteredSessions, showAllHistory, historySearch],
  );
  const hiddenSessionsCount = Math.max(
    0,
    filteredSessions.length - visibleSessions.length,
  );

  return (
    <div
      className={cn(
        "grid gap-4",
        compact
          ? "h-full grid-cols-1"
          : "grid-cols-1 lg:h-[calc(100vh-10.5rem)] lg:grid-cols-12",
      )}
    >
      {/* Left Panel: Knowledge Sources & Chat History (full-page mode) */}
      {!compact ? (
        <Card className="flex max-h-[420px] min-h-0 flex-col overflow-hidden lg:col-span-4 lg:h-full lg:max-h-none xl:col-span-3">
          <div className="flex items-center border-b border-border-subtle p-2">
            {!fixedReportId ? (
              <button
                type="button"
                onClick={() => setShowSidebarTab("sources")}
                className={cn(
                  "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors",
                  showSidebarTab === "sources"
                    ? "bg-brand-primary text-brand-primary-fg"
                    : "text-fg-secondary hover:bg-bg-muted hover:text-fg-primary",
                )}
              >
                <BookOpen className="h-3.5 w-3.5" />
                {t("sourcesTab")} ({selectedSourceIds.length})
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setShowSidebarTab("history")}
              className={cn(
                "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors",
                showSidebarTab === "history"
                  ? "bg-brand-primary text-brand-primary-fg"
                  : "text-fg-secondary hover:bg-bg-muted hover:text-fg-primary",
              )}
            >
              <History className="h-3.5 w-3.5" />
              {t("historyTab")} ({sessions.length})
            </button>
          </div>

          {showSidebarTab === "sources" && !fixedReportId ? (
            <div className="flex flex-1 flex-col overflow-hidden p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-disabled" />
                <Input
                  value={sourceSearch}
                  onChange={(e) => setSourceSearch(e.target.value)}
                  placeholder={t("filterSourcesPlaceholder")}
                  className="h-8 pl-8 text-xs"
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={handleSelectAllReady}
                  disabled={readyDocuments.length === 0}
                  className="cursor-pointer font-medium text-brand-primary hover:underline disabled:opacity-40"
                >
                  {t("selectAllReady", { count: readyDocuments.length })}
                </button>
                {selectedSourceIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="cursor-pointer text-fg-secondary hover:text-fg-primary"
                  >
                    {t("clearSelection")}
                  </button>
                ) : null}
              </div>

              <div className="mt-3 flex-1 space-y-4 overflow-y-auto pr-1">
                {docsLoading ? (
                  <div className="flex items-center justify-center py-8 text-xs text-fg-secondary">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {tCommon("processing")}
                  </div>
                ) : allDocuments.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border-subtle p-4 text-center text-xs text-fg-secondary">
                    <p>{t("noKnowledgeSources")}</p>
                    <Button asChild size="sm" variant="outline" className="mt-3">
                      <Link href="/library">{t("goToLibrary")}</Link>
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Research Reports category */}
                    {reportDocs.length > 0 ? (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-secondary">
                          {t("reportsCategory")} ({reportDocs.length})
                        </div>
                        {reportDocs.map((doc) => {
                          const checked = selectedSourceIds.includes(doc.id);
                          const disabled = doc.status !== "ready";
                          return (
                            <label
                              key={doc.id}
                              className={cn(
                                "flex cursor-pointer items-start gap-2.5 rounded-lg border p-2 text-xs transition-colors",
                                checked
                                  ? "border-brand-primary/50 bg-brand-primary-light/50"
                                  : "border-border-subtle bg-bg-surface hover:bg-bg-muted/60",
                                disabled && "cursor-not-allowed opacity-60",
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={disabled}
                                onChange={() => toggleSource(doc)}
                                className="mt-0.5 h-3.5 w-3.5 accent-brand-primary"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-medium text-fg-primary">
                                  {doc.name}
                                </div>
                                <div className="mt-1 flex items-center justify-between gap-1">
                                  <span className="text-[11px] text-fg-secondary">
                                    {t("chunksCount", { count: doc.total_chunks })}
                                  </span>
                                  {doc.status !== "ready" ? (
                                    <DocumentStatusBadge status={doc.status} />
                                  ) : null}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    ) : null}

                    {/* Uploaded Documents category */}
                    {uploadedDocs.length > 0 ? (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-secondary">
                          {t("documentsCategory")} ({uploadedDocs.length})
                        </div>
                        {uploadedDocs.map((doc) => {
                          const checked = selectedSourceIds.includes(doc.id);
                          const disabled = doc.status !== "ready";
                          return (
                            <label
                              key={doc.id}
                              className={cn(
                                "flex cursor-pointer items-start gap-2.5 rounded-lg border p-2 text-xs transition-colors",
                                checked
                                  ? "border-brand-primary/50 bg-brand-primary-light/50"
                                  : "border-border-subtle bg-bg-surface hover:bg-bg-muted/60",
                                disabled && "cursor-not-allowed opacity-60",
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={disabled}
                                onChange={() => toggleSource(doc)}
                                className="mt-0.5 h-3.5 w-3.5 accent-brand-primary"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-medium text-fg-primary">
                                  {doc.name}
                                </div>
                                <div className="mt-1 flex items-center justify-between gap-1">
                                  <span className="uppercase text-[10px] text-fg-secondary">
                                    {doc.file_type} · {t("chunksCount", { count: doc.total_chunks })}
                                  </span>
                                  {doc.status !== "ready" ? (
                                    <DocumentStatusBadge status={doc.status} />
                                  ) : null}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleNewConversation}
                className="w-full shrink-0"
              >
                <MessageSquarePlus className="h-4 w-4" />
                {t("newChat")}
              </Button>
              {sessions.length > 0 ? (
                <div className="relative mt-2.5 shrink-0">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-disabled" />
                  <Input
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder={t("filterHistoryPlaceholder")}
                    className="h-8 pl-8 text-xs"
                  />
                </div>
              ) : null}
              <div className="mt-2.5 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
                {sessions.length === 0 ? (
                  <p className="py-8 text-center text-xs text-fg-secondary">
                    {t("noHistory")}
                  </p>
                ) : filteredSessions.length === 0 ? (
                  <p className="py-8 text-center text-xs text-fg-secondary">
                    {t("noMatchingHistory")}
                  </p>
                ) : (
                  <>
                    {visibleSessions.map((sess) => {
                      const isActive = sess.id === activeSessionId;
                      return (
                        <div
                          key={sess.id}
                          className={cn(
                            "group flex min-w-0 items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors",
                            isActive
                              ? "border-brand-primary/50 bg-brand-primary-light/60"
                              : "border-border-subtle bg-bg-surface hover:bg-bg-muted",
                          )}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleSelectSession(sess.id, sess.knowledge_source_ids)
                            }
                            title={sess.title}
                            className="min-w-0 flex-1 cursor-pointer text-left"
                          >
                            <div className="truncate font-medium text-fg-primary">
                              {sess.title}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-fg-secondary">
                              {t("messagesCount", { count: sess.message_count })} ·{" "}
                              {formatRelativeTime(sess.updated_at, locale)}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSessionId(sess.id)}
                            aria-label={t("deleteConversation")}
                            className="shrink-0 cursor-pointer rounded p-1 text-fg-secondary opacity-70 transition-colors hover:bg-semantic-error/10 hover:text-semantic-error group-hover:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                    {!historySearch.trim() && filteredSessions.length > HISTORY_INITIAL_LIMIT ? (
                      <button
                        type="button"
                        onClick={() => setShowAllHistory((prev) => !prev)}
                        className="mt-1 w-full cursor-pointer rounded-lg border border-dashed border-border-subtle py-1.5 text-center text-[11px] font-medium text-brand-primary transition-colors hover:bg-bg-muted"
                      >
                        {showAllHistory
                          ? t("showLessHistory")
                          : t("showMoreHistory", { count: hiddenSessionsCount })}
                      </button>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          )}
        </Card>
      ) : null}

      {/* Main Chat Panel */}
      <Card
        className={cn(
          "flex min-h-0 flex-col overflow-hidden",
          compact
            ? "h-full border-0 shadow-none"
            : "min-h-[540px] lg:col-span-8 lg:h-full lg:min-h-0 xl:col-span-9",
        )}
      >
        {/* Chat Header */}
        {!compact ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-brand-primary" />
                <h2 className="truncate text-sm font-semibold text-fg-primary">
                  {fixedReportTitle ? t("reportChatTitle") : t("title")}
                </h2>
                {isIndexingReport ? (
                  <Badge variant="outline" className="gap-1 text-[11px]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    {t("indexingReport")}
                  </Badge>
                ) : null}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-fg-secondary">
                {fixedReportTitle ? (
                  <Badge variant="primary" className="max-w-[320px] truncate">
                    {fixedReportTitle}
                  </Badge>
                ) : selectedDocObjects.length > 0 ? (
                  <>
                    <span>{t("activeSources")}:</span>
                    {selectedDocObjects.slice(0, 3).map((d) => (
                      <Badge key={d.id} variant="secondary" className="max-w-[160px] truncate">
                        {d.name}
                      </Badge>
                    ))}
                    {selectedDocObjects.length > 3 ? (
                      <Badge variant="outline">
                        +{selectedDocObjects.length - 3}
                      </Badge>
                    ) : null}
                  </>
                ) : (
                  <span>{t("selectSourcesPrompt")}</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {messages.length > 0 ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (activeSessionId) {
                      setConfirmDeleteSessionId(activeSessionId);
                    } else {
                      handleNewConversation();
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t("clearChat")}
                </Button>
              ) : null}
              <Button variant="outline" size="sm" onClick={handleNewConversation}>
                <MessageSquarePlus className="h-3.5 w-3.5" />
                {t("newChat")}
              </Button>
            </div>
          </div>
        ) : isIndexingReport || messages.length > 0 ? (
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface px-3 py-2">
            <div>
              {isIndexingReport ? (
                <Badge variant="outline" className="gap-1 text-[11px]">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {t("indexingReport")}
                </Badge>
              ) : null}
            </div>
            {messages.length > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => {
                  if (activeSessionId) {
                    setConfirmDeleteSessionId(activeSessionId);
                  } else {
                    handleNewConversation();
                  }
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t("clearChat")}
              </Button>
            ) : null}
          </div>
        ) : null}

        {/* Message List */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-bg-app/40 p-4">
          {messages.length === 0 && !isStreaming ? (
            <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-primary-light text-brand-primary">
                <Bot className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-fg-primary">
                {fixedReportTitle ? t("emptyReportTitle") : t("emptyTitle")}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-fg-secondary">
                {fixedReportTitle
                  ? t("emptyReportDescription")
                  : t("emptyDescription")}
              </p>
              <div className="mt-5 grid w-full gap-2 sm:grid-cols-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      setValue("question", prompt, { shouldValidate: true });
                      void sendQuestion(prompt);
                    }}
                    className="cursor-pointer rounded-lg border border-border-subtle bg-bg-surface p-3 text-left text-xs text-fg-primary transition-colors hover:border-brand-primary/50 hover:bg-brand-primary-light/30"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {messages.map((msg, msgIdx) => {
            const isUser = msg.role === "user";
            const msgLang = detectTextLanguageClient(msg.content);
            const isDontKnow =
              !isUser &&
              msg.citations.length === 0 &&
              /^(i don'?t know|ខ្ញុំមិនដឹង)/i.test(msg.content.trim());
            const precedingUserQuestion = isDontKnow
              ? [...messages.slice(0, msgIdx)]
                  .reverse()
                  .find((m) => m.role === "user")
                  ?.content.trim()
              : undefined;
            const activeDepthOption =
              SOURCE_DEPTH_OPTIONS.find((opt) => opt.key === sourceDepth) ??
              SOURCE_DEPTH_OPTIONS[1];
            const isWebAnswer =
              !isUser && msg.citations.some((c) => c.source_type === "web_search");
            const durationMs = messageDurationsMs[msg.id];
            const researchHref = precedingUserQuestion
              ? `/research/new?topic=${encodeURIComponent(precedingUserQuestion.slice(0, 300))}&depth=${activeDepthOption.researchDepth}&max_sources=${activeDepthOption.count}`
              : `/research/new?depth=${activeDepthOption.researchDepth}&max_sources=${activeDepthOption.count}`;
            return (
              <div
                key={msg.id}
                className={cn(
                  "flex gap-3",
                  isUser ? "justify-end" : "justify-start",
                )}
              >
                {!isUser ? (
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                      isWebAnswer
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-brand-primary-light text-brand-primary",
                    )}
                  >
                    {isWebAnswer ? (
                      <Globe className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </div>
                ) : null}

                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-[var(--shadow-xs)]",
                    isUser
                      ? "bg-brand-primary text-brand-primary-fg"
                      : "border border-border-subtle bg-bg-surface text-fg-primary",
                    !isUser && isWebAnswer && "border-emerald-500/30",
                    msgLang === "km" ? "font-km" : "font-en",
                  )}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  ) : (
                    <>
                      {/* 1. Highlighted Reasoning Path (when model produced reasoning) */}
                      {msg.reasoning ? (
                        <ReasoningPanel reasoning={msg.reasoning} defaultExpanded />
                      ) : null}

                      {/* 2. Highlighted Final Answer Path */}
                      <div
                        className={cn(
                          "rounded-xl border border-l-4 p-3",
                          isWebAnswer
                            ? "border-emerald-500/30 border-l-emerald-500 bg-emerald-500/[0.04]"
                            : "border-brand-primary/25 border-l-brand-primary bg-brand-primary-light/20",
                        )}
                      >
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle/70 pb-1.5 text-[11px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold tracking-wide",
                                isWebAnswer
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                  : "bg-brand-primary/15 text-brand-primary",
                              )}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {t("finalAnswerLabel")}
                            </span>
                            {!isDontKnow && msg.citations.length > 0 ? (
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
                                  isWebAnswer
                                    ? "bg-bg-surface text-emerald-700 dark:text-emerald-300"
                                    : "bg-bg-surface text-fg-secondary",
                                )}
                              >
                                {isWebAnswer ? (
                                  <Globe className="h-3 w-3" />
                                ) : (
                                  <Sparkles className="h-3 w-3 text-brand-primary" />
                                )}
                                {isWebAnswer ? t("webAnswerBadge") : t("groundedAnswerBadge")}
                              </span>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-2 text-fg-secondary">
                            {msg.citations.length > 0 ? (
                              <span className="inline-flex items-center gap-1">
                                <Layers className="h-3 w-3" />
                                {t("usedSourcesCount", { count: msg.citations.length })}
                              </span>
                            ) : null}
                            {durationMs != null ? (
                              <span className="inline-flex items-center gap-0.5 font-medium text-fg-secondary">
                                <Zap className="h-3 w-3 text-amber-500" />
                                {(durationMs / 1000).toFixed(1)}s
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <FormattedAnswer content={msg.content} citations={msg.citations} />

                        {isDontKnow ? (
                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border-subtle/70 pt-2.5">
                            <Button size="sm" variant="outline" asChild className="gap-1.5">
                              <Link href={researchHref}>
                                <Compass className="h-3.5 w-3.5 text-brand-primary" />
                                {t("researchThisTopic")}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </Button>
                            {precedingUserQuestion ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="default"
                                disabled={isStreaming}
                                onClick={() => void handleWebAnswer(precedingUserQuestion)}
                                title={t("answerFromWebTooltip")}
                                className="gap-1.5"
                              >
                                <Globe className="h-3.5 w-3.5" />
                                {t("answerFromWeb")}
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <CitationList
                        citations={msg.citations}
                        onJumpToReportSection={onJumpToReportSection}
                      />
                      <div className="mt-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyMessage(msg)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-fg-secondary transition-colors hover:bg-bg-muted hover:text-fg-primary"
                        >
                          {copiedId === msg.id ? (
                            <Check className="h-3 w-3 text-brand-primary" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedId === msg.id ? t("copied") : t("copyAnswer")}
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {isUser ? (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bg-muted text-fg-secondary">
                    <User className="h-4 w-4" />
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* Streaming assistant turn */}
          {isStreaming ? (
            <div className="flex justify-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-primary-light text-brand-primary">
                <Bot className="h-4 w-4" />
              </div>
              <div className="max-w-[85%] rounded-2xl border border-border-subtle bg-bg-surface px-4 py-3 text-sm text-fg-primary shadow-[var(--shadow-xs)]">
                {streamingReasoning ? (
                  <ReasoningPanel
                    reasoning={streamingReasoning}
                    isStreaming={!streamingContent}
                    defaultExpanded
                  />
                ) : null}
                {streamingContent ? (
                  <div className="rounded-xl border border-brand-primary/25 border-l-4 border-l-brand-primary bg-brand-primary-light/20 p-3">
                    <div className="mb-2 flex items-center gap-1.5 border-b border-border-subtle/70 pb-1.5 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary/15 px-2 py-0.5 font-bold tracking-wide text-brand-primary">
                        <CheckCircle2 className="h-3 w-3" />
                        {t("finalAnswerLabel")}
                      </span>
                    </div>
                    <FormattedAnswer content={streamingContent} isStreaming />
                  </div>
                ) : !streamingReasoning ? (
                  <div className="flex items-center gap-2 text-xs text-fg-secondary">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-primary" />
                    {streamingStatusText ?? t("retrievingAndGenerating")}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Error banner with Retry */}
          {lastError ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-semantic-error/30 bg-semantic-error/10 p-3 text-xs text-semantic-error">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{lastError}</span>
              </div>
              {lastFailedQuestion ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void sendQuestion(lastFailedQuestion)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {tCommon("retry")}
                </Button>
              ) : null}
            </div>
          ) : null}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={handleFormSubmit}
          className="border-t border-border-subtle bg-bg-surface p-3"
        >
          {/* Source Depth Selector Bar (Low = 3, Medium = 5, High = 10) */}
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-fg-secondary">
                <Layers className="h-3.5 w-3.5 text-brand-primary" />
                {t("sourceDepth.label")}:
              </span>
              <div
                role="radiogroup"
                aria-label={t("sourceDepth.label")}
                className="inline-flex items-center rounded-lg border border-border-subtle bg-bg-app p-0.5"
              >
                {SOURCE_DEPTH_OPTIONS.map((opt) => {
                  const active = sourceDepth === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={isStreaming}
                      onClick={() => setSourceDepth(opt.key)}
                      title={t(`sourceDepth.${opt.key}Hint`)}
                      className={cn(
                        "inline-flex cursor-pointer items-center justify-center rounded-md px-3 py-1 text-[11px] font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50",
                        active
                          ? "bg-brand-primary text-brand-primary-fg shadow-xs"
                          : "text-fg-secondary hover:bg-bg-muted hover:text-fg-primary",
                      )}
                    >
                      {t(`sourceDepth.${opt.key}`)}
                    </button>
                  );
                })}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-fg-secondary">
              <Zap className="h-3 w-3 text-amber-500" />
              {t(`sourceDepth.${sourceDepth}Hint`)}
            </span>
          </div>

          <div className="flex items-end gap-2">
            <Textarea
              {...register("question")}
              rows={2}
              placeholder={
                fixedReportTitle
                  ? t("reportInputPlaceholder")
                  : t("inputPlaceholder")
              }
              disabled={isStreaming}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmit((values) => {
                    void sendQuestion(values.question);
                  })();
                }
              }}
              className="min-h-[44px] max-h-36 flex-1 resize-none text-sm"
            />
            <Button
              type="submit"
              disabled={!isValid || isStreaming || (!fixedReportId && selectedSourceIds.length === 0)}
              className="h-11 shrink-0 px-4"
            >
              {isStreaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">{t("send")}</span>
            </Button>
          </div>
          <p className="mt-1.5 text-[11px] text-fg-secondary">
            {t("composerHint")}
          </p>
        </form>
      </Card>

      <ConfirmDialog
        open={Boolean(confirmDeleteSessionId)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteSessionId(null);
        }}
        title={t("clearConfirmTitle")}
        description={t("clearConfirmDescription")}
        confirmLabel={tCommon("delete")}
        cancelLabel={tCommon("cancel")}
        destructive
        loading={isDeleting}
        onConfirm={() => void handleConfirmDeleteSession()}
      />
    </div>
  );
}
