import { useEffect, useState } from "react";
import { AppProvider, useApp } from "./hooks/AppContext";
import { LANGUAGES } from "./i18n/translations";
import { TopBar } from "./components/TopBar";
import { DocumentLibrary } from "./components/DocumentLibrary";
import { DocumentPreview } from "./components/DocumentPreview";
import { ChatPanel } from "./components/ChatPanel";
import { WelcomeHero } from "./components/WelcomeHero";
import { SettingsModal } from "./components/SettingsModal";
import { t } from "./i18n/translations";
import { X, PanelLeft, MessageSquare, FileText } from "lucide-react";

function Shell() {
  const { lang, documents, uploadErrors, dismissUploadError } = useApp();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileView, setMobileView] = useState<"library" | "preview" | "chat">("preview");
  const langMeta = LANGUAGES.find((l) => l.code === lang)!;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = langMeta.dir;
  }, [lang, langMeta.dir]);

  const hasDocuments = documents.length > 0;

  return (
    <div className={`h-screen flex flex-col bg-stone-900 ${langMeta.code !== "en" ? langMeta.fontClass : "font-body"}`}>
      <TopBar onOpenSettings={() => setSettingsOpen(true)} />

      {uploadErrors.length > 0 && (
        <div className="px-4 pt-2 space-y-1 shrink-0">
          {uploadErrors.map((err, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-3 text-xs bg-vein-rose/10 border border-vein-rose/30 text-vein-rose rounded-md px-3 py-2"
            >
              <span>{err}</span>
              <button onClick={() => dismissUploadError(i)} aria-label="dismiss">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!hasDocuments ? (
        <div className="flex-1 overflow-hidden">
          <WelcomeHero />
        </div>
      ) : (
        <>
          <div className="hidden lg:flex flex-1 overflow-hidden">
            <aside className="w-72 border-r hairline shrink-0 overflow-hidden">
              <DocumentLibrary />
            </aside>
            <main className="flex-1 border-r hairline overflow-hidden min-w-0">
              <DocumentPreview />
            </main>
            <aside className="w-[28rem] shrink-0 overflow-hidden">
              <ChatPanel />
            </aside>
          </div>

          <div className="flex lg:hidden flex-1 overflow-hidden flex-col">
            <div className="flex-1 overflow-hidden">
              {mobileView === "library" && <DocumentLibrary />}
              {mobileView === "preview" && <DocumentPreview />}
              {mobileView === "chat" && <ChatPanel />}
            </div>
            <nav className="flex border-t hairline shrink-0 bg-stone-900">
              <MobileTab active={mobileView === "library"} onClick={() => setMobileView("library")} icon={PanelLeft} label={t(lang, "library")} />
              <MobileTab active={mobileView === "preview"} onClick={() => setMobileView("preview")} icon={FileText} label={t(lang, "navWorkspace")} />
              <MobileTab active={mobileView === "chat"} onClick={() => setMobileView("chat")} icon={MessageSquare} label={t(lang, "chatTitle")} />
            </nav>
          </div>
        </>
      )}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

function MobileTab({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: any; label: string }) {
  return (
    <button onClick={onClick} className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-[11px] transition-colors ${active ? "text-vein-gold" : "text-ink-low"}`}>
      <Icon className="w-[18px] h-[18px]" />
      <span className="truncate max-w-full px-1">{label}</span>
    </button>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
