import { useEffect, useRef, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Send, Mic, MicOff, Sparkles, RotateCcw, Copy, Check } from "lucide-react";
import { useApp } from "../hooks/AppContext";
import { t, SPEECH_LOCALE } from "../i18n/translations";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import type { ChatMessage, SourceRef } from "../types";
import { VeinMark } from "./VeinMark";

export function ChatPanel() {
  const { lang, messages, sendQuestion, isThinking, documents, newChat } = useApp();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const readyDocs = documents.filter((d) => d.status === "ready");

  const handleVoiceResult = useCallback((transcript: string) => {
    setInput((prev) => (prev ? prev + " " + transcript : transcript));
  }, []);

  const { isListening, isSupported, start, stop } = useSpeechRecognition({
    lang: SPEECH_LOCALE[lang],
    onResult: handleVoiceResult,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isThinking]);

  const handleSend = () => {
    if (!input.trim() || isThinking) return;
    sendQuestion(input);
    setInput("");
  };

  const suggested = [t(lang, "sq1"), t(lang, "sq2"), t(lang, "sq3"), t(lang, "sq4"), t(lang, "sq5")];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 sm:px-5 h-14 border-b hairline shrink-0">
        <h2 className="font-display text-base text-ink-high">{t(lang, "chatTitle")}</h2>
        {messages.length > 0 && (
          <button onClick={newChat} className="flex items-center gap-1.5 text-xs text-ink-mid hover:text-vein-gold transition-colors">
            <RotateCcw className="w-3.5 h-3.5" /> {t(lang, "newChat")}
          </button>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
        {messages.length === 0 ? (
          <EmptyState readyCount={readyDocs.length} suggested={suggested} onPick={(q) => sendQuestion(q)} />
        ) : (
          messages.map((m) => <MessageBubble key={m.id} message={m} />)
        )}
        {isThinking && <ThinkingBubble />}
      </div>

      <div className="p-3 sm:p-4 border-t hairline shrink-0">
        <div className="flex items-end gap-2 bg-stone-800 rounded-xl border hairline p-2 focus-within:border-vein-gold/40 transition-colors">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={isListening ? t(lang, "listening") : t(lang, "chatPlaceholder")}
            rows={1}
            className="flex-1 bg-transparent resize-none outline-none text-sm text-ink-high placeholder:text-ink-low max-h-28 py-1.5 px-2"
            style={{ minHeight: "2.25rem" }}
          />
          <button
            onClick={isListening ? stop : start}
            disabled={!isSupported}
            title={isSupported ? t(lang, "typeOrSpeak") : t(lang, "micUnsupported")}
            className={`p-2 rounded-lg shrink-0 transition-colors ${
              isListening ? "bg-vein-rose/20 text-vein-rose" : "text-ink-mid hover:text-vein-gold hover:bg-stone-700"
            } ${!isSupported ? "opacity-30 cursor-not-allowed" : ""}`}
          >
            {isListening ? <MicOff className="w-[18px] h-[18px]" /> : <Mic className="w-[18px] h-[18px]" />}
          </button>
          <button
            onClick={handleSend}
            disabled={!input.trim() || isThinking}
            className="p-2 rounded-lg bg-vein-gold text-stone-950 shrink-0 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-vein-gold/90 transition-colors"
            aria-label={t(lang, "send")}
          >
            <Send className="w-[18px] h-[18px] ltr-flip" />
          </button>
        </div>
        <p className="text-[11px] text-ink-low mt-1.5 px-1">{t(lang, "voiceLangNote")}</p>
      </div>
    </div>
  );
}

function EmptyState({ readyCount, suggested, onPick }: { readyCount: number; suggested: string[]; onPick: (q: string) => void }) {
  const { lang } = useApp();
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-4 py-6">
      <div className="text-vein-gold mb-3">
        <VeinMark className="w-10 h-10" animated />
      </div>
      <p className="font-display text-ink-high text-base mb-1.5">{t(lang, "chatEmpty")}</p>
      <p className="text-sm text-ink-low max-w-sm mb-6">{t(lang, "chatEmptyHint")}</p>

      {readyCount > 0 && (
        <div className="w-full max-w-sm">
          <p className="text-[11px] uppercase tracking-wider text-ink-low mb-2">{t(lang, "welcomeSuggestTitle")}</p>
          <div className="flex flex-col gap-1.5">
            {suggested.map((q, i) => (
              <button
                key={i}
                onClick={() => onPick(q)}
                className="text-left text-sm px-3 py-2 rounded-lg bg-stone-800 border hairline text-ink-mid hover:border-vein-gold/40 hover:text-ink-high transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ThinkingBubble() {
  const { lang } = useApp();
  return (
    <div className="flex items-start gap-2.5">
      <div className="w-7 h-7 rounded-full bg-vein-gold/15 text-vein-gold flex items-center justify-center shrink-0">
        <Sparkles className="w-3.5 h-3.5" />
      </div>
      <div className="bg-stone-800 rounded-xl rounded-tl-sm px-3.5 py-2.5 border hairline">
        <div className="flex items-center gap-1.5">
          <span className="text-sm text-ink-mid">{t(lang, "thinking")}</span>
          <span className="flex gap-0.5">
            <Dot delay={0} />
            <Dot delay={0.15} />
            <Dot delay={0.3} />
          </span>
        </div>
      </div>
    </div>
  );
}

function Dot({ delay }: { delay: number }) {
  return <span className="w-1 h-1 rounded-full bg-vein-gold inline-block animate-pulse-soft" style={{ animationDelay: `${delay}s` }} />;
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const { lang, selectDoc, setActiveCitation } = useApp();
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const handleCitationClick = (src: SourceRef) => {
    selectDoc(src.docId);
    setActiveCitation({ docId: src.docId, page: src.page, sheet: src.sheet });
  };

  if (isUser) {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="flex justify-end">
        <div className="bg-vein-gold text-stone-950 rounded-xl rounded-tr-sm px-3.5 py-2.5 max-w-[85%] text-sm leading-relaxed">
          {message.content}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="flex items-start gap-2.5 group">
      <div className="w-7 h-7 rounded-full bg-vein-gold/15 text-vein-gold flex items-center justify-center shrink-0">
        <Sparkles className="w-3.5 h-3.5" />
      </div>
      <div className="flex-1 max-w-[90%]">
        <div className={`rounded-xl rounded-tl-sm px-3.5 py-2.5 border hairline ${message.isError ? "bg-vein-rose/10 border-vein-rose/30" : "bg-stone-800"}`}>
          <FormattedAnswer text={message.content} />
        </div>

        {message.sources && message.sources.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="text-[11px] text-ink-low self-center">{t(lang, "citationsLabel")}:</span>
            {message.sources.slice(0, 5).map((src, i) => (
              <button
                key={i}
                onClick={() => handleCitationClick(src)}
                title={t(lang, "citeJumpHint")}
                className="text-[11px] font-mono px-2 py-1 rounded-md bg-vein-gold/10 text-vein-gold border border-vein-gold/30 hover:bg-vein-gold/20 transition-colors"
              >
                {src.docName.length > 18 ? src.docName.slice(0, 16) + "…" : src.docName}
                {src.page ? ` p.${src.page}` : src.sheet ? ` · ${src.sheet}` : ""}
              </button>
            ))}
          </div>
        )}

        <button
          onClick={handleCopy}
          className="mt-1.5 flex items-center gap-1 text-[11px] text-ink-low hover:text-ink-mid opacity-0 group-hover:opacity-100 transition-opacity"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? t(lang, "copied") : t(lang, "copy")}
        </button>
      </div>
    </motion.div>
  );
}

function FormattedAnswer({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="msg-prose text-sm text-ink-high leading-relaxed">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1.5" />;
        const html = line
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
          .replace(/_(.+?)_/g, "<em>$1</em>");
        return <p key={i} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </div>
  );
}
