import { useState } from "react";
import { X, KeyRound, Globe, ShieldCheck } from "lucide-react";
import { useApp } from "../hooks/AppContext";
import { t, LANGUAGES } from "../i18n/translations";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { lang, setLang, apiKey, setApiKey } = useApp();
  const [draftKey, setDraftKey] = useState(apiKey);

  if (!open) return null;

  const handleSave = () => {
    setApiKey(draftKey.trim());
    onClose();
  };

  const handleRemove = () => {
    setDraftKey("");
    setApiKey("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/85 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="bg-stone-850 border hairline rounded-xl max-w-md w-full shadow-slab">
        <div className="flex items-center justify-between px-5 py-4 border-b hairline">
          <h2 className="font-display text-lg text-ink-high">{t(lang, "settingsTitle")}</h2>
          <button onClick={onClose} className="text-ink-mid hover:text-ink-high" aria-label={t(lang, "close")}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          <div>
            <label className="flex items-center gap-2 text-sm text-ink-high font-medium mb-2">
              <Globe className="w-4 h-4 text-vein-gold" /> {t(lang, "languageLabel")}
            </label>
            <div className="flex gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setLang(l.code)}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm border transition-colors ${
                    lang === l.code ? "bg-vein-gold/15 border-vein-gold text-vein-gold" : "border-stone-600 text-ink-mid hover:border-stone-500"
                  } ${l.code !== "en" ? l.fontClass : ""}`}
                >
                  {l.nativeLabel}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm text-ink-high font-medium mb-2">
              <KeyRound className="w-4 h-4 text-vein-gold" /> {t(lang, "apiKeyLabel")}
            </label>
            <input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="sk-ant-…"
              dir="ltr"
              className="w-full bg-stone-800 border hairline rounded-lg px-3 py-2.5 text-sm font-mono text-ink-high placeholder:text-ink-low outline-none focus:border-vein-gold/40"
            />
            <p className="text-xs text-ink-low mt-2 leading-relaxed">{t(lang, "apiKeyHint")}</p>
            {apiKey && (
              <p className="flex items-center gap-1.5 text-xs text-vein-sage mt-2">
                <ShieldCheck className="w-3.5 h-3.5" /> {t(lang, "apiKeySaved")}
              </p>
            )}
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleSave}
                className="flex-1 px-3 py-2 rounded-lg bg-vein-gold text-stone-950 text-sm font-medium hover:bg-vein-gold/90 transition-colors"
              >
                {t(lang, "apiKeySave")}
              </button>
              {apiKey && (
                <button
                  onClick={handleRemove}
                  className="px-3 py-2 rounded-lg border hairline text-vein-rose text-sm hover:bg-vein-rose/10 transition-colors"
                >
                  {t(lang, "apiKeyRemove")}
                </button>
              )}
            </div>
          </div>

          <div className="pt-1 border-t hairline">
            <p className="text-xs text-ink-low pt-4 leading-relaxed">{t(lang, "poweredOffline")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
