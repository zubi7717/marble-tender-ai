import { createWorker } from "tesseract.js";

let workerPromise: ReturnType<typeof createWorker> | null = null;

/**
 * Lazily creates and caches a single Tesseract worker loaded with
 * English + Arabic script support (Arabic traineddata also covers Urdu
 * glyph shapes reasonably well since both use the Arabic script).
 */
async function getWorker() {
  if (!workerPromise) {
    workerPromise = createWorker(["eng", "ara"], 1, {
      logger: () => {},
    });
  }
  return workerPromise;
}

export async function ocrImage(
  source: string | File,
  onProgress?: (pct: number) => void
): Promise<string> {
  const worker = await getWorker();
  const input = typeof source === "string" ? source : await fileToDataUrl(source);
  const { data } = await worker.recognize(input);
  onProgress?.(100);
  return data.text.trim();
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function terminateOcrWorker() {
  if (workerPromise) {
    const worker = await workerPromise;
    await worker.terminate();
    workerPromise = null;
  }
}
