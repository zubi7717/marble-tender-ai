import { useCallback, useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { useApp } from "../hooks/AppContext";
import { t } from "../i18n/translations";

const ACCEPT = ".pdf,.xlsx,.xls,.csv,.tsv,.png,.jpg,.jpeg,.webp,.txt,.md";

export function UploadZone({ compact = false }: { compact?: boolean }) {
  const { lang, uploadFiles } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

  const handleFiles = useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      uploadFiles(Array.from(fileList));
    },
    [uploadFiles]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      dragCounter.current = 0;
      setIsDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const onDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current += 1;
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) setIsDragging(false);
  }, []);

  return (
    <div
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      className={`relative rounded-xl border-2 border-dashed transition-colors ${
        isDragging ? "border-vein-gold bg-vein-gold/10" : "border-stone-600 hover:border-stone-500"
      } ${compact ? "p-4" : "p-8"}`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="flex flex-col items-center text-center gap-2.5">
        <div className={`rounded-full p-3 ${isDragging ? "bg-vein-gold/20" : "bg-stone-800"}`}>
          <UploadCloud className={`${compact ? "w-5 h-5" : "w-6 h-6"} ${isDragging ? "text-vein-gold" : "text-ink-mid"}`} />
        </div>
        {!compact && (
          <>
            <p className="font-display text-base text-ink-high">{isDragging ? t(lang, "dragActive") : t(lang, "uploadTitle")}</p>
            <p className="text-sm text-ink-low max-w-xs">{t(lang, "uploadHint")}</p>
          </>
        )}
        <button
          onClick={() => inputRef.current?.click()}
          className="mt-1 px-4 py-2 rounded-md bg-vein-gold text-stone-950 text-sm font-medium hover:bg-vein-gold/90 transition-colors"
        >
          {t(lang, "uploadButton")}
        </button>
        {!compact && <p className="text-[11px] text-ink-low font-mono mt-1">{t(lang, "supportedFormats")}</p>}
      </div>
    </div>
  );
}
