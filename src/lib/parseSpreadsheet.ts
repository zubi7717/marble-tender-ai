import * as XLSX from "xlsx";
import type { SpreadsheetData } from "../types";

export interface SheetParseResult {
  sheets: SpreadsheetData[];
  rawText: string;
}

/**
 * Parses an Excel/CSV file into structured sheet data (headers + rows)
 * and a flattened text representation for search/Q&A.
 */
export async function parseSpreadsheet(file: File): Promise<SheetParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheets: SpreadsheetData[] = [];
  const textParts: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const ws = workbook.Sheets[sheetName];
    const json: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "", raw: false });
    if (json.length === 0) continue;

    // Find the most plausible header row: first row with >=2 non-empty cells
    let headerRowIdx = 0;
    for (let i = 0; i < Math.min(json.length, 5); i++) {
      const nonEmpty = json[i].filter((c) => String(c).trim() !== "").length;
      if (nonEmpty >= 2) {
        headerRowIdx = i;
        break;
      }
    }
    const headers = json[headerRowIdx].map((h) => String(h).trim());
    const rows = json
      .slice(headerRowIdx + 1)
      .filter((r) => r.some((c) => String(c).trim() !== ""))
      .map((r) => headers.map((_, idx) => String(r[idx] ?? "").trim()));

    sheets.push({ sheetName, headers, rows: rows.slice(0, 2000) });

    textParts.push(`### Sheet: ${sheetName}`);
    textParts.push(headers.join(" | "));
    for (const row of rows.slice(0, 2000)) {
      textParts.push(row.join(" | "));
    }
  }

  return { sheets, rawText: textParts.join("\n") };
}
