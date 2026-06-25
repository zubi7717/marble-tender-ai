export type DocStatus = "queued" | "processing" | "ready" | "failed";
export type DocKind = "pdf" | "image" | "spreadsheet" | "text" | "unknown";

export interface DocPageText {
  page: number;
  text: string;
}

export interface ExtractedFigure {
  id: string;
  label: string;
  value: string;
  unit?: string;
  page?: number;
  sheet?: string;
  confidence: "high" | "medium" | "low";
  context: string;
}

export interface SpreadsheetData {
  sheetName: string;
  headers: string[];
  rows: string[][];
}

export interface TenderDocument {
  id: string;
  name: string;
  kind: DocKind;
  mimeType: string;
  sizeBytes: number;
  status: DocStatus;
  progressLabel?: string;
  addedAt: number;
  pages?: DocPageText[];
  sheets?: SpreadsheetData[];
  rawText: string;
  wordCount: number;
  figures: ExtractedFigure[];
  thumbnailUrl?: string;
  previewUrl?: string;
  errorMessage?: string;
  detectedLanguages?: string[];
  pageCount?: number;
}

export interface SourceRef {
  docId: string;
  docName: string;
  page?: number;
  sheet?: string;
  snippet: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  sources?: SourceRef[];
  mode?: "offline" | "ai";
  isError?: boolean;
}

export type AnswerMode = "offline" | "ai";
