/**
 * Structure analyzer - uses LLM to match file structure to variables.
 */

import { callLlm } from './llm-client';
import { getConfigLoader } from './config-loader';
import type { StructureMetadata, SheetInfo } from './sheet-extractor';
import type { VariableDef } from './config-loader';

const SYSTEM_MESSAGE = `You are a financial document expert specializing in French accounting standards (CERFA 2033).

Your task is to:
1. Analyze the structure of financial documents (Balance Sheets, Income Statements)
2. Match discovered data points to a standardized variable list
3. Provide extraction instructions for each match

You understand:
- French accounting terminology (Actif, Passif, Compte de Résultat)
- CERFA 2033 structure (simplified tax regime)
- Common variations in financial statement formats
- Multiple periods/years in columns

Provide accurate matches with confidence scores (0.0 to 1.0).
Flag matches with confidence < 0.7 as low-confidence.
Provide clear extraction instructions (cell coordinates, methods, transformations).`;

export interface Match {
  variable: string;
  confidence: number;
  extraction: {
    method: string;
    sheet: string;
    row: number;
    column: number | string;
    period?: string | null;
    transformation?: string | null;
    source_file?: string;
  };
  source_label?: string;
  reasoning?: string;
}

export interface AnalysisResult {
  document_type: string;
  periods_detected: string[];
  matches: Match[];
  unmapped_variables: { variable: string; reason: string; category?: string }[];
  low_confidence_mappings: { variable: string; confidence: number; reason: string }[];
}

function buildVariablesStr(variables: VariableDef[]): string {
  const byCat: Record<string, { name: string; description: string; synonyms: string[] }[]> = {};
  for (const v of variables) {
    const cat = v.category || 'unknown';
    if (!byCat[cat]) byCat[cat] = [];
    byCat[cat].push({
      name: v.name,
      description: v.description,
      synonyms: (v.synonyms ?? []).slice(0, 10),
    });
  }
  return JSON.stringify(byCat, null, 2);
}

export async function analyze(
  structureMetadata: StructureMetadata,
  useCache = true
): Promise<AnalysisResult> {
  const configLoader = getConfigLoader();
  configLoader.load();
  const variables = configLoader.getVariableListForLlm();
  const variablesStr = buildVariablesStr(variables);
  const structureStr = JSON.stringify(structureMetadata, null, 2);

  const prompt = `Analyze this financial file structure and match discovered data to our standardized variable list.

FILE STRUCTURE:
${structureStr}

STANDARDIZED VARIABLES (by category):
${variablesStr}

TASK:
1. Identify the document type (Balance Sheet, Income Statement, or Combined)
2. Detect multiple periods/years if present in columns (e.g., "Exercice N", "Exercice N-1", "2024", "2023")
3. Match each discovered data point to a standardized variable from the list
4. Provide extraction instructions for each match

EXTRACTION INSTRUCTIONS FORMAT:
For each match, provide:
- "method": "cell" | "sum" | "average" | "lookup"
- "sheet": sheet name
- "row": row index (0-based)
- "column": column index (0-based) or column name
- "period": period identifier if multiple periods detected (e.g., "2024", "2023")
- "transformation": null | "sum" | "average" (for method="sum" or "average")

CONFIDENCE SCORES:
- 0.9-1.0: Exact match (same terminology)
- 0.7-0.9: High confidence (clear semantic match)
- 0.5-0.7: Medium confidence (possible match, flag as low_confidence)
- < 0.5: Low confidence (uncertain, don't match)

OUTPUT FORMAT (JSON):
{
    "document_type": "Balance Sheet" | "Income Statement" | "Combined",
    "periods_detected": ["2024", "2023"] or [],
    "matches": [
        {
            "variable": "variable_name",
            "confidence": 0.95,
            "extraction": {
                "method": "cell",
                "sheet": "ACTIF",
                "row": 12,
                "column": 3,
                "period": "2024",
                "transformation": null
            },
            "source_label": "Disponibilités",
            "reasoning": "Exact match: 'Disponibilités' maps to cash/cash equivalents"
        }
    ],
    "unmapped_variables": [
        {
            "variable": "variable_name",
            "reason": "not_found_in_file",
            "category": "category_name"
        }
    ],
    "low_confidence_mappings": [
        {
            "variable": "variable_name",
            "confidence": 0.65,
            "reason": "Terminology differs from standard"
        }
    ]
}

Analyze the file and provide the JSON response.`;

  const response = (await callLlm(prompt, {
    systemMessage: SYSTEM_MESSAGE,
    temperature: 0.3,
    maxTokens: 0,
    responseFormat: { type: 'json_object' },
  })) as AnalysisResult | { content?: string; error?: string };

  if ('error' in response || 'content' in response) {
    return {
      document_type: 'Unknown',
      periods_detected: [],
      matches: [],
      unmapped_variables: [],
      low_confidence_mappings: [],
    };
  }

  return validateResult(response as AnalysisResult);
}

export async function analyzeMultiple(
  structuresList: StructureMetadata[],
  fileNames: string[],
  useCache = true
): Promise<AnalysisResult> {
  const configLoader = getConfigLoader();
  configLoader.load();
  const variables = configLoader.getVariableListForLlm();
  const variablesStr = buildVariablesStr(variables);

  const filesSection = structuresList
    .map((s, i) => `FILE: ${fileNames[i]}\nSTRUCTURE:\n${JSON.stringify(s, null, 2)}`)
    .join('\n\n---\n\n');

  const prompt = `You have MULTIPLE financial files below. Analyze ALL of them together and match discovered data to our standardized variable list.

IMPORTANT: For each match, you MUST set "source_file" in extraction to the exact filename (e.g. 2033_Bilan_Structure.xlsx) of the file that contains that cell.

${filesSection}

STANDARDIZED VARIABLES (by category):
${variablesStr}

TASK:
1. Identify document type(s) across files (Balance Sheet, Income Statement, or Combined)
2. Detect multiple periods/years if present
3. Match each discovered data point to a standardized variable
4. For each match, set extraction.source_file to the exact filename of the file containing that cell

EXTRACTION INSTRUCTIONS FORMAT:
For each match, provide:
- "method": "cell" | "sum" | "average" | "lookup"
- "sheet": sheet name
- "row": row index (0-based)
- "column": column index (0-based) or column name
- "period": period identifier if multiple periods (e.g., "2024", "2023")
- "transformation": null | "sum" | "average"
- "source_file": EXACT filename (e.g. 2033_Bilan_Structure.xlsx) - REQUIRED for multi-file

CONFIDENCE SCORES:
- 0.9-1.0: Exact match | 0.7-0.9: High | 0.5-0.7: Medium (low_confidence) | < 0.5: Don't match

OUTPUT FORMAT (JSON):
{
    "document_type": "Balance Sheet" | "Income Statement" | "Combined",
    "periods_detected": ["2024", "2023"] or [],
    "matches": [
        {
            "variable": "variable_name",
            "confidence": 0.95,
            "extraction": {
                "method": "cell",
                "sheet": "ACTIF",
                "row": 12,
                "column": 3,
                "period": null,
                "transformation": null,
                "source_file": "2033_Bilan_Structure.xlsx"
            },
            "source_label": "Disponibilités",
            "reasoning": "Exact match in file X"
        }
    ],
    "unmapped_variables": [{"variable": "...", "reason": "...", "category": "..."}],
    "low_confidence_mappings": [{"variable": "...", "confidence": 0.65, "reason": "..."}]
}

Analyze all files and provide the JSON response.`;

  const response = (await callLlm(prompt, {
    systemMessage: SYSTEM_MESSAGE,
    temperature: 0.3,
    maxTokens: 0,
    responseFormat: { type: 'json_object' },
  })) as AnalysisResult | { content?: string; error?: string };

  if ('error' in response || 'content' in response) {
    return {
      document_type: 'Unknown',
      periods_detected: [],
      matches: [],
      unmapped_variables: [],
      low_confidence_mappings: [],
    };
  }

  const result = validateResult(response as AnalysisResult, true);
  const fileNamesList = fileNames;
  for (const m of result.matches) {
    if (!m.extraction.source_file && fileNamesList.length > 0) {
      m.extraction.source_file = fileNamesList[0];
    }
  }
  return result;
}

export async function analyzeSheet(
  structureOneSheet: { file_info: StructureMetadata['file_info']; sheets: SheetInfo[] },
  fileBasename: string,
  sheetName: string,
  useCache = true
): Promise<AnalysisResult> {
  const configLoader = getConfigLoader();
  configLoader.load();
  const variables = configLoader.getVariableListForLlm();
  const variablesStr = buildVariablesStr(variables);
  const structureStr = JSON.stringify(structureOneSheet, null, 2);

  const prompt = `Analyze this SINGLE SHEET from a financial file and match discovered data to our standardized variable list.

FILE: ${fileBasename}
SHEET NAME: ${sheetName}

This is one sheet (onglet) only. Match only data points that appear in this sheet.

SHEET STRUCTURE:
${structureStr}

STANDARDIZED VARIABLES (by category):
${variablesStr}

TASK:
1. Identify the document type for this sheet (Balance Sheet, Income Statement, or Combined)
2. Detect multiple periods/years if present in columns (e.g. "2024", "2023")
3. Match each discovered data point in THIS SHEET to a standardized variable
4. For extraction, use sheet name exactly: "${sheetName}"

EXTRACTION INSTRUCTIONS FORMAT:
- "method": "cell" | "sum" | "average" | "lookup"
- "sheet": "${sheetName}" (this sheet only)
- "row": row index (0-based)
- "column": column index (0-based) or column name
- "period": period identifier if multiple periods (e.g. "2024", "2023")
- "transformation": null | "sum" | "average"

CONFIDENCE: 0.9-1.0 exact, 0.7-0.9 high, 0.5-0.7 low_confidence, < 0.5 don't match.

OUTPUT FORMAT (JSON):
{
    "document_type": "Balance Sheet" | "Income Statement" | "Combined",
    "periods_detected": ["2024", "2023"] or [],
    "matches": [
        { "variable": "...", "confidence": 0.95, "extraction": { "method": "cell", "sheet": "${sheetName}", "row": 0, "column": 0, "period": "2024", "transformation": null }, "source_label": "...", "reasoning": "..." }
    ],
    "unmapped_variables": [{"variable": "...", "reason": "...", "category": "..."}],
    "low_confidence_mappings": [{"variable": "...", "confidence": 0.65, "reason": "..."}]
}

Analyze this sheet and provide the JSON response.`;

  const response = (await callLlm(prompt, {
    systemMessage: SYSTEM_MESSAGE,
    temperature: 0.3,
    maxTokens: 0,
    responseFormat: { type: 'json_object' },
  })) as AnalysisResult | { content?: string; error?: string };

  if ('error' in response || 'content' in response) {
    return {
      document_type: 'Unknown',
      periods_detected: [],
      matches: [],
      unmapped_variables: [],
      low_confidence_mappings: [],
    };
  }

  const result = validateResult(response as AnalysisResult, true);
  for (const m of result.matches) {
    m.extraction.sheet = sheetName;
    m.extraction.source_file = fileBasename;
  }
  return result;
}

function validateResult(result: AnalysisResult, multiFile = false): AnalysisResult {
  const normalized: AnalysisResult = {
    document_type: result.document_type ?? 'Unknown',
    periods_detected: result.periods_detected ?? [],
    matches: [],
    unmapped_variables: result.unmapped_variables ?? [],
    low_confidence_mappings: result.low_confidence_mappings ?? [],
  };

  for (const m of result.matches ?? []) {
    if (!m || typeof m !== 'object') continue;
    const ext = m.extraction ?? {};
    const validated: Match = {
      variable: m.variable ?? '',
      confidence: typeof m.confidence === 'number' ? m.confidence : 0,
      extraction: {
        method: ext.method ?? 'cell',
        sheet: ext.sheet ?? '',
        row: typeof ext.row === 'number' ? ext.row : 0,
        column: ext.column ?? 0,
        period: ext.period ?? null,
        transformation: ext.transformation ?? null,
        ...(multiFile ? { source_file: ext.source_file ?? '' } : {}),
      },
      source_label: m.source_label ?? '',
      reasoning: m.reasoning ?? '',
    };
    if (validated.confidence < 0.7) {
      const exists = normalized.low_confidence_mappings.some((l) => l.variable === validated.variable);
      if (!exists) {
        normalized.low_confidence_mappings.push({
          variable: validated.variable,
          confidence: validated.confidence,
          reason: validated.reasoning ?? 'Low confidence match',
        });
      }
    }
    normalized.matches.push(validated);
  }

  return normalized;
}
