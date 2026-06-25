import type { TenderDocument, DocKind, DocPageText } from "../types";
import { parsePdf } from "./parsePdf";
import { parseSpreadsheet } from "./parseSpreadsheet";
import { ocrImage } from "./ocr";
import { extractFigures } from "./extractFigures";

const MAX_FILE_BYTES = 25 * 1024 * 1024;

export function detectKind(file: File): DocKind {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (file.type === "application/pdf" || ext === "pdf") return "pdf";
  if (["png", "jpg", "jpeg", "webp", "bmp", "gif"].includes(ext) || file.type.startsWith("image/")) return "image";
  if (["xlsx", "xls", "csv", "tsv"].includes(ext)) return "spreadsheet";
  if (["txt", "md"].includes(ext) || file.type === "text/plain") return "text";
  return "unknown";
}

let docIdCounter = 0;
export function makeDocId() {
  return `doc_${Date.now()}_${docIdCounter++}`;
}

export function isFileTooLarge(file: File): boolean {
  return file.size > MAX_FILE_BYTES;
}

interface ProcessCallbacks {
  onProgress: (label: string) => void;
}

/**
 * Routes an uploaded file to the appropriate parser, runs figure extraction,
 * and returns a fully populated TenderDocument ready for the library + Q&A engine.
 */
export async function processFile(file: File, { onProgress }: ProcessCallbacks): Promise<Partial<TenderDocument>> {
  const kind = detectKind(file);

  if (kind === "pdf") {
    onProgress("extracting");
    const result = await parsePdf(file, onProgress);
    let pages: DocPageText[] = result.pages;

    // OCR fallback for scanned/no-text pages (technical drawings, scanned notes)
    if (result.pageImages.length > 0) {
      onProgress("ocrRunning");
      for (const pi of result.pageImages) {
        try {
          const ocrText = await ocrImage(pi.dataUrl);
          pages = pages.map((p) => (p.page === pi.page ? { ...p, text: (p.text + " " + ocrText).trim() } : p));
        } catch {
          // OCR failure on a single page shouldn't fail the whole document
        }
      }
    }

    const rawText = pages.map((p) => `[Page ${p.page}]\n${p.text}`).join("\n\n");
    const figures = pages.flatMap((p) => extractFigures(p.text, { page: p.page }));

    return {
      kind,
      pages,
      rawText,
      wordCount: countWords(rawText),
      figures,
      thumbnailUrl: result.thumbnailDataUrl,
      previewUrl: result.thumbnailDataUrl,
      pageCount: result.pageCount,
    };
  }

  if (kind === "spreadsheet") {
    onProgress("parsingSheet");
    const result = await parseSpreadsheet(file);
    const figures = result.sheets.flatMap((s) =>
      extractFigures(s.rows.map((r) => r.join(" ")).join("\n"), { sheet: s.sheetName })
    );
    return {
      kind,
      sheets: result.sheets,
      rawText: result.rawText,
      wordCount: countWords(result.rawText),
      figures,
    };
  }

  if (kind === "image") {
    onProgress("ocrRunning");
    const dataUrl = await fileToDataUrl(file);
    const text = await ocrImage(dataUrl);
    const figures = extractFigures(text, { page: 1 });
    return {
      kind,
      pages: [{ page: 1, text }],
      rawText: text,
      wordCount: countWords(text),
      figures,
      thumbnailUrl: dataUrl,
      previewUrl: dataUrl,
      pageCount: 1,
    };
  }

  if (kind === "text") {
    onProgress("extracting");
    const text = await file.text();
    const figures = extractFigures(text, {});
    return {
      kind,
      rawText: text,
      wordCount: countWords(text),
      figures,
    };
  }

  throw new Error("UNSUPPORTED_TYPE");
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
