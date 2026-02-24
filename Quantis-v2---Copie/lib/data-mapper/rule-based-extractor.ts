/**
 * Extraction par règles : correspondance de libellés dans les fichiers (sans API externe).
 */

import * as XLSX from 'xlsx';
import { getConfigLoader } from './config-loader';

export interface FileInput {
  filename: string;
  buffer: Buffer;
}

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function labelMatches(cellValue: unknown, labels: string[]): boolean {
  if (cellValue == null || cellValue === '') return false;
  const cellStr = normalize(String(cellValue));
  for (const label of labels) {
    const normLabel = normalize(label);
    if (cellStr === normLabel || cellStr.includes(normLabel) || normLabel.includes(cellStr)) {
      return true;
    }
  }
  return false;
}

function parseNumericValue(val: unknown): number | null {
  if (val == null) return null;
  if (typeof val === 'number') return isNaN(val) ? null : val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/\u202f/g, '').replace(/\s/g, '').replace(',', '.');
    const n = parseFloat(cleaned);
    return isNaN(n) ? null : n;
  }
  return null;
}

function findColumnIndex(headerRow: unknown[], columnLabel: string): number {
  const colNorm = normalize(columnLabel);
  for (let i = 0; i < headerRow.length; i++) {
    const cell = Array.isArray(headerRow) ? headerRow[i] : null;
    if (cell == null) continue;
    const cellNorm = normalize(String(cell));
    if (cellNorm === colNorm || cellNorm.includes(colNorm) || colNorm.includes(cellNorm)) {
      return i;
    }
  }
  return -1;
}

/**
 * Extrait les données des fichiers via correspondance de libellés (sans LLM).
 */
export function extractFromFiles(
  files: FileInput[]
): Record<string, unknown> | Record<string, Record<string, unknown>> {
  const configLoader = getConfigLoader();
  configLoader.load();
  const variables = configLoader.getAllVariables();

  const allData: Record<string, unknown> = {};

  for (const file of files) {
    const wb = XLSX.read(file.buffer, { type: 'buffer' });
    const sheetNames = wb.SheetNames?.length ? wb.SheetNames : ['Sheet1'];

    for (const sheetName of sheetNames) {
      const ws = wb.Sheets[sheetName];
      const rows = (XLSX.utils.sheet_to_json(ws, { header: 1, defval: null }) as unknown[][]) ?? [];
      if (!rows || rows.length < 2) continue;

      const headerRow = rows[0];
      const headerRow2 = rows.length > 1 ? rows[1] : null;

      for (const varDef of variables) {
        const sourceLoc = varDef.source_location;
        if (!sourceLoc) continue;

        const expectedSheet = (sourceLoc.sheet ?? '').toLowerCase().replace(/[\s_]/g, '');
        const actualSheet = sheetName.toLowerCase().replace(/[\s_]/g, '');
        if (expectedSheet && !actualSheet.includes(expectedSheet) && !expectedSheet.includes(actualSheet)) {
          continue;
        }

        const rowLabel = sourceLoc.row_label ?? varDef.description ?? '';
        const columnLabel = sourceLoc.column ?? 'Net';
        const labelsToMatch = [
          rowLabel,
          ...(varDef.synonyms ?? []).slice(0, 5),
        ].filter(Boolean);

        if (labelsToMatch.length === 0) continue;

        const colCandidates: number[] = [];
        const colIdx = findColumnIndex(headerRow, columnLabel);
        if (colIdx >= 0) colCandidates.push(colIdx);
        if (headerRow2) {
          const col2 = findColumnIndex(headerRow2, columnLabel);
          if (col2 >= 0 && !colCandidates.includes(col2)) colCandidates.push(col2);
        }
        if (colCandidates.length === 0) {
          const maxCols = Math.min(Array.isArray(headerRow) ? headerRow.length : 10, 10);
          for (let c = 1; c <= maxCols; c++) colCandidates.push(c);
        }

        for (let rowIdx = 1; rowIdx < rows.length; rowIdx++) {
          const row = rows[rowIdx];
          if (!Array.isArray(row)) continue;

          const firstCell = row[0];
          if (!labelMatches(firstCell, labelsToMatch)) continue;

          for (const c of colCandidates) {
            const value = row[c];
            const numVal = parseNumericValue(value);
            if (numVal !== null) {
              allData[varDef.name] = numVal;
              break;
            }
          }
          break;
        }
      }
    }
  }

  return allData;
}
