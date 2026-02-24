/**
 * Main DataMapper - orchestrates the mapping process.
 */

import { extractStructureFromBuffer } from './sheet-extractor';
import { analyze, analyzeMultiple, analyzeSheet } from './structure-analyzer';
import { extract } from './extraction-engine';
import { build } from './database-builder';
import { MappingResult, type MappingResultData } from './result';
import { getConfigLoader } from './config-loader';
import type { StructureMetadata } from './sheet-extractor';
import type { AnalysisResult } from './structure-analyzer';

export interface FileInput {
  filename: string;
  buffer: Buffer;
}

export async function processFiles(
  files: FileInput[],
  options?: {
    useCache?: boolean;
    refineLowConfidence?: boolean;
    parallelAnalysis?: boolean;
  }
): Promise<MappingResult> {
  const useCache = options?.useCache ?? true;
  const parallelAnalysis = options?.parallelAnalysis ?? true;

  if (files.length === 0) {
    throw new Error('No valid files to process');
  }

  const allowed = ['.xlsx', '.xls', '.csv'];
  for (const f of files) {
    const ext = f.filename.toLowerCase().slice(f.filename.lastIndexOf('.'));
    if (!allowed.includes(ext)) {
      throw new Error(`Unsupported file type: ${f.filename}. Use .xlsx, .xls or .csv`);
    }
  }

  const configLoader = getConfigLoader();
  configLoader.load();

  const structuresList: StructureMetadata[] = [];
  for (const f of files) {
    const fileType = f.filename.toLowerCase().endsWith('.csv') ? 'csv' : 'excel';
    structuresList.push(extractStructureFromBuffer(f.buffer, f.filename, fileType));
  }

  let combinedAnalysis: AnalysisResult;

  if (files.length === 1 && structuresList[0].sheets.length === 1) {
    combinedAnalysis = await analyze(structuresList[0], useCache);
  } else if (files.length === 1 && !parallelAnalysis) {
    combinedAnalysis = await analyze(structuresList[0], useCache);
  } else if (files.length > 1 && !parallelAnalysis) {
    combinedAnalysis = await analyzeMultiple(
      structuresList,
      files.map((f) => f.filename),
      useCache
    );
  } else if (parallelAnalysis && structuresList.some((s) => s.sheets.length > 1)) {
    const tasks: Array<{ structure: StructureMetadata; fileIdx: number; sheetName: string }> = [];
    for (let i = 0; i < structuresList.length; i++) {
      const struct = structuresList[i];
      const fileBasename = files[i].filename;
      for (const sheet of struct.sheets) {
        if (sheet.name) {
          tasks.push({
            structure: {
              file_info: struct.file_info,
              sheets: [sheet],
            },
            fileIdx: i,
            sheetName: sheet.name,
          });
        }
      }
    }
    const results = await Promise.all(
      tasks.map((t) =>
        analyzeSheet(t.structure, files[t.fileIdx].filename, t.sheetName, useCache)
      )
    );
    combinedAnalysis = mergeParallelAnalysisResults(results);
  } else {
    if (files.length === 1) {
      combinedAnalysis = await analyze(structuresList[0], useCache);
    } else {
      combinedAnalysis = await analyzeMultiple(
        structuresList,
        files.map((f) => f.filename),
        useCache
      );
    }
  }

  let allExtractedData: Record<string, unknown> | Record<string, Record<string, unknown>> = {};

  for (let idx = 0; idx < files.length; idx++) {
    const file = files[idx];
    const structureMetadata = structuresList[idx];
    const fileBasename = file.filename;

    let matchesForFile = combinedAnalysis.matches;
    if (files.length > 1) {
      matchesForFile = combinedAnalysis.matches.filter(
        (m) => (m.extraction?.source_file ?? '') === fileBasename
      );
      const sheetNames = new Set(structureMetadata.sheets.map((s) => s.name));
      for (const m of combinedAnalysis.matches) {
        const ext = m.extraction ?? {};
        if (ext.source_file) continue;
        if (sheetNames.has(ext.sheet ?? '')) {
          ext.source_file = fileBasename;
          if (!matchesForFile.some((mf) => mf.variable === m.variable)) {
            matchesForFile.push(m);
          }
        }
      }
    }

    const analysisForFile: AnalysisResult = {
      ...combinedAnalysis,
      matches: matchesForFile,
    };

    const extracted = extract(
      [file],
      analysisForFile,
      structureMetadata
    );

    const isMulti = isMultiPeriod(extracted);
    if (isMulti) {
      const nested = allExtractedData as Record<string, Record<string, unknown>>;
      for (const [period, periodData] of Object.entries(extracted)) {
        if (!nested[period]) nested[period] = {};
        Object.assign(nested[period], periodData as Record<string, unknown>);
      }
      allExtractedData = nested;
    } else {
      allExtractedData = { ...(allExtractedData as Record<string, unknown>), ...(extracted as Record<string, unknown>) };
    }
  }

  const flatData = allExtractedData;

  const database = build(
    flatData,
    combinedAnalysis,
    structuresList[0] ?? {},
    files.map((f) => f.filename)
  );

  return new MappingResult(database as unknown as MappingResultData);
}

function isMultiPeriod(
  data: Record<string, unknown> | Record<string, Record<string, unknown>>
): boolean {
  if (!data || typeof data !== 'object') return false;
  return Object.values(data).every((v) => typeof v === 'object' && v !== null && !Array.isArray(v));
}

function mergeParallelAnalysisResults(results: AnalysisResult[]): AnalysisResult {
  if (results.length === 0) {
    return {
      document_type: 'Unknown',
      periods_detected: [],
      matches: [],
      unmapped_variables: [],
      low_confidence_mappings: [],
    };
  }
  if (results.length === 1) return results[0];

  const allMatches: AnalysisResult['matches'] = [];
  const allPeriods = new Set<string>();
  for (const r of results) {
    allMatches.push(...(r.matches ?? []));
    for (const p of r.periods_detected ?? []) allPeriods.add(p);
  }

  let docType = results[0].document_type ?? 'Combined';
  if (results.some((r) => r.document_type !== docType)) docType = 'Combined';

  return {
    document_type: docType,
    periods_detected: Array.from(allPeriods).sort(),
    matches: allMatches,
    unmapped_variables: [],
    low_confidence_mappings: [],
  };
}
