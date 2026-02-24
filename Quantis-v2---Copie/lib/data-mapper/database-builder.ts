/**
 * Database builder - builds final JSON with metadata, data, mapping report.
 */

import { validateData, validationErrorsToDict, type ValidationError } from './validators';
import { getConfigLoader } from './config-loader';
import type { Match } from './structure-analyzer';

export interface MappingReport {
  mapped_variables: Array<{
    variable: string;
    source_location: Record<string, unknown>;
    confidence: number;
    status: string;
    source_label?: string;
    value?: unknown;
  }>;
  unmapped_variables: Array<{
    variable: string;
    reason: string;
    status: string;
    category?: string;
  }>;
  low_confidence_mappings: Array<{
    variable: string;
    confidence: number;
    status: string;
    reason: string;
  }>;
  validation_errors: Record<string, unknown>[];
  summary: {
    total_variables: number;
    mapped: number;
    unmapped: number;
    low_confidence: number;
    validation_errors: number;
  };
}

function isMultiPeriod(data: Record<string, unknown> | Record<string, Record<string, unknown>>): boolean {
  if (!data || typeof data !== 'object') return false;
  return Object.values(data).every((v) => typeof v === 'object' && v !== null && !Array.isArray(v));
}

export function build(
  extractedData: Record<string, unknown> | Record<string, Record<string, unknown>>,
  analysisResult: { matches: Match[]; document_type?: string; periods_detected?: string[] },
  structureMetadata: { file_info?: { filename?: string }; sheets?: unknown[] },
  sourceFiles: string[],
  refinedMatches?: Match[]
): {
  metadata: Record<string, unknown>;
  data: Record<string, unknown> | Record<string, Record<string, unknown>>;
  mapping_report: MappingReport;
} {
  const configLoader = getConfigLoader();
  configLoader.load();

  const multi = isMultiPeriod(extractedData);
  let validationErrors: ValidationError[];

  if (multi) {
    validationErrors = [];
    for (const periodData of Object.values(extractedData)) {
      if (periodData && typeof periodData === 'object') {
        validationErrors.push(...validateData(periodData as Record<string, unknown>, configLoader));
      }
    }
  } else {
    validationErrors = validateData(extractedData as Record<string, unknown>, configLoader);
  }

  const mappingReport = buildMappingReport(
    analysisResult,
    extractedData,
    validationErrors,
    refinedMatches,
    configLoader
  );

  const overallConfidence = calculateOverallConfidence(analysisResult, mappingReport);

  const metadata: Record<string, unknown> = {
    source_files: sourceFiles,
    mapping_date: new Date().toISOString(),
    mapping_version: '1.0',
    overall_confidence_score: overallConfidence,
    document_type: analysisResult.document_type ?? 'Unknown',
  };
  if (multi) {
    metadata.periods_detected = analysisResult.periods_detected ?? [];
  } else {
    metadata.period = analysisResult.periods_detected?.[0] ?? null;
  }

  return {
    metadata,
    data: extractedData,
    mapping_report: mappingReport,
  };
}

function buildMappingReport(
  analysisResult: { matches: Match[]; unmapped_variables?: { variable: string; reason?: string; category?: string }[]; low_confidence_mappings?: { variable: string; confidence?: number; reason?: string }[] },
  extractedData: Record<string, unknown> | Record<string, Record<string, unknown>>,
  validationErrors: ValidationError[],
  refinedMatches: Match[] | undefined,
  configLoader: ReturnType<typeof getConfigLoader>
): MappingReport {
  const matches = analysisResult.matches ?? [];
  const unmappedVars = analysisResult.unmapped_variables ?? [];
  const lowConf = analysisResult.low_confidence_mappings ?? [];

  const flatExtracted = isMultiPeriod(extractedData)
    ? (Object.values(extractedData)[0] as Record<string, unknown>) ?? {}
    : (extractedData as Record<string, unknown>);

  const mappedByVar: Record<string, { variable: string; source_location: Record<string, unknown>; confidence: number; status: string; source_label?: string; value?: unknown }> = {};
  for (const m of matches) {
    const variable = m.variable;
    if (!variable) continue;
    const value = flatExtracted[variable];
    const status = flatExtracted && variable in flatExtracted ? 'mapped' : 'mapped_no_value';
    const entry = {
      variable,
      source_location: m.extraction ?? {},
      confidence: m.confidence ?? 0,
      status,
      source_label: m.source_label ?? '',
      value,
    };
    if (!mappedByVar[variable] || (entry.confidence > (mappedByVar[variable]?.confidence ?? 0))) {
      mappedByVar[variable] = entry;
    }
  }

  const mappedVariables = Object.values(mappedByVar);

  if (refinedMatches) {
    for (const r of refinedMatches) {
      const existing = mappedVariables.find((m) => m.variable === r.variable);
      if (existing) {
        existing.confidence = r.confidence ?? existing.confidence;
        existing.source_location = r.extraction ?? existing.source_location;
        existing.status = 'refined';
      }
    }
  }

  const unmappedFromLlm = new Map(unmappedVars.map((u) => [u.variable, u]));
  const unmappedList = unmappedVars.map((u) => ({
    variable: u.variable,
    reason: u.reason ?? 'not_found_in_file',
    status: 'missing' as const,
    category: u.category ?? '',
  }));

  const mappedNames = new Set(mappedVariables.map((m) => m.variable));
  for (const varDef of configLoader.getAllVariables()) {
    const name = varDef.name;
    if (!name || mappedNames.has(name) || unmappedFromLlm.has(name)) continue;
    unmappedList.push({
      variable: name,
      reason: 'not_in_llm_response',
      status: 'missing',
      category: varDef.category ?? '',
    });
  }

  const lowConfList = lowConf.map((l) => ({
    variable: l.variable,
    confidence: l.confidence ?? 0,
    status: 'low_confidence' as const,
    reason: l.reason ?? 'Terminology differs from standard',
  }));

  const totalVars = configLoader.getAllVariables().length || 95;
  const summary = {
    total_variables: totalVars,
    mapped: mappedVariables.length,
    unmapped: unmappedList.length,
    low_confidence: lowConfList.length,
    validation_errors: validationErrors.length,
  };

  return {
    mapped_variables: mappedVariables,
    unmapped_variables: unmappedList,
    low_confidence_mappings: lowConfList,
    validation_errors: validationErrorsToDict(validationErrors),
    summary,
  };
}

function calculateOverallConfidence(
  analysisResult: { matches: Match[] },
  mappingReport: MappingReport
): number {
  const matches = analysisResult.matches ?? [];
  if (matches.length === 0) return 0;
  const confidences = matches.map((m) => m.confidence ?? 0);
  let avg = confidences.reduce((a, b) => a + b, 0) / confidences.length;
  const total = mappingReport.summary.total_variables;
  const mapped = mappingReport.summary.mapped;
  if (total > 0) {
    const coveragePenalty = 1.0 - (mapped / total) * 0.2;
    avg *= coveragePenalty;
  }
  return Math.round(avg * 100) / 100;
}
