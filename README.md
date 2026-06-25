# Sangtarash — Marble & Stone Tender Intelligence

**Sangtarash** (Persian/Urdu: سنگ تراش, "stone carver") is a NotebookLM-style document intelligence workspace built specifically for marble and natural stone trading companies evaluating tenders. Upload BOQs (Bills of Quantities), technical drawings, supplier correspondence, and scanned notes — then ask questions about them in **English, Arabic, or Urdu**, by typing or speaking, and get answers grounded in your actual documents with traceable citations back to the page or sheet they came from.

It works **completely offline**, with zero setup and no account — and can optionally be upgraded with your own Claude API key for deeper AI-generated reasoning.

> Built as a frontend-only single-page app: no backend, no database, deployable for free on Vercel/Netlify/GitHub Pages.

---

## ✨ Features

### Document ingestion
- **PDF** — text extraction per page via `pdf.js`, with automatic OCR fallback for scanned pages or technical drawings that have no embedded text layer.
- **Excel / CSV / TSV** — full spreadsheet parsing (`xlsx`/`SheetJS`) into structured sheets, with header detection.
- **Images (JPG/PNG/WEBP)** — OCR via `tesseract.js`, supporting English and Arabic-script text (which also reasonably covers Urdu glyph shapes).
- **Plain text / Markdown** — direct ingestion.
- Drag-and-drop or click-to-upload, multi-file, with per-file progress and graceful failure handling.

### Expert-level extraction
A domain-tuned extraction engine (not generic NER) scans every document for the figures a stone estimator actually cares about:
- Quantities with units (sqm, sq.ft, tons, slabs, pieces…)
- Unit rates and prices (AED, USD, SAR, QAR, KWD, OMR, BHD, EGP, $, €, £, ر.س, د.إ…)
- Material/stone type detection (Calacatta, Carrara, Travertine, Granite, Onyx, Nero Marquina, etc., in English and Arabic)
- Thicknesses (mm)
- Deadlines and key dates
- Confidence scoring (high/medium/low) per extracted figure, with the surrounding context kept for verification

### Ask anything — two answer modes
1. **Offline analysis (default, no setup):** a local BM25-style relevance ranker chunks and searches across all uploaded documents, pulls matching structured figures, and assembles a grounded, cited answer — entirely in the browser, no network call, no API key.
2. **AI-powered (optional):** add your own Claude API key in Settings and the same retrieval step feeds the most relevant excerpts to Claude (`claude-sonnet-4-6`) for richer, more flexible reasoning — while still citing sources. If the key is missing/invalid or the request fails, the app gracefully falls back to offline mode and tells you why.

Every answer shows clickable **source chips** (document + page/sheet) that jump the document preview straight to the cited passage.

### Trilingual interface — English · Arabic · Urdu
- Full UI translation, not just labels — including empty states, errors, and suggested questions.
- Automatic right-to-left (RTL) layout for Arabic and Urdu, including mirrored icons where appropriate.
- Appropriate font stacks per script (Noto Kufi Arabic / Noto Sans Arabic / Noto Nastaliq Urdu).
- The Q&A engine itself understands basic Arabic/Urdu question keywords (quantity, price, deadline, etc.) for the offline mode.

### Voice input
Built on the browser's native **Web Speech API** — no API key, no extra dependency. Click the mic, speak your question in your selected interface language, and it's transcribed into the input box. Falls back gracefully with a clear message in browsers that don't support it (e.g. Firefox).

### Document workspace
- **Library** — sortable list of all uploaded documents with live processing status.
- **Preview** — tabbed view per document: visual **Summary** (thumbnail, detected materials, key figures), **Extracted data** (every structured figure found, with confidence and context), and **Raw text** (full page-by-page or sheet-by-sheet content, with the cited passage highlighted when you click a source chip in chat).
- **Chat** — NotebookLM-style conversation panel with suggested starter questions, source citations, copy-to-clipboard, and a "new conversation" reset.

---

## 🪨 Design

The visual identity is grounded in the subject rather than a generic AI-app look: a dark, layered "slab" palette (charcoal base, warm brass-gold and muted sage accents) evokes a quarry-inspection desk at night — appropriate for reviewing technical drawings and BOQs. The signature motif is an animated **marble vein line**, used as the app mark and loading state, and reused conceptually as the citation system: an answer's source "traces back" into the document like a vein running through stone.

---

## 🛠 Tech stack

| Layer | Choice |
|---|---|
| Framework | React 19 + TypeScript, Vite |
| Styling | Tailwind CSS (custom design tokens — see `tailwind.config.js`) |
| PDF parsing | `pdf.js` (`pdfjs-dist`) |
| Spreadsheet parsing | `xlsx` (SheetJS) |
| OCR | `tesseract.js` (English + Arabic script models) |
| Icons | `lucide-react` |
| Voice input | Native Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) |
| AI (optional) | Anthropic Messages API, called directly from the browser with the user's own key |
| Persistence | `localStorage` only (API key + language preference) — no backend, no database |

---

## 🚀 Getting started

```bash
npm install
npm run dev       # local dev server
npm run build     # production build → dist/
npm run preview   # preview the production build locally
```

No environment variables or `.env` file are required to run the app. Everything — including document parsing, OCR, and the offline Q&A engine — runs entirely client-side.

### Using your own Claude API key (optional)
Open **Settings** (gear icon, top right) and paste an Anthropic API key (starts with `sk-ant-`). It's stored only in your browser's `localStorage` and sent only to `api.anthropic.com` — never to any other server. Remove it any time from the same panel to fall back to fully offline mode.

> ⚠️ Note: because the key is used directly from the browser, anyone with access to that browser/profile could read it from `localStorage`. This is acceptable for a personal demo or internal tool; for a production multi-user deployment, proxy the Anthropic API call through your own backend instead and never expose a shared key client-side.

---

## 📦 Deployment

### Deploy to Vercel
1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Framework preset: **Vite** (auto-detected). Build command `npm run build`, output directory `dist` (already configured in `vercel.json`).
4. Deploy — no environment variables needed.

### Deploy to GitHub Pages / Netlify
Works the same way since it's a static SPA — just make sure the host serves `index.html` for all routes (see `vercel.json` for the rewrite rule; Netlify needs an equivalent `_redirects` file with `/* /index.html 200`).

---

## 📁 Project structure

```
src/
  components/        UI components (chat, library, preview, upload, settings, top bar)
  hooks/             AppContext (global state) + useSpeechRecognition
  i18n/              Translation strings for English / Arabic / Urdu
  lib/
    parsePdf.ts          PDF text extraction + page rendering
    parseSpreadsheet.ts  Excel/CSV parsing
    ocr.ts               Tesseract.js wrapper
    extractFigures.ts    Domain-specific figure extraction (quantities, rates, dates…)
    offlineQA.ts         Local search/ranking + templated answer synthesis
    aiQA.ts              Optional Claude API integration
    processFile.ts       Routes uploads to the right parser
    storage.ts           localStorage helpers
  types/             Shared TypeScript types
```

---

## ⚠️ Known limitations (by design, for a frontend-only demo)

- Documents are **not persisted** between page reloads (no backend/database) — this is a live working session, not a saved library. Adding `IndexedDB` persistence would be a natural next step.
- OCR (`tesseract.js`) fetches its worker/language data from a public CDN at runtime, so OCR requires an internet connection even though the rest of the app works fully offline.
- The offline Q&A engine uses pattern-based extraction and BM25-style ranking — it's genuinely useful and fully grounded in your documents, but it is not a substitute for a large language model's reasoning. That's exactly why the optional AI mode exists.
- Large files (>25MB) are skipped to keep in-browser processing responsive.

---

## License

Built as an academic/portfolio assignment. Feel free to fork and extend.
