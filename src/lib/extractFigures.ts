import type { ExtractedFigure } from "../types";

let idCounter = 0;
const nextId = () => `fig_${Date.now()}_${idCounter++}`;

const STONE_TYPES = [
  "marble", "granite", "travertine", "limestone", "onyx", "quartzite", "sandstone",
  "calacatta", "carrara", "crema marfil", "thassos", "emperador", "botticino",
  "rosso levanto", "nero marquina", "statuario", "perlato", "verde", "rosa portogallo",
  "رخام", "جرانيت", "ترافرتين", "حجر جيري", "أونيكس",
];

const UNIT_WORDS = [
  "sqm", "sq.m", "sq m", "m2", "m²", "sq.ft", "sqft", "ft2", "ft²",
  "ton", "tons", "tonne", "kg", "linear meter", "lm", "rmt", "nos", "no.", "pcs", "piece", "pieces",
  "slab", "slabs", "tile", "tiles",
];

const CURRENCY_WORDS = ["aed", "usd", "sar", "qar", "kwd", "omr", "bhd", "egp", "$", "€", "£", "ر.س", "د.إ"];

const DEADLINE_KEYWORDS = [
  "deadline", "submission date", "due date", "closing date", "validity", "delivery date",
  "completion date", "last date", "تاريخ التسليم", "آخر موعد", "تاريخ الإغلاق",
];

const THICKNESS_KEYWORDS = ["thickness", "thk", "mm thick", "سماكة"];

const NUM_RE = /-?\d{1,3}(?:[,\s]\d{3})*(?:\.\d+)?|-?\d+(?:\.\d+)?/;

function normalizeDigits(s: string): string {
  const map: Record<string, string> = {
    "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
    "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
  };
  return s.replace(/[٠-٩۰-۹]/g, (d) => map[d] ?? d);
}

function makeContext(text: string, index: number, span = 70): string {
  const start = Math.max(0, index - span);
  const end = Math.min(text.length, index + span);
  return (start > 0 ? "…" : "") + text.slice(start, end).trim() + (end < text.length ? "…" : "");
}

export function extractFigures(text: string, opts: { page?: number; sheet?: string } = {}): ExtractedFigure[] {
  const figures: ExtractedFigure[] = [];
  const norm = normalizeDigits(text);
  const lower = norm.toLowerCase();

  const qtyRe = new RegExp(`(${NUM_RE.source})\\s*(${UNIT_WORDS.join("|")})\\b`, "gi");
  let m: RegExpExecArray | null;
  let count = 0;
  while ((m = qtyRe.exec(lower)) && count < 80) {
    const value = m[1].replace(/[,\s]/g, "");
    const unit = m[2];
    const ctx = makeContext(norm, m.index);
    const stoneNearby = STONE_TYPES.find((s) => ctx.toLowerCase().includes(s));
    figures.push({
      id: nextId(),
      label: stoneNearby ? `Quantity (${capitalize(stoneNearby)})` : "Quantity",
      value,
      unit,
      page: opts.page,
      sheet: opts.sheet,
      confidence: stoneNearby ? "high" : "medium",
      context: ctx,
    });
    count++;
  }

  const rateRe = new RegExp(
    `(${CURRENCY_WORDS.map(escapeRe).join("|")})\\s*(${NUM_RE.source})|(${NUM_RE.source})\\s*(${CURRENCY_WORDS.map(escapeRe).join("|")})`,
    "gi"
  );
  count = 0;
  while ((m = rateRe.exec(lower)) && count < 60) {
    const value = (m[2] || m[3] || "").replace(/[,\s]/g, "");
    const currency = (m[1] || m[4] || "").toUpperCase();
    if (!value) continue;
    const ctx = makeContext(norm, m.index);
    const isPerUnit = /per\s*(sqm|sq\.?m|m2|m²|ton|kg|sq\.?ft)/i.test(ctx) || /\/\s*(sqm|m2|m²)/i.test(ctx);
    figures.push({
      id: nextId(),
      label: isPerUnit ? "Unit rate" : "Price",
      value,
      unit: currency,
      page: opts.page,
      sheet: opts.sheet,
      confidence: isPerUnit ? "high" : "medium",
      context: ctx,
    });
    count++;
  }

  const thickRe = new RegExp(`(${NUM_RE.source})\\s*mm\\b`, "gi");
  count = 0;
  while ((m = thickRe.exec(lower)) && count < 40) {
    const ctx = makeContext(norm, m.index);
    const isThickness = THICKNESS_KEYWORDS.some((k) => ctx.toLowerCase().includes(k));
    if (isThickness || /\d\s*mm\s*(thick|thk)/i.test(norm.slice(m.index, m.index + 20))) {
      figures.push({
        id: nextId(),
        label: "Thickness",
        value: m[1].replace(/[,\s]/g, ""),
        unit: "mm",
        page: opts.page,
        sheet: opts.sheet,
        confidence: "high",
        context: ctx,
      });
      count++;
    }
  }

  const dateRe = /\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s*\d{2,4})\b/gi;
  count = 0;
  while ((m = dateRe.exec(norm)) && count < 30) {
    const ctx = makeContext(norm, m.index, 90);
    const isDeadline = DEADLINE_KEYWORDS.some((k) => ctx.toLowerCase().includes(k));
    figures.push({
      id: nextId(),
      label: isDeadline ? "Deadline date" : "Date mentioned",
      value: m[1],
      page: opts.page,
      sheet: opts.sheet,
      confidence: isDeadline ? "high" : "low",
      context: ctx,
    });
    count++;
  }

  return dedupeFigures(figures);
}

function dedupeFigures(figures: ExtractedFigure[]): ExtractedFigure[] {
  const seen = new Set<string>();
  const out: ExtractedFigure[] = [];
  for (const f of figures) {
    const key = `${f.label}|${f.value}|${f.unit ?? ""}|${f.page ?? ""}|${f.sheet ?? ""}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(f);
    }
  }
  return out.sort((a, b) => confidenceRank(b.confidence) - confidenceRank(a.confidence)).slice(0, 150);
}

function confidenceRank(c: ExtractedFigure["confidence"]) {
  return c === "high" ? 2 : c === "medium" ? 1 : 0;
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function detectMentionedStoneTypes(text: string): string[] {
  const lower = text.toLowerCase();
  const found = STONE_TYPES.filter((s) => lower.includes(s));
  return Array.from(new Set(found.map((s) => capitalize(s))));
}
