import { useEffect, useMemo, useState } from "react";
import { FileSearch, Gem } from "lucide-react";
import { useApp } from "../hooks/AppContext";
import { t } from "../i18n/translations";
import { detectMentionedStoneTypes } from "../lib/extractFigures";
import type { ExtractedFigure } from "../types";

type Tab = "summary" | "data" | "raw";

export function DocumentPreview() {
  const { lang, documents, selectedDocId, activeCitation } = useApp();
  const [tab, setTab] = useState<Tab>("summary");
  const doc = documents.find((d) => d.id === selectedDocId);

  useEffect(() => {
    setTab("summary");
  }, [selectedDocId]);

  useEffect(() => {
    if (activeCitation?.docId === selectedDocId) {
      setTab("raw");
    }
  }, [activeCitation, selectedDocId]);

  if (!doc) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center px-8 stone-grain">
        <FileSearch className="w-10 h-10 text-ink-low mb-3" />
        <p className="text-ink-mid">{t(lang, "selectDocument")}</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="px-5 pt-4 pb-0 shrink-0">
        <h3 className="font-display text-base text-ink-high truncate">{doc.name}</h3>
        <div className="flex gap-1 mt-3 border-b hairline">
          <TabButton active={tab === "summary"} onClick={() => setTab("summary")} label={t(lang, "summaryTab")} />
          <TabButton active={tab === "data"} onClick={() => setTab("data")} label={t(lang, "dataTab")} />
          <TabButton active={tab === "raw"} onClick={() => setTab("raw")} label={t(lang, "rawTab")} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        {doc.status !== "ready" ? (
          <ProcessingState label={doc.progressLabel} failed={doc.status === "failed"} error={doc.errorMessage} />
        ) : tab === "summary" ? (
          <SummaryView doc={doc} />
        ) : tab === "data" ? (
          <DataView figures={doc.figures} />
        ) : (
          <RawTextView
            doc={doc}
            activePage={activeCitation?.docId === doc.id ? activeCitation.page : undefined}
            activeSheet={activeCitation?.docId === doc.id ? activeCitation.sheet : undefined}
          />
        )}
      </div>
    </div>
  );
}

function TabButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2 text-sm transition-colors relative ${active ? "text-vein-gold" : "text-ink-mid hover:text-ink-high"}`}
    >
      {label}
      {active && <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-vein-gold rounded-full" />}
    </button>
  );
}

function ProcessingState({ label, failed, error }: { label?: string; failed?: boolean; error?: string }) {
  const { lang } = useApp();
  if (failed) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-vein-rose font-medium">{t(lang, "failed")}</p>
        {error && <p className="text-xs text-ink-low mt-2 font-mono max-w-sm">{error}</p>}
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-40 h-1.5 rounded-full overflow-hidden bg-stone-700">
        <div className="h-full w-full shimmer-bg animate-shimmer" />
      </div>
      <p className="text-sm text-ink-mid">{t(lang, label || "processing")}</p>
    </div>
  );
}

function SummaryView({ doc }: { doc: import("../types").TenderDocument }) {
  const { lang } = useApp();
  const stoneTypes = useMemo(() => detectMentionedStoneTypes(doc.rawText), [doc.rawText]);
  const topFigures = doc.figures.filter((f) => f.confidence === "high").slice(0, 8);

  return (
    <div className="space-y-5">
      {doc.thumbnailUrl && (
        <img src={doc.thumbnailUrl} alt={doc.name} className="rounded-lg border hairline max-h-64 object-contain bg-stone-950 w-full" />
      )}

      {stoneTypes.length > 0 && (
        <div>
          <h4 className="text-xs uppercase tracking-wider text-ink-low mb-2 flex items-center gap-1.5">
            <Gem className="w-3.5 h-3.5 text-vein-sage" /> Materials detected
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {stoneTypes.map((s) => (
              <span key={s} className="px-2.5 py-1 rounded-full text-xs bg-vein-sage/10 text-vein-sage border border-vein-sage/30">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      <div>
        <h4 className="text-xs uppercase tracking-wider text-ink-low mb-2">{t(lang, "keyFigures")}</h4>
        {topFigures.length === 0 ? (
          <p className="text-sm text-ink-low">{t(lang, "noFiguresFound")}</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {topFigures.map((f) => (
              <FigureCard key={f.id} figure={f} />
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2">
        <Stat label={t(lang, "tokenStat")} value={doc.wordCount.toLocaleString()} />
        {doc.pageCount != null && <Stat label={t(lang, "pages")} value={String(doc.pageCount)} />}
        {doc.sheets && <Stat label={t(lang, "sheet")} value={String(doc.sheets.length)} />}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-stone-800 border hairline p-3">
      <p className="font-mono text-lg text-ink-high">{value}</p>
      <p className="text-[11px] text-ink-low mt-0.5">{label}</p>
    </div>
  );
}

function FigureCard({ figure }: { figure: ExtractedFigure }) {
  const confColor =
    figure.confidence === "high"
      ? "border-vein-sage/40 bg-vein-sage/5"
      : figure.confidence === "medium"
      ? "border-vein-gold/30 bg-vein-gold/5"
      : "border-stone-600";
  return (
    <div className={`rounded-lg border p-2.5 ${confColor}`} title={figure.context}>
      <p className="text-[11px] text-ink-low truncate">{figure.label}</p>
      <p className="font-mono text-sm text-ink-high">
        {figure.value} {figure.unit}
      </p>
    </div>
  );
}

function DataView({ figures }: { figures: ExtractedFigure[] }) {
  const { lang } = useApp();
  if (figures.length === 0) {
    return <p className="text-sm text-ink-low">{t(lang, "noFiguresFound")}</p>;
  }
  return (
    <div className="space-y-1.5">
      {figures.map((f) => (
        <div key={f.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-stone-800/60 border hairline text-sm">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              f.confidence === "high" ? "bg-vein-sage" : f.confidence === "medium" ? "bg-vein-gold" : "bg-stone-500"
            }`}
          />
          <span className="text-ink-mid w-32 shrink-0 truncate">{f.label}</span>
          <span className="font-mono text-ink-high shrink-0">
            {f.value} {f.unit}
          </span>
          <span className="text-ink-low truncate flex-1 text-xs">{f.context}</span>
          {(f.page || f.sheet) && (
            <span className="text-[11px] text-vein-gold font-mono shrink-0">{f.page ? `p.${f.page}` : f.sheet}</span>
          )}
        </div>
      ))}
    </div>
  );
}

function RawTextView({
  doc,
  activePage,
  activeSheet,
}: {
  doc: import("../types").TenderDocument;
  activePage?: number;
  activeSheet?: string;
}) {
  if (doc.pages && doc.pages.length > 0) {
    return (
      <div className="space-y-4">
        {doc.pages.map((p) => (
          <div
            key={p.page}
            id={`page-${p.page}`}
            className={`p-3 rounded-lg border text-sm leading-relaxed whitespace-pre-wrap font-mono text-ink-mid transition-colors ${
              activePage === p.page ? "border-vein-gold bg-vein-gold/10" : "border-transparent bg-stone-800/40"
            }`}
          >
            <p className="text-[11px] text-vein-gold mb-1.5 font-sans">Page {p.page}</p>
            {p.text || <span className="text-ink-low italic">No extractable text on this page.</span>}
          </div>
        ))}
      </div>
    );
  }
  if (doc.sheets && doc.sheets.length > 0) {
    return (
      <div className="space-y-6">
        {doc.sheets.map((s) => (
          <div key={s.sheetName} id={`sheet-${s.sheetName}`} className={activeSheet === s.sheetName ? "ring-1 ring-vein-gold rounded-lg" : ""}>
            <p className="text-[11px] text-vein-gold mb-1.5">{s.sheetName}</p>
            <div className="overflow-x-auto rounded-lg border hairline">
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="bg-stone-800">
                    {s.headers.map((h, i) => (
                      <th key={i} className="text-left p-2 text-ink-mid font-medium whitespace-nowrap border-b hairline">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.rows.slice(0, 200).map((row, ri) => (
                    <tr key={ri} className="hover:bg-stone-800/50">
                      {row.map((cell, ci) => (
                        <td key={ci} className="p-2 text-ink-mid whitespace-nowrap border-b hairline">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    );
  }
  return <p className="text-sm whitespace-pre-wrap leading-relaxed text-ink-mid font-mono">{doc.rawText}</p>;
}
