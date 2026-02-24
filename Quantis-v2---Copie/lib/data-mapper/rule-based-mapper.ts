/**
 * Mapper par règles : extraction par correspondance de libellés (sans API externe).
 */

import { extractFromFiles } from './rule-based-extractor';
import { build } from './database-builder';
import { MappingResult, type MappingResultData } from './result';
import type { Match } from './structure-analyzer';

export interface FileInput {
  filename: string;
  buffer: Buffer;
}

/**
 * Traite les fichiers par extraction par règles.
 */
export function processFiles(files: FileInput[]): MappingResult {
  if (files.length === 0) {
    throw new Error('Aucun fichier fourni');
  }

  const allowed = ['.xlsx', '.xls', '.csv'];
  for (const f of files) {
    const ext = f.filename.toLowerCase().slice(f.filename.lastIndexOf('.'));
    if (!allowed.includes(ext)) {
      throw new Error(`Type non supporté: ${f.filename}. Utilisez .xlsx, .xls ou .csv`);
    }
  }

  const extractedData = extractFromFiles(files);

  const matches: Match[] = Object.keys(extractedData).map((variable) => ({
    variable,
    confidence: 1.0,
    extraction: { method: 'lookup' as const, sheet: '', row: 0, column: 0 },
    source_label: variable,
  }));

  const analysisResult = {
    document_type: 'Combined',
    periods_detected: [] as string[],
    matches,
    unmapped_variables: [] as { variable: string; reason: string; category?: string }[],
    low_confidence_mappings: [] as { variable: string; confidence: number; reason: string }[],
  };

  const database = build(
    extractedData,
    analysisResult,
    { file_info: { filename: files[0].filename } },
    files.map((f) => f.filename)
  );

  return new MappingResult(database as unknown as MappingResultData);
}
