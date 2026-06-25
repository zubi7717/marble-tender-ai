import { Settings2, FileStack } from "lucide-react";
import { VeinMark } from "./VeinMark";
import { useApp } from "../hooks/AppContext";
import { t } from "../i18n/translations";
import { LANGUAGES, type LangCode } from "../i18n/translations";

interface TopBarProps {
  onOpenSettings: () => void;
}

export function TopBar({ onOpenSettings }: TopBarProps) {
  const { lang, setLang, documents, answerMode } = useApp();
  const readyCount = documents.filter((d) => d.status === "ready").length;

  return (
    <header className="flex items-center justify-between gap-4 px-4 sm:px-6 h-16 border-b hairline shrink-0 bg-stone-900/80 backdrop-blur-sm">
      <div className="flex items-center gap-3 min-w-0">
        <div className="text-vein-gold shrink-0">
          <VeinMark className="w-8 h-8" />
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-lg sm:text-xl text-ink-high leading-none tracking-tight truncate">
            {t(lang, "appName")}
          </h1>
          <p className="text-[11px] text-ink-low leading-none mt-1 truncate hidden sm:block">{t(lang, "appTagline")}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {readyCount > 0 && (
          <div className="hidden md:flex items-center gap-1.5 text-xs text-ink-mid font-mono px-2.5 py-1.5 rounded-md bg-stone-800 border hairline">
            <FileStack className="w-3.5 h-3.5 text-vein-sage" />
            {readyCount} {t(lang, "docStat")}
          </div>
        )}

        <div
          className={`hidden sm:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border ${
            answerMode === "ai"
              ? "border-vein-gold/40 bg-vein-gold/10 text-vein-gold"
              : "border-vein-sage/30 bg-vein-sage/10 text-vein-sage"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${answerMode === "ai" ? "bg-vein-gold" : "bg-vein-sage"} animate-pulse-soft`} />
          {answerMode === "ai" ? t(lang, "modeAI") : t(lang, "modeOffline")}
        </div>

        <LangSwitcher lang={lang} setLang={setLang} />

        <button
          onClick={onOpenSettings}
          aria-label={t(lang, "settingsTitle")}
          className="p-2 rounded-md border hairline text-ink-mid hover:text-vein-gold hover:border-vein-gold/40 transition-colors"
        >
          <Settings2 className="w-[18px] h-[18px]" />
        </button>
      </div>
    </header>
  );
}

function LangSwitcher({ lang, setLang }: { lang: LangCode; setLang: (l: LangCode) => void }) {
  return (
    <div className="flex items-center rounded-md border hairline bg-stone-800 p-0.5">
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code)}
          className={`px-2.5 py-1.5 text-xs rounded-[5px] transition-colors ${
            lang === l.code ? "bg-vein-gold text-stone-950 font-semibold" : "text-ink-mid hover:text-ink-high"
          }`}
          aria-pressed={lang === l.code}
        >
          {l.code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
