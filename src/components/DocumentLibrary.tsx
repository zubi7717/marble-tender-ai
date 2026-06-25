import { FileSpreadsheet, FileText, Image as ImageIcon, File, Loader2, AlertTriangle, X, Trash2 } from "lucide-react";
import { useApp } from "../hooks/AppContext";
import { t } from "../i18n/translations";
import type { TenderDocument } from "../types";
import { UploadZone } from "./UploadZone";
import { useState } from "react";

function kindIcon(kind: TenderDocument["kind"]) {
  switch (kind) {
    case "pdf":
      return FileText;
    case "spreadsheet":
      return FileSpreadsheet;
    case "image":
      return ImageIcon;
    default:
      return File;
  }
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentLibrary() {
  const { lang, documents, selectedDocId, selectDoc, removeDoc, clearAllDocs } = useApp();
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="flex flex-col h-full relative">
      <div className="px-4 pt-4 pb-2 flex items-center justify-between shrink-0">
        <h2 className="font-display text-sm text-ink-mid uppercase tracking-wider">{t(lang, "library")}</h2>
        {documents.length > 0 && (
          <button
            onClick={() => setConfirmClear(true)}
            className="text-ink-low hover:text-vein-rose transition-colors"
            aria-label={t(lang, "clearAll")}
            title={t(lang, "clearAll")}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="px-4 pb-3 shrink-0">
        <UploadZone compact />
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1.5">
        {documents.length === 0 ? (
          <div className="text-center px-3 py-8">
            <p className="text-sm text-ink-mid">{t(lang, "noDocuments")}</p>
            <p className="text-xs text-ink-low mt-1.5">{t(lang, "noDocumentsHint")}</p>
          </div>
        ) : (
          documents.map((doc) => (
            <DocRow key={doc.id} doc={doc} isSelected={doc.id === selectedDocId} onSelect={() => selectDoc(doc.id)} onRemove={() => removeDoc(doc.id)} />
          ))
        )}
      </div>

      {confirmClear && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-stone-950/80 p-6">
          <div className="bg-stone-800 border hairline rounded-lg p-5 max-w-xs shadow-slab">
            <p className="text-sm text-ink-high mb-4">{t(lang, "confirmClear")}</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setConfirmClear(false)} className="px-3 py-1.5 text-xs rounded-md border hairline text-ink-mid hover:text-ink-high">
                {t(lang, "cancel")}
              </button>
              <button
                onClick={() => {
                  clearAllDocs();
                  setConfirmClear(false);
                }}
                className="px-3 py-1.5 text-xs rounded-md bg-vein-rose text-white hover:bg-vein-rose/90"
              >
                {t(lang, "confirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DocRow({
  doc,
  isSelected,
  onSelect,
  onRemove,
}: {
  doc: TenderDocument;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { lang } = useApp();
  const Icon = kindIcon(doc.kind);

  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onSelect()}
      className={`group relative flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer border transition-colors ${
        isSelected ? "bg-vein-gold/10 border-vein-gold/40" : "bg-stone-800/60 border-transparent hover:bg-stone-800"
      }`}
    >
      <div className={`shrink-0 mt-0.5 rounded-md p-1.5 ${isSelected ? "bg-vein-gold/20 text-vein-gold" : "bg-stone-700 text-ink-mid"}`}>
        {doc.status === "processing" || doc.status === "queued" ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : doc.status === "failed" ? (
          <AlertTriangle className="w-4 h-4 text-vein-rose" />
        ) : (
          <Icon className="w-4 h-4" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-ink-high truncate font-medium">{doc.name}</p>
        <p className="text-[11px] text-ink-low font-mono mt-0.5">
          {doc.status === "ready" && (
            <>
              {formatSize(doc.sizeBytes)}
              {doc.pageCount ? ` · ${doc.pageCount} ${t(lang, "pages")}` : ""}
              {doc.sheets ? ` · ${doc.sheets.length} ${t(lang, "sheet")}` : ""}
            </>
          )}
          {(doc.status === "processing" || doc.status === "queued") && (doc.progressLabel ? t(lang, doc.progressLabel) : t(lang, "processing"))}
          {doc.status === "failed" && <span className="text-vein-rose">{t(lang, "failed")}</span>}
        </p>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="opacity-0 group-hover:opacity-100 text-ink-low hover:text-vein-rose transition-opacity shrink-0 mt-0.5"
        aria-label={t(lang, "deleteDoc")}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
