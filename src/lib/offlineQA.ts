import type { TenderDocument, SourceRef, ExtractedFigure } from "../types";
import { detectMentionedStoneTypes } from "./extractFigures";

interface IndexedChunk {
  docId: string;
  docName: string;
  page?: number;
  sheet?: string;
  text: string;
  tokens: string[];
}

const STOPWORDS = new Set([
  "the", "is", "are", "a", "an", "of", "in", "on", "for", "to", "and", "or", "what", "how",
  "this", "that", "with", "do", "does", "i", "you", "it", "be", "was", "were", "by", "as", "at",
  "ما", "هو", "هل", "في", "من", "إلى", "على", "عن", "كم", "كيف",
  "کیا", "ہے", "میں", "کا", "کی", "کے", "اور", "کو",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

export function buildChunksForDoc(doc: TenderDocument): IndexedChunk[] {
  const chunks: IndexedChunk[] = [];

  if (doc.pages && doc.pages.length > 0) {
    for (const p of doc.pages) {
      if (!p.text.trim()) continue;
      for (const part of splitLong(p.text)) {
        chunks.push({ docId: doc.id, docName: doc.name, page: p.page, text: part, tokens: tokenize(part) });
      }
    }
  } else if (doc.sheets && doc.sheets.length > 0) {
    for (const s of doc.sheets) {
      const headerLine = s.headers.join(" | ");
      const groupSize = 25;
      for (let i = 0; i < s.rows.length; i += groupSize) {
        const group = s.rows.slice(i, i + groupSize).map((r) => r.join(" | "));
        const text = `${headerLine}\n${group.join("\n")}`;
        chunks.push({ docId: doc.id, docName: doc.name, sheet: s.sheetName, text, tokens: tokenize(text) });
      }
      if (s.rows.length === 0) {
        chunks.push({ docId: doc.id, docName: doc.name, sheet: s.sheetName, text: headerLine, tokens: tokenize(headerLine) });
      }
    }
  } else if (doc.rawText.trim()) {
    for (const part of splitLong(doc.rawText)) {
      chunks.push({ docId: doc.id, docName: doc.name, text: part, tokens: tokenize(part) });
    }
  }

  return chunks;
}

function splitLong(text: string, maxLen = 900): string[] {
  if (text.length <= maxLen) return [text];
  const parts: string[] = [];
  let i = 0;
  while (i < text.length) {
    parts.push(text.slice(i, i + maxLen));
    i += maxLen - 100;
  }
  return parts;
}

interface ScoredChunk {
  chunk: IndexedChunk;
  score: number;
}

export function rankChunks(query: string, allChunks: IndexedChunk[], topK = 6): ScoredChunk[] {
  const qTokens = Array.from(new Set(tokenize(query)));
  if (qTokens.length === 0 || allChunks.length === 0) return [];

  const df: Record<string, number> = {};
  for (const tok of qTokens) {
    df[tok] = allChunks.filter((c) => c.tokens.includes(tok)).length;
  }

  const scored: ScoredChunk[] = allChunks.map((chunk) => {
    let score = 0;
    const tokenSet = chunk.tokens;
    const freq: Record<string, number> = {};
    for (const t of tokenSet) freq[t] = (freq[t] ?? 0) + 1;

    for (const qt of qTokens) {
      const tf = freq[qt] ?? 0;
      if (tf === 0) continue;
      const idf = Math.log((allChunks.length + 1) / (df[qt] + 1)) + 1;
      score += tf * idf;
    }
    if (qTokens.length > 1 && chunk.text.toLowerCase().includes(query.toLowerCase().trim())) {
      score += 5;
    }
    score = score / Math.log(chunk.text.length + 10);
    return { chunk, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

function buildSnippet(chunkText: string, queryTokens: string[], span = 160): string {
  const lower = chunkText.toLowerCase();
  let bestIdx = -1;
  for (const t of queryTokens) {
    const idx = lower.indexOf(t);
    if (idx >= 0) {
      bestIdx = idx;
      break;
    }
  }
  if (bestIdx === -1) return chunkText.slice(0, span).trim() + (chunkText.length > span ? "…" : "");
  const start = Math.max(0, bestIdx - span / 2);
  const end = Math.min(chunkText.length, bestIdx + span);
  return (start > 0 ? "…" : "") + chunkText.slice(start, end).trim() + (end < chunkText.length ? "…" : "");
}

export interface OfflineAnswer {
  text: string;
  sources: SourceRef[];
}

export function answerOffline(
  question: string,
  docs: TenderDocument[],
  allFigures: ExtractedFigure[]
): OfflineAnswer {
  const readyDocs = docs.filter((d) => d.status === "ready");
  if (readyDocs.length === 0) {
    return {
      text: "There are no processed documents yet — upload a BOQ, drawing, or supplier note and I'll be able to answer questions about it.",
      sources: [],
    };
  }

  const allChunks = readyDocs.flatMap(buildChunksForDoc);
  const ranked = rankChunks(question, allChunks, 6);
  const qLower = question.toLowerCase();
  const qTokens = Array.from(new Set(tokenize(question)));

  const isQuantityQ = /\b(quantity|qty|how much|how many|total|كمية|كم|مقدار)\b/i.test(qLower);
  const isPriceQ = /\b(price|rate|cost|aed|usd|amount|سعر|تكلفة|قیمت)\b/i.test(qLower);
  const isDeadlineQ = /\b(deadline|due|submission|closing|when|date|موعد|تاريخ|آخر|تاریخ)\b/i.test(qLower);
  const isCompareQ = /\b(compare|difference|versus|vs\.?|across documents|قارن|موازنہ)\b/i.test(qLower);
  const isStoneTypeQ = /\b(stone|marble|granite|type|نوع|قسم)\b/i.test(qLower);

  const sources: SourceRef[] = ranked.map((r) => ({
    docId: r.chunk.docId,
    docName: r.chunk.docName,
    page: r.chunk.page,
    sheet: r.chunk.sheet,
    snippet: buildSnippet(r.chunk.text, qTokens),
    score: r.score,
  }));

  const lines: string[] = [];

  // Stone-type questions can be answered purely from material-name detection,
  // even when generic words like "stone" or "type" don't literally appear in
  // the document. But quantity/price/deadline intent always takes priority —
  // "total marble quantity" should answer the quantity, not just list materials.
  if (isStoneTypeQ && !isQuantityQ && !isPriceQ && !isDeadlineQ) {
    const types = readyDocs.flatMap((d) => detectMentionedStoneTypes(d.rawText));
    const uniqueTypes = Array.from(new Set(types));
    if (uniqueTypes.length > 0) {
      const fallbackSnippet = ranked.length > 0 ? sources[0].snippet : readyDocs[0].rawText.slice(0, 200);
      return {
        text: `Stone/material types mentioned across the documents: ${uniqueTypes.join(", ")}.\n\nMost relevant passage:\n${fallbackSnippet}`,
        sources: ranked.length > 0 ? sources : [],
      };
    }
  }

  if (ranked.length === 0) {
    return {
      text: `I couldn't find a strong match for that in ${
        readyDocs.length === 1 ? `"${readyDocs[0].name}"` : `the ${readyDocs.length} uploaded documents`
      }. Try rephrasing with terms that are likely to appear in the document itself — e.g. a material name, a BOQ item, or a section heading.`,
      sources: [],
    };
  }

  if (isQuantityQ || isPriceQ) {
    const relevantFigures = allFigures.filter((f) => {
      const text = (f.label + " " + f.context).toLowerCase();
      return qTokens.some((t) => text.includes(t)) || (isQuantityQ && /quantity/i.test(f.label)) || (isPriceQ && /rate|price/i.test(f.label));
    });
    const top = relevantFigures.slice(0, 6);
    if (top.length > 0) {
      lines.push(
        isQuantityQ
          ? "Here are the relevant quantities I found across the documents:"
          : "Here are the relevant prices / unit rates I found:"
      );
      for (const f of top) {
        const loc = f.page ? `p.${f.page}` : f.sheet ? f.sheet : "";
        lines.push(`• ${f.label}: ${formatNumber(f.value)}${f.unit ? " " + f.unit : ""}${loc ? `  (${loc})` : ""}`);
      }
      lines.push("");
      lines.push("Based on the surrounding text, here's the most relevant passage:");
      lines.push(sources[0].snippet);
    } else {
      lines.push("I didn't find a clearly structured figure for that, but here's the closest relevant passage:");
      lines.push(sources[0].snippet);
    }
  } else if (isDeadlineQ) {
    const dateFigures = allFigures.filter((f) => /date/i.test(f.label));
    const deadlineFigures = dateFigures.filter((f) => /deadline/i.test(f.label));
    const pick = deadlineFigures.length > 0 ? deadlineFigures : dateFigures;
    if (pick.length > 0) {
      lines.push("Here are the dates I found that look relevant to deadlines or key dates:");
      for (const f of pick.slice(0, 5)) {
        const loc = f.page ? `p.${f.page}` : f.sheet ? f.sheet : "";
        lines.push(`• ${f.value}${loc ? `  (${loc})` : ""} — confidence: ${f.confidence}`);
      }
    } else {
      lines.push("I couldn't find an explicit date near deadline-related keywords. Closest relevant passage:");
      lines.push(sources[0].snippet);
    }
  } else if (isStoneTypeQ) {
    const types = readyDocs.flatMap((d) => detectMentionedStoneTypes(d.rawText));
    const uniqueTypes = Array.from(new Set(types));
    if (uniqueTypes.length > 0) {
      lines.push(`Stone/material types mentioned across the documents: ${uniqueTypes.join(", ")}.`);
      lines.push("");
      lines.push("Most relevant passage:");
      lines.push(sources[0].snippet);
    } else {
      lines.push(sources[0].snippet);
    }
  } else if (isCompareQ && readyDocs.length > 1) {
    lines.push(`Comparing across your ${readyDocs.length} documents:`);
    for (const doc of readyDocs) {
      const docChunks = buildChunksForDoc(doc);
      const docRanked = rankChunks(question, docChunks, 1);
      if (docRanked.length > 0) {
        lines.push(`\n**${doc.name}**`);
        lines.push(buildSnippet(docRanked[0].chunk.text, qTokens, 140));
      }
    }
  } else {
    lines.push("Here's what I found in the documents relevant to your question:");
    lines.push("");
    for (let i = 0; i < Math.min(3, sources.length); i++) {
      const loc = sources[i].page ? `Page ${sources[i].page}` : sources[i].sheet ? sources[i].sheet : sources[i].docName;
      lines.push(`**${loc}** — ${sources[i].snippet}`);
      lines.push("");
    }
  }

  lines.push("");
  lines.push(
    `_This is offline pattern-based analysis across ${readyDocs.length} document${readyDocs.length > 1 ? "s" : ""}. Add a Claude API key in Settings for deeper, AI-generated reasoning._`
  );

  return { text: lines.join("\n"), sources };
}

function formatNumber(v: string): string {
  const n = Number(v);
  if (Number.isNaN(n)) return v;
  return n.toLocaleString();
}

export function buildCorpusStats(docs: TenderDocument[]) {
  const ready = docs.filter((d) => d.status === "ready");
  const totalWords = ready.reduce((sum, d) => sum + d.wordCount, 0);
  return { docCount: ready.length, totalWords };
}
