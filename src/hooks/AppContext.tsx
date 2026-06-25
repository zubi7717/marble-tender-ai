import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from "react";
import type { TenderDocument, ChatMessage, AnswerMode } from "../types";
import type { LangCode } from "../i18n/translations";
import { getStoredApiKey, setStoredApiKey, getStoredLang, setStoredLang } from "../lib/storage";
import { processFile, detectKind, isFileTooLarge, makeDocId } from "../lib/processFile";
import { answerOffline } from "../lib/offlineQA";
import { answerWithAI } from "../lib/aiQA";
import { t } from "../i18n/translations";

interface AppState {
  lang: LangCode;
  setLang: (l: LangCode) => void;
  documents: TenderDocument[];
  selectedDocId: string | null;
  selectDoc: (id: string | null) => void;
  uploadFiles: (files: File[]) => Promise<void>;
  removeDoc: (id: string) => void;
  clearAllDocs: () => void;
  messages: ChatMessage[];
  sendQuestion: (question: string) => Promise<void>;
  isThinking: boolean;
  apiKey: string;
  setApiKey: (key: string) => void;
  answerMode: AnswerMode;
  newChat: () => void;
  uploadErrors: string[];
  dismissUploadError: (idx: number) => void;
  activeCitation: { docId: string; page?: number; sheet?: string } | null;
  setActiveCitation: (c: { docId: string; page?: number; sheet?: string } | null) => void;
}

const AppContext = createContext<AppState | null>(null);

let msgIdCounter = 0;
const nextMsgId = () => `msg_${Date.now()}_${msgIdCounter++}`;

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(() => getStoredLang() ?? "en");
  const [documents, setDocuments] = useState<TenderDocument[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [apiKey, setApiKeyState] = useState<string>(() => getStoredApiKey());
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [activeCitation, setActiveCitation] = useState<{ docId: string; page?: number; sheet?: string } | null>(null);

  const setLang = useCallback((l: LangCode) => {
    setLangState(l);
    setStoredLang(l);
  }, []);

  const setApiKey = useCallback((key: string) => {
    setApiKeyState(key);
    setStoredApiKey(key);
  }, []);

  const selectDoc = useCallback((id: string | null) => setSelectedDocId(id), []);

  const updateDoc = useCallback((id: string, patch: Partial<TenderDocument>) => {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }, []);

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const newDocs: TenderDocument[] = [];
      const errors: string[] = [];

      for (const file of files) {
        if (isFileTooLarge(file)) {
          errors.push(`${file.name}: ${t(lang, "fileTooLarge")}`);
          continue;
        }
        const kind = detectKind(file);
        if (kind === "unknown") {
          errors.push(`${file.name}: ${t(lang, "unsupportedType")}`);
          continue;
        }
        const id = makeDocId();
        newDocs.push({
          id,
          name: file.name,
          kind,
          mimeType: file.type,
          sizeBytes: file.size,
          status: "queued",
          addedAt: Date.now(),
          rawText: "",
          wordCount: 0,
          figures: [],
        });
      }

      if (newDocs.length > 0) {
        setDocuments((prev) => [...newDocs, ...prev]);
        setSelectedDocId((curr) => curr ?? newDocs[0].id);
      }
      if (errors.length > 0) setUploadErrors((prev) => [...prev, ...errors]);

      for (let i = 0; i < newDocs.length; i++) {
        const doc = newDocs[i];
        const file = files.find((f) => f.name === doc.name && f.size === doc.sizeBytes);
        if (!file) continue;
        updateDoc(doc.id, { status: "processing", progressLabel: "processing" });
        try {
          const result = await processFile(file, {
            onProgress: (label) => updateDoc(doc.id, { progressLabel: label }),
          });
          updateDoc(doc.id, { ...result, status: "ready", progressLabel: undefined });
        } catch (e) {
          updateDoc(doc.id, {
            status: "failed",
            progressLabel: undefined,
            errorMessage: e instanceof Error ? e.message : "Unknown error",
          });
        }
      }
    },
    [lang, updateDoc]
  );

  const removeDoc = useCallback((id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    setSelectedDocId((curr) => (curr === id ? null : curr));
  }, []);

  const clearAllDocs = useCallback(() => {
    setDocuments([]);
    setSelectedDocId(null);
  }, []);

  const dismissUploadError = useCallback((idx: number) => {
    setUploadErrors((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const newChat = useCallback(() => {
    setMessages([]);
  }, []);

  const answerMode: AnswerMode = apiKey.trim().length > 10 ? "ai" : "offline";

  const langInstructionFor = (l: LangCode) => {
    if (l === "ar") return "Respond in Arabic.";
    if (l === "ur") return "Respond in Urdu.";
    return "Respond in English.";
  };

  const sendQuestion = useCallback(
    async (question: string) => {
      const trimmed = question.trim();
      if (!trimmed) return;
      const userMsg: ChatMessage = { id: nextMsgId(), role: "user", content: trimmed, createdAt: Date.now() };
      setMessages((prev) => [...prev, userMsg]);
      setIsThinking(true);

      try {
        if (answerMode === "ai") {
          try {
            const result = await answerWithAI(apiKey, trimmed, documents, langInstructionFor(lang));
            setMessages((prev) => [
              ...prev,
              { id: nextMsgId(), role: "assistant", content: result.text, createdAt: Date.now(), sources: result.sources, mode: "ai" },
            ]);
          } catch (e) {
            const msg = e instanceof Error ? e.message : "";
            const fallback = answerOffline(
              trimmed,
              documents,
              documents.flatMap((d) => d.figures)
            );
            const note =
              msg === "AUTH_ERROR"
                ? "Your Claude API key seems invalid, so I've answered using offline analysis instead. Please check the key in Settings.\n\n"
                : "I couldn't reach the AI model, so I've answered using offline analysis instead.\n\n";
            setMessages((prev) => [
              ...prev,
              {
                id: nextMsgId(),
                role: "assistant",
                content: note + fallback.text,
                createdAt: Date.now(),
                sources: fallback.sources,
                mode: "offline",
              },
            ]);
          }
        } else {
          const result = answerOffline(
            trimmed,
            documents,
            documents.flatMap((d) => d.figures)
          );
          setMessages((prev) => [
            ...prev,
            { id: nextMsgId(), role: "assistant", content: result.text, createdAt: Date.now(), sources: result.sources, mode: "offline" },
          ]);
        }
      } finally {
        setIsThinking(false);
      }
    },
    [answerMode, apiKey, documents, lang]
  );

  const value = useMemo<AppState>(
    () => ({
      lang,
      setLang,
      documents,
      selectedDocId,
      selectDoc,
      uploadFiles,
      removeDoc,
      clearAllDocs,
      messages,
      sendQuestion,
      isThinking,
      apiKey,
      setApiKey,
      answerMode,
      newChat,
      uploadErrors,
      dismissUploadError,
      activeCitation,
      setActiveCitation,
    }),
    [
      lang,
      setLang,
      documents,
      selectedDocId,
      selectDoc,
      uploadFiles,
      removeDoc,
      clearAllDocs,
      messages,
      sendQuestion,
      isThinking,
      apiKey,
      setApiKey,
      answerMode,
      newChat,
      uploadErrors,
      dismissUploadError,
      activeCitation,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
