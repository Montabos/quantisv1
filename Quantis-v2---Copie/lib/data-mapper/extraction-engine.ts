/**
 * Extraction engine - extracts data from sheet data using LLM instructions.
 */

import { getSheetData } from './sheet-extractor';
import type { StructureMetadata } from './sheet-extractor';
import type { Match } from './structure-analyzer';

export interface FileInput {
  filename: string;
  buffer: Buffer;
}

function resolveColumnIndex(
  column: number | string,
  rows: unknown[][],
  sheetName: string,
  structureMetadata: StructureMetadata
): number {
  if (typeof column === 'number') {
    return column >= 0 && column < (rows[0]?.length ?? 0) ? column : 0;
  }
  const colStr = String(column).trim().toLowerCase();
  for (const sheetInfo of structureMetadata.sheets) {
    if (sheetInfo.name !== sheetName) continue;
    const cols = sheetInfo.headers?.columns ?? [];
    for (let i = 0; i < cols.length; i++) {
      const label = cols[i];
      if (label && String(label).trim().toLowerCase() === colStr) return i;
    }
    for (let i = 0; i < cols.length; i++) {
      const label = cols[i];
      if (label && colStr.includes(String(label).trim().toLowerCase())) return i;
    }
  }
  for (let rowIdx = 0; rowIdx < Math.min(5, rows.length); rowIdx++) {
    const row = rows[rowIdx];
    if (!Array.isArray(row)) continue;
    for (let i = 0; i < row.length; i++) {
      const cell = row[i];
      if (cell != null && String(cell).trim().toLowerCase() === colStr) return i;
    }
  }
  return 0;
}

function extractCell(rows: unknown[][], row: number, col: number): unknown {
  if (row < 0 || col < 0 || row >= rows.length) return null;
  const r = rows[row];
  if (!Array.isArray(r) || col >= r.length) return null;
  const val = r[col];
  if (val == null || (typeof val === 'number' && isNaN(val))) return null;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/\s/g, '').replace(',', '.');
    const num = parseFloat(cleaned);
    return isNaN(num) ? val : num;
  }
  return val;
}

function extractLookup(rows: unknown[][], extraction: Match['extraction']): unknown {
  const label = (extraction as { source_label?: string }).source_label;
  if (!label) return null;
  const labelLower = label.toLowerCase();
  for (let idx = 0; idx < rows.length; idx++) {
    const row = rows[idx];
    if (!Array.isArray(row)) continue;
    for (let colIdx = 0; colIdx < row.length; colIdx++) {
      const cell = row[colIdx];
      if (typeof cell === 'string' && cell.toLowerCase().includes(labelLower)) {
        const valueCol = (typeof extraction.column === 'number' ? extraction.column : colIdx + 1) as number;
        return extractCell(rows, idx, valueCol);
      }
    }
  }
  return null;
}

function getRowsForMatch(
  files: FileInput[],
  extraction: Match['extraction'],
  structureMetadata: StructureMetadata
): unknown[][] | null {
  const sheetName = extraction.sheet || '';
  const sourceFile = extraction.source_file;
  const file = sourceFile
    ? files.find((f) => f.filename === sourceFile)
    : files[0];
  if (!file) return null;

  const sheetNames = structureMetadata.file_info?.sheets;
  const useSheet = sheetNames && sheetNames.length > 1 ? sheetName : null;
  return getSheetData(file.buffer, useSheet);
}

export function extract(
  files: FileInput[],
  analysisResult: { matches: Match[]; periods_detected: string[] },
  structureMetadata: StructureMetadata
): Record<string, unknown> | Record<string, Record<string, unknown>> {
  const matches = analysisResult.matches ?? [];
  const periods = analysisResult.periods_detected ?? [];

  if (periods.length > 0) {
    const out: Record<string, Record<string, unknown>> = {};
    for (const period of periods) {
      out[period] = extractPeriod(matches, period, files, structureMetadata);
    }
    return out;
  }

  return extractPeriod(matches, null, files, structureMetadata);
}

function extractPeriod(
  matches: Match[],
  period: string | null,
  files: FileInput[],
  structureMetadata: StructureMetadata
): Record<string, unknown> {
  const extracted: Record<string, unknown> = {};

  for (const match of matches) {
    const extraction = match.extraction;
    const extractionPeriod = extraction.period;

    if (period != null) {
      if (extractionPeriod != null && extractionPeriod !== period) continue;
    }

    try {
      const rows = getRowsForMatch(files, extraction, structureMetadata);
      if (!rows) {
        extracted[match.variable] = null;
        continue;
      }

      const row = extraction.row ?? 0;
      const col = extraction.column ?? 0;
      const sheetName = extraction.sheet || '';
      const colIdx = resolveColumnIndex(col, rows, sheetName, structureMetadata);
      const method = extraction.method ?? 'cell';

      let value: unknown;
      if (method === 'cell' || method === 'sum' || method === 'average') {
        value = extractCell(rows, row, colIdx);
      } else if (method === 'lookup') {
        value = extractLookup(rows, extraction);
      } else {
        value = extractCell(rows, row, colIdx);
      }
      extracted[match.variable] = value;
    } catch {
      extracted[match.variable] = null;
    }
  }

  return extracted;
}
