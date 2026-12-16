"use client";

import React, { useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  BookOpen,
  CheckSquare,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Square,
  Trash2,
  Upload,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { getDocumentDownloadUrl } from "@/services/api/baseApi";
import {
  useDeleteDocumentMutation,
  useGetDocumentByIdQuery,
  useListDocumentsQuery,
  useReindexDocumentMutation,
  useUploadDocumentMutation,
} from "@/services/api/documentsApi";
import type { DocumentSourceType, KnowledgeDocumentItem } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DocumentStatusBadge } from "@/components/rag/DocumentStatusBadge";
import { cn, extractApiErrorMessage, formatDateTime } from "@/lib/utils";

const ALLOWED_EXTS = new Set(["pdf", "docx", "txt"]);
const MAX_UPLOAD_MB = 20;
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function KnowledgeLibraryPage() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("rag.library");
  const tCommon = useTranslations("common");
  const tErr = useTranslations("common.errors");

  const [activeTab, setActiveTab] = useState<"all" | DocumentSourceType>("all");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customName, setCustomName] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [detailDocId, setDetailDocId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeDocumentItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { data: initialData, isLoading, refetch } = useListDocumentsQuery(
    {
      source_type: activeTab === "all" ? undefined : activeTab,
      search: search.trim() || undefined,
      limit: 100,
    },
    { pollingInterval: 3500 },
  );

  const { data: detailDoc, isLoading: detailLoading } = useGetDocumentByIdQuery(
    detailDocId ?? "",
    { skip: !detailDocId },
  );

  const [uploadDocument, { isLoading: isUploading }] = useUploadDocumentMutation();
  const [reindexDocument, { isLoading: isReindexing }] = useReindexDocumentMutation();
  const [deleteDocument, { isLoading: isDeleting }] = useDeleteDocumentMutation();

  const documents = useMemo(
    () => initialData?.documents ?? [],
    [initialData?.documents],
  );

  const reportCount = useMemo(
    () => documents.filter((d) => d.source_type === "research_report").length,
    [documents],
  );
  const uploadedCount = useMemo(
    () => documents.filter((d) => d.source_type === "uploaded_document").length,
    [documents],
  );

  const handleFileChosen = (file: File | null) => {
    setFileError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTS.has(ext)) {
      setFileError(t("unsupportedFileError"));
      setSelectedFile(null);
      return;
    }
    if (file.size === 0) {
      setFileError(t("emptyFileError"));
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setFileError(t("fileTooLargeError", { maxMb: MAX_UPLOAD_MB }));
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    if (!customName.trim()) {
      setCustomName(file.name.replace(/\.[^.]+$/, ""));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setFileError(t("chooseFileFirst"));
      return;
    }
    try {
      const res = await uploadDocument({
        file: selectedFile,
        name: customName.trim() || undefined,
      }).unwrap();
      toast.success(res.duplicate ? t("duplicateUploadToast") : t("uploadStartedToast"));
      setUploadOpen(false);
      setSelectedFile(null);
      setCustomName("");
      setFileError(null);
    } catch (err) {
      const msg = extractApiErrorMessage(err, t("uploadFailedToast"), tErr("network"));
      setFileError(msg);
      toast.error(msg);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDocument(deleteTarget.id).unwrap();
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      toast.success(t("deletedToast"));
    } catch (err) {
      toast.error(extractApiErrorMessage(err, t("deleteErrorToast"), tErr("network")));
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleReindex = async (doc: KnowledgeDocumentItem) => {
    try {
      await reindexDocument(doc.id).unwrap();
      toast.success(t("reindexStartedToast"));
    } catch (err) {
      toast.error(extractApiErrorMessage(err, t("reindexErrorToast"), tErr("network")));
    }
  };

  const toggleSelect = (doc: KnowledgeDocumentItem) => {
    if (doc.status !== "ready") return;
    setSelectedIds((prev) =>
      prev.includes(doc.id) ? prev.filter((id) => id !== doc.id) : [...prev, doc.id],
    );
  };

  const handleChatWithSelected = () => {
    if (selectedIds.length === 0) return;
    router.push(`/chat?sources=${encodeURIComponent(selectedIds.join(","))}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg-primary">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-fg-secondary">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 ? (
            <Button onClick={handleChatWithSelected}>
              <MessageSquare className="h-4 w-4" />
              {t("chatWithSelected", { count: selectedIds.length })}
            </Button>
          ) : null}
          <Button
            variant={selectedIds.length > 0 ? "outline" : "default"}
            onClick={() => setUploadOpen(true)}
          >
            <Upload className="h-4 w-4" />
            {t("uploadButton")}
          </Button>
        </div>
      </div>

      {/* Category Tabs & Search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-lg border border-border-subtle bg-bg-surface p-1">
          {(
            [
              { key: "all", label: t("tabs.all"), count: documents.length },
              {
                key: "research_report",
                label: t("tabs.reports"),
                count: activeTab === "all" ? reportCount : undefined,
              },
              {
                key: "uploaded_document",
                label: t("tabs.documents"),
                count: activeTab === "all" ? uploadedCount : undefined,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                activeTab === tab.key
                  ? "bg-brand-primary text-brand-primary-fg shadow-[var(--shadow-xs)]"
                  : "text-fg-secondary hover:text-fg-primary",
              )}
            >
              {tab.label}
              {tab.count !== undefined ? ` (${tab.count})` : ""}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-disabled" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="pl-9"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            title={t("refresh")}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Document Grid / List */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setUploadOpen(true)}>
                <Upload className="h-4 w-4" />
                {t("uploadButton")}
              </Button>
              <Button variant="outline" asChild>
                <Link href="/research/new">{t("startResearchButton")}</Link>
              </Button>
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {documents.map((doc) => {
            const isSelected = selectedIds.includes(doc.id);
            const isReady = doc.status === "ready";
            const isReport = doc.source_type === "research_report";

            return (
              <Card
                key={doc.id}
                className={cn(
                  "flex flex-col justify-between transition-all",
                  isSelected && "border-brand-primary ring-1 ring-brand-primary/30",
                )}
              >
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <button
                        type="button"
                        disabled={!isReady}
                        onClick={() => toggleSelect(doc)}
                        aria-label={t("selectForChat")}
                        className="mt-0.5 shrink-0 cursor-pointer text-brand-primary disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        {isSelected ? (
                          <CheckSquare className="h-4 w-4" />
                        ) : (
                          <Square className="h-4 w-4 text-fg-secondary" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {isReport ? (
                            <BookOpen className="h-4 w-4 shrink-0 text-brand-primary" />
                          ) : (
                            <FileText className="h-4 w-4 shrink-0 text-brand-secondary" />
                          )}
                          <h3 className="truncate text-sm font-semibold text-fg-primary">
                            {doc.name}
                          </h3>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-fg-secondary">
                          {doc.original_filename}
                        </p>
                      </div>
                    </div>
                    <DocumentStatusBadge status={doc.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-fg-secondary">
                    <Badge variant={isReport ? "primary" : "secondary"}>
                      {isReport ? t("badgeReport") : doc.file_type.toUpperCase()}
                    </Badge>
                    <span>{formatFileSize(doc.file_size)}</span>
                    <span>·</span>
                    <span>{t("chunksCount", { count: doc.total_chunks })}</span>
                    {doc.page_count ? (
                      <>
                        <span>·</span>
                        <span>{t("pagesCount", { count: doc.page_count })}</span>
                      </>
                    ) : null}
                  </div>

                  {doc.status === "failed" && doc.error_message ? (
                    <div className="rounded-lg border border-semantic-error/30 bg-semantic-error/10 p-2 text-xs text-semantic-error">
                      {doc.error_message}
                    </div>
                  ) : null}

                  <div className="text-[11px] text-fg-secondary">
                    {t("uploadedAt", { time: formatDateTime(doc.created_at, locale) })}
                  </div>
                </CardContent>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-bg-app/40 px-4 py-2.5">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDetailDocId(doc.id)}
                      title={t("viewDetails")}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {t("details")}
                    </Button>
                    {isReport && doc.research_report_id ? (
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/reports/${doc.research_report_id}`}>
                          <ExternalLink className="h-3.5 w-3.5" />
                          {tCommon("open")}
                        </Link>
                      </Button>
                    ) : (
                      <Button variant="ghost" size="sm" asChild>
                        <a
                          href={getDocumentDownloadUrl(doc.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {tCommon("open")}
                        </a>
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {doc.status === "failed" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isReindexing}
                        onClick={() => void handleReindex(doc)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {t("reindex")}
                      </Button>
                    ) : null}
                    {isReady ? (
                      <Button size="sm" asChild>
                        <Link href={`/chat?sources=${encodeURIComponent(doc.id)}`}>
                          <MessageSquare className="h-3.5 w-3.5" />
                          {t("chat")}
                        </Link>
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(doc)}
                      aria-label={tCommon("delete")}
                      className="text-fg-secondary hover:bg-semantic-error/10 hover:text-semantic-error"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Upload Document Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("uploadModalTitle")}</DialogTitle>
            <DialogDescription>
              {t("uploadModalDescription", { maxMb: MAX_UPLOAD_MB })}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files?.[0] ?? null;
                handleFileChosen(dropped);
              }}
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border-subtle bg-bg-app/50 p-6 text-center transition-colors hover:border-brand-primary/50"
            >
              <Upload className="h-8 w-8 text-brand-primary" />
              <p className="mt-2 text-sm font-medium text-fg-primary">
                {selectedFile ? selectedFile.name : t("dropzoneTitle")}
              </p>
              <p className="mt-1 text-xs text-fg-secondary">
                {selectedFile
                  ? formatFileSize(selectedFile.size)
                  : t("dropzoneHint", { maxMb: MAX_UPLOAD_MB })}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                className="hidden"
                onChange={(e) => handleFileChosen(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-fg-secondary">
                {t("displayNameLabel")}
              </label>
              <Input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={t("displayNamePlaceholder")}
                maxLength={260}
              />
            </div>

            {fileError ? (
              <div className="rounded-lg border border-semantic-error/30 bg-semantic-error/10 p-2.5 text-xs text-semantic-error">
                {fileError}
              </div>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUploadOpen(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" disabled={isUploading || !selectedFile}>
                {isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {isUploading ? t("uploading") : t("uploadConfirm")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Document Detail Dialog */}
      <Dialog
        open={Boolean(detailDocId)}
        onOpenChange={(open) => {
          if (!open) setDetailDocId(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detailDoc?.name ?? t("details")}</DialogTitle>
            <DialogDescription>
              {detailDoc?.original_filename ?? ""}
            </DialogDescription>
          </DialogHeader>

          {detailLoading || !detailDoc ? (
            <div className="space-y-2 py-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <DocumentStatusBadge status={detailDoc.status} />
                <Badge variant="outline">{detailDoc.file_type.toUpperCase()}</Badge>
                <Badge variant="secondary">
                  {t("chunksCount", { count: detailDoc.total_chunks })}
                </Badge>
                {detailDoc.page_count ? (
                  <Badge variant="outline">
                    {t("pagesCount", { count: detailDoc.page_count })}
                  </Badge>
                ) : null}
                <span className="text-fg-secondary">
                  {formatFileSize(detailDoc.file_size)}
                </span>
              </div>

              {detailDoc.error_message ? (
                <div className="rounded-lg border border-semantic-error/30 bg-semantic-error/10 p-3 text-xs text-semantic-error">
                  {detailDoc.error_message}
                </div>
              ) : null}

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-fg-secondary">
                  {t("indexedChunksPreview")}
                </h4>
                {detailDoc.preview_chunks.length === 0 ? (
                  <p className="text-xs text-fg-secondary">{t("noChunksYet")}</p>
                ) : (
                  <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                    {detailDoc.preview_chunks.map((chunk, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-border-subtle bg-bg-app/60 p-3 text-xs leading-relaxed text-fg-secondary"
                      >
                        <div className="mb-1 text-[10px] font-semibold uppercase text-brand-primary">
                          #{idx + 1}
                        </div>
                        <p className="line-clamp-4 whitespace-pre-wrap">{chunk}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => void handleReindex(detailDoc)}
                  disabled={isReindexing}
                >
                  <RefreshCw className="h-4 w-4" />
                  {t("reindex")}
                </Button>
                {detailDoc.status === "ready" ? (
                  <Button asChild>
                    <Link href={`/chat?sources=${encodeURIComponent(detailDoc.id)}`}>
                      <MessageSquare className="h-4 w-4" />
                      {t("chat")}
                    </Link>
                  </Button>
                ) : null}
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("deleteConfirmTitle")}
        description={t("deleteConfirmDescription", {
          name: deleteTarget?.name ?? "",
        })}
        confirmLabel={tCommon("delete")}
        cancelLabel={tCommon("cancel")}
        destructive
        loading={isDeleting}
        onConfirm={() => void handleDeleteConfirm()}
      />
    </div>
  );
}
