/**
 * Exact TypeScript contracts matching the FastAPI backend Pydantic schemas
 * in backend/app/schemas/{common,research,report,source}.py.
 */

export type ResearchStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type ReportStatus = "pending" | "completed" | "failed";

export interface ApiErrorResponse {
  error_code: string;
  message: string;
  details?: Record<string, unknown>;
  timestamp?: string;
}

export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
  timestamp: string;
}

export interface OllamaHealthResponse {
  status: string;
  base_url: string;
  configured_model: string;
  model_available: boolean;
  embedding_model?: string | null;
  embedding_model_available?: boolean | null;
  available_models: string[];
  detail: string | null;
}

export interface SearchHealthResponse {
  status: string;
  provider: string;
  configured: boolean;
  reachable: boolean;
  detail: string | null;
}

export interface ResearchPlan {
  topic: string;
  objective: string;
  scope?: string;
  specific_objectives?: string[];
  research_questions: string[];
  subtopics?: string[];
  key_concepts?: string[];
  search_queries: string[];
  question_search_queries?: Record<string, string[]>;
  information_requirements: string[];
  research_steps: string[];
  expected_report_sections: string[];
}

export type ReportLanguageOption = "auto" | "en" | "km";
export type SupportedLanguage = "en" | "km";

export interface ResearchPlanRequest {
  topic: string;
  report_language?: ReportLanguageOption;
}

export interface ResearchPlanResponse {
  plan: ResearchPlan;
}

export interface ResearchRunRequest {
  topic: string;
  objective?: string;
  max_sources?: number;
  generate_pdf?: boolean;
  generate_docx?: boolean;
  report_language?: ReportLanguageOption;
}

export interface ResearchRunResponse {
  session_id: string;
  topic: string;
  report_language?: SupportedLanguage;
  status: ResearchStatus;
  message: string;
  created_at: string;
}

export interface ResearchSession {
  id: string;
  topic: string;
  objective: string | null;
  report_language?: SupportedLanguage;
  status: ResearchStatus;
  progress_message: string | null;
  current_iteration: number;
  max_iterations: number;
  error_message: string | null;
  plan: ResearchPlan | null;
  sources_count: number;
  has_report: boolean;
  report_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResearchSessionListResponse {
  total: number;
  limit: number;
  offset: number;
  sessions: ResearchSession[];
}

export interface ResearchCancelResponse {
  session_id: string;
  status: ResearchStatus;
  message: string;
}

export interface SourceItem {
  id: string;
  research_session_id: string;
  session_topic?: string | null;
  title: string;
  url: string;
  snippet: string | null;
  extracted_content: string | null;
  source_score: number | null;
  publication_date: string | null;
  created_at: string;
}

export interface SourceListResponse {
  session_id?: string | null;
  total: number;
  sources: SourceItem[];
}

export interface ReportItem {
  id: string;
  research_session_id: string;
  topic?: string | null;
  title: string;
  markdown_content: string;
  language?: SupportedLanguage;
  pdf_available: boolean;
  download_url: string | null;
  docx_available?: boolean;
  docx_download_url?: string | null;
  sources_count: number;
  status: ReportStatus;
  created_at: string;
  updated_at?: string | null;
}

export interface ReportListResponse {
  total: number;
  limit: number;
  offset: number;
  reports: ReportItem[];
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  is_verified: boolean;
  preferred_language?: SupportedLanguage;
  created_at: string;
  updated_at: string;
}

export interface RegisterRequest {
  full_name: string;
  email: string;
  password: string;
  confirm_password: string;
  preferred_language?: SupportedLanguage;
}

export interface LoginRequest {
  email: string;
  password: string;
  remember_me?: boolean;
}

export interface AuthResponse {
  user: UserProfile;
  message: string;
  csrf_token: string;
}

export interface AuthMessageResponse {
  message: string;
  email_delivery_configured?: boolean | null;
}

export interface UpdateProfileRequest {
  full_name?: string;
  email?: string;
  preferred_language?: SupportedLanguage;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  new_password: string;
  confirm_password: string;
}

// --- RAG Knowledge Library & Conversational Chat ---

export type DocumentStatus =
  | "uploading"
  | "processing"
  | "indexing"
  | "ready"
  | "failed";

export type DocumentSourceType = "uploaded_document" | "research_report";

export type CitationSourceType = DocumentSourceType | "web_search";

export interface KnowledgeDocumentItem {
  id: string;
  name: string;
  original_filename: string;
  file_type: string;
  file_size: number;
  status: DocumentStatus;
  error_message: string | null;
  source_type: DocumentSourceType;
  research_report_id: string | null;
  page_count: number | null;
  total_chunks: number;
  download_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeDocumentDetail extends KnowledgeDocumentItem {
  preview_chunks: string[];
}

export interface KnowledgeDocumentListResponse {
  total: number;
  limit: number;
  offset: number;
  documents: KnowledgeDocumentItem[];
}

export interface DocumentUploadResponse {
  document: KnowledgeDocumentItem;
  duplicate: boolean;
  message: string;
}

export interface DocumentStatusResponse {
  id: string;
  name: string;
  status: DocumentStatus;
  error_message: string | null;
  total_chunks: number;
  page_count: number | null;
  updated_at: string;
}

export interface OriginalReportCitation {
  citation_id: string;
  title: string;
  url: string;
}

export interface RAGCitation {
  source_number: number;
  chunk_id: string | null;
  document_id: string | null;
  document_name: string;
  source_type: CitationSourceType;
  research_report_id: string | null;
  url?: string | null;
  page_number: number | null;
  section_title: string | null;
  chunk_index: number;
  similarity_score: number;
  excerpt: string;
  original_citations: OriginalReportCitation[];
}

export interface RAGChatRequest {
  question: string;
  session_id?: string | null;
  knowledge_source_ids?: string[];
  research_report_id?: string | null;
  top_k?: number;
}

export interface RAGWebAnswerRequest {
  question: string;
  session_id?: string | null;
  knowledge_source_ids?: string[];
  research_report_id?: string | null;
  max_results?: number;
}

export interface RAGChatMessage {
  id: string;
  session_id: string;
  role: "user" | "assistant";
  content: string;
  reasoning?: string | null;
  citations: RAGCitation[];
  created_at: string;
}

export interface RAGChatResponse {
  session_id: string;
  session_title: string;
  knowledge_source_ids: string[];
  user_message: RAGChatMessage | null;
  assistant_message: RAGChatMessage;
  citations: RAGCitation[];
  retrieved_chunks_count: number;
  has_sufficient_context: boolean;
  duration_ms?: number | null;
}

export interface RAGChatSessionSummary {
  id: string;
  title: string;
  knowledge_source_ids: string[];
  research_report_id: string | null;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface RAGChatSessionListResponse {
  total: number;
  limit: number;
  offset: number;
  sessions: RAGChatSessionSummary[];
}

export interface RAGChatSessionDetail {
  id: string;
  title: string;
  knowledge_source_ids: string[];
  research_report_id: string | null;
  knowledge_sources: KnowledgeDocumentItem[];
  messages: RAGChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ReportIndexResponse {
  document: KnowledgeDocumentItem;
  reindexed: boolean;
  message: string;
}
