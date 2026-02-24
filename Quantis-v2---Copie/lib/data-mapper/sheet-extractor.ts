/**
 * Sheet extractor - extracts structure from Excel/CSV using xlsx.
 * Replaces pandas_extractor.
 */

import * as XLSX from 'xlsx';

const DEFAULT_SAMPLE_ROWS = parseInt(process.env.DATA_MAPPER_SAMPLE_ROWS ?? '150', 10);
const MAX_ROWS_READ = 2000;

export interface SheetInfo {
  name: string;
  dimensions: { rows: number; cols: number };
  headers: {
    detected: boolean;
    row_index: number;
    columns: (string | null)[];
  };
  data_types: Record<string, string>;
  structure: string;
  sample_data: unknown[][];
  empty_cells_ratio?: number;
  error?: string;
}

export interface StructureMetadata {
  file_info: {
    filename: string;
    file_type: string;
    encoding?: string;
    size?: number;
    modified?: string;
    sheets?: string[];
  };
  sheets: SheetInfo[];
}

function toArrayOfArrays(ws: XLSX.WorkSheet, range?: XLSX.Range): unknown[][] {
  const r = range ?? XLSX.utils.decode_range(ws['!ref'] ?? 'A1');
  const out: unknown[][] = [];
  for (let R = r.s.r; R <= Math.min(r.e.r, MAX_ROWS_READ - 1); R++) {
    const row: unknown[] = [];
    for (let C = r.s.c; C <= r.e.c; C++) {
      const addr = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = ws[addr];
      row.push(cell?.v ?? null);
    }
    out.push(row);
  }
  return out;
}

function detectHeaders(rows: unknown[][]): { detected: boolean; row_index: number; columns: (string | null)[] } {
  const cols = rows[0]?.length ?? 0;
  for (let rowIdx = 0; rowIdx < Math.min(5, rows.length); rowIdx++) {
    const row = rows[rowIdx];
    if (!row || row.length === 0) continue;

    let stringCount = 0;
    let numericCount = 0;
    for (const v of row) {
      if (v == null || v === '') continue;
      if (typeof v === 'string' && v.trim().length > 0) stringCount++;
      else if (typeof v === 'number' || (typeof v === 'string' && !isNaN(parseFloat(v)))) numericCount++;
    }
    const nonNull = row.filter((v) => v != null && v !== '').length;
    if (stringCount > numericCount && stringCount > nonNull * 0.5) {
      const columns = row.map((v) => (v != null ? String(v) : null));
      return { detected: true, row_index: rowIdx, columns };
    }
  }
  const columns = Array.from({ length: cols }, (_, i) => `Column_${i}`);
  return { detected: false, row_index: 0, columns };
}

function analyzeDataframe(rows: unknown[][], sheetName: string, sampleRows: number): SheetInfo {
  const numRows = rows.length;
  const numCols = numRows > 0 ? Math.max(...rows.map((r) => (Array.isArray(r) ? r.length : 0))) : 0;

  const headers = detectHeaders(rows);
  const dataTypes: Record<string, string> = {};
  for (let c = 0; c < Math.min(numCols, 20); c++) {
    let hasNum = false;
    let hasStr = false;
    for (let r = 0; r < numRows; r++) {
      const row = rows[r];
      const val = Array.isArray(row) ? row[c] : null;
      if (val == null) continue;
      if (typeof val === 'number' || (typeof val === 'string' && !isNaN(parseFloat(val)))) hasNum = true;
      else hasStr = true;
    }
    dataTypes[`Column_${c}`] = hasNum ? 'numeric' : hasStr ? 'string' : 'unknown';
  }

  const nSample = Math.min(sampleRows, numRows);
  const sampleData = rows.slice(0, nSample);

  let emptyCount = 0;
  let totalCount = 0;
  for (const row of rows) {
    for (const cell of Array.isArray(row) ? row : []) {
      totalCount++;
      if (cell == null || cell === '') emptyCount++;
    }
  }
  const emptyRatio = totalCount > 0 ? emptyCount / totalCount : 0;

  return {
    name: sheetName,
    dimensions: { rows: numRows, cols: numCols },
    headers,
    data_types: dataTypes,
    structure: 'grid',
    sample_data: sampleData,
    empty_cells_ratio: emptyRatio,
  };
}

export function extractStructureFromBuffer(
  buffer: Buffer,
  filename: string,
  fileType: 'excel' | 'csv'
): StructureMetadata {
  const structure: StructureMetadata = {
    file_info: {
      filename,
      file_type: fileType,
      size: buffer.length,
    },
    sheets: [],
  };

  if (fileType === 'excel') {
    const wb = XLSX.read(buffer, { type: 'buffer' });
    structure.file_info.sheets = wb.SheetNames;
    for (const sheetName of wb.SheetNames) {
      try {
        const ws = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null }) as unknown[][];
        structure.sheets.push(analyzeDataframe(rows, sheetName, DEFAULT_SAMPLE_ROWS));
      } catch (e) {
        structure.sheets.push({
          name: sheetName,
          dimensions: { rows: 0, cols: 0 },
          headers: { detected: false, row_index: 0, columns: [] },
          data_types: {},
          structure: 'grid',
          sample_data: [],
          error: String(e),
        });
      }
    }
  } else {
    const wb = XLSX.read(buffer, { type: 'buffer', raw: true });
    const firstSheet = wb.SheetNames[0];
    const ws = wb.Sheets[firstSheet];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null }) as unknown[][];
    structure.sheets = [analyzeDataframe(rows, 'Sheet1', DEFAULT_SAMPLE_ROWS)];
  }

  return structure;
}

export function getSheetData(buffer: Buffer, sheetName?: string | null): unknown[][] {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const name = sheetName && wb.SheetNames.includes(sheetName) ? sheetName : wb.SheetNames[0];
  const ws = wb.Sheets[name];
  return (XLSX.utils.sheet_to_json(ws, { header: 1, defval: null }) as unknown[][]) ?? [];
}
