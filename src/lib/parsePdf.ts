import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerSrc from "pdfjs-dist/build/pdf.worker.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerSrc;

export interface PdfParseResult {
  pages: { page: number; text: string }[];
  pageCount: number;
  thumbnailDataUrl?: string;
  hasMeaningfulText: boolean;
  pageImages: { page: number; dataUrl: string }[];
}

/**
 * Parses a PDF file: extracts text per page via pdf.js text layer.
 * Also renders each page to a canvas image (for thumbnail + OCR fallback
 * when a page is a scanned drawing with no embedded text).
 */
export async function parsePdf(file: File, onProgress?: (label: string) => void): Promise<PdfParseResult> {
  const arrayBuffer = await file.arrayBuffer();
  onProgress?.("extracting");
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: { page: number; text: string }[] = [];
  const pageImages: { page: number; dataUrl: string }[] = [];
  let totalTextLen = 0;
  let thumbnailDataUrl: string | undefined;

  const maxPagesToRender = Math.min(pdf.numPages, 60);

  for (let i = 1; i <= maxPagesToRender; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const text = textContent.items
      .map((item: any) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    pages.push({ page: i, text });
    totalTextLen += text.length;

    // Render page to canvas for thumbnail (first page) and OCR fallback candidates
    try {
      const viewport = page.getViewport({ scale: i === 1 ? 0.6 : 1.4 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
        const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
        if (i === 1) thumbnailDataUrl = dataUrl;
        // Only keep page images for pages with little/no text (likely scanned drawings)
        if (text.length < 40) {
          pageImages.push({ page: i, dataUrl });
        }
      }
    } catch {
      // Rendering can fail on malformed PDFs; text extraction still stands.
    }
  }

  return {
    pages,
    pageCount: pdf.numPages,
    thumbnailDataUrl,
    hasMeaningfulText: totalTextLen > 50,
    pageImages,
  };
}
