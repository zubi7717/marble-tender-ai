import type { TenderDocument, SourceRef } from "../types";
import { rankChunks, buildChunksForDoc } from "./offlineQA";

export interface AIAnswer {
  text: string;
  sources: SourceRef[];
}

const SYSTEM_PROMPT = `You are Sangtarash, an expert marble and natural stone tender evaluator. You read bills of quantities (BOQs), technical drawings, and supplier correspondence the way a senior stone estimator would: precise about quantities, unit rates, finishes, thicknesses, tolerances, and deadlines. You answer in the same language the user asked in (English, Arabic, or Urdu). Base every answer strictly on the provided document excerpts — if the excerpts don't contain the answer, say so plainly rather than guessing. Keep answers concise, structured with bullet points for figures, and cite which document/page/sheet each fact comes from inline (e.g. "(Page 3)" or "(Sheet: BOQ)").`;

export async function answerWithAI(
  apiKey: string,
  question: string,
  docs: TenderDocument[],
  langInstruction: string
): Promise<AIAnswer> {
  const readyDocs = docs.filter((d) => d.status === "ready");
  const allChunks = readyDocs.flatMap(buildChunksForDoc);
  const ranked = rankChunks(question, allChunks, 8);

  const sources: SourceRef[] = ranked.map((r) => ({
    docId: r.chunk.docId,
    docName: r.chunk.docName,
    page: r.chunk.page,
    sheet: r.chunk.sheet,
    snippet: r.chunk.text.slice(0, 220),
    score: r.score,
  }));

  const contextBlocks = ranked
    .map((r, i) => {
      const loc = r.chunk.page ? `Page ${r.chunk.page}` : r.chunk.sheet ? `Sheet: ${r.chunk.sheet}` : "Document";
      return `[Excerpt ${i + 1} — ${r.chunk.docName} — ${loc}]\n${r.chunk.text}`;
    })
    .join("\n\n---\n\n");

  const userContent = contextBlocks
    ? `Document excerpts:\n\n${contextBlocks}\n\n---\n\nQuestion: ${question}\n\n${langInstruction}`
    : `No document excerpts matched this question. Question: ${question}\n\n${langInstruction}\n\nLet the user know no relevant content was found in their uploaded documents.`;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1200,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userContent }],
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    if (response.status === 401) {
      throw new Error("AUTH_ERROR");
    }
    throw new Error(`API_ERROR: ${response.status} ${errBody.slice(0, 200)}`);
  }

  const data = await response.json();
  const text = (data.content ?? [])
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("\n")
    .trim();

  return { text: text || "I didn't get a usable response from the AI model. Please try again.", sources };
}
