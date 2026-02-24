import { NextRequest, NextResponse } from 'next/server';
import type { QuantisMapResponse } from '@/types/quantis-api';
import { processFiles } from '@/lib/data-mapper/rule-based-mapper';

/**
 * POST /api/quantis/map → Extraction par règles (mapping des variables + KPIs)
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files').filter((f): f is File => f instanceof File);

    if (files.length === 0) {
      return NextResponse.json(
        { detail: 'Aucun fichier fourni' },
        { status: 400 }
      );
    }

    const allowedExtensions = ['.xlsx', '.xls', '.csv'];
    for (const file of files) {
      const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
      if (!allowedExtensions.includes(ext)) {
        return NextResponse.json(
          { detail: `Type non supporté: ${file.name}. Utilisez .xlsx, .xls ou .csv` },
          { status: 400 }
        );
      }
    }

    const fileInputs = await Promise.all(
      files.map(async (f) => ({
        filename: f.name,
        buffer: Buffer.from(await f.arrayBuffer()),
      }))
    );

    const result = processFiles(fileInputs);

    const kpis = result.getKpis();
    const metadata = result.getMetadata();
    const data = result.getData();
    const report = result.getReport();
    const summary = report.summary as { total_variables?: number; mapped?: number; unmapped?: number; low_confidence?: number; validation_errors?: number } | undefined;

    const includeData = request.nextUrl.searchParams.get('include_data') === 'true';
    const includeSummary = request.nextUrl.searchParams.get('include_summary') !== 'false';

    const response: QuantisMapResponse = {
      kpis: kpis as QuantisMapResponse['kpis'],
      metadata: {
        source_files: (metadata.source_files as string[]) ?? [],
        mapping_date: (metadata.mapping_date as string) ?? new Date().toISOString(),
        overall_confidence_score: (metadata.overall_confidence_score as number) ?? 0,
        document_type: (metadata.document_type as string) ?? 'Unknown',
        periods_detected: (metadata.periods_detected as string[]) ?? [],
      },
      ...(includeData ? { data: data as Record<string, unknown> } : {}),
      ...(includeSummary && summary
        ? {
            mapping_summary: {
              total_variables: summary.total_variables ?? 0,
              mapped: summary.mapped ?? 0,
              unmapped: summary.unmapped ?? 0,
              low_confidence: summary.low_confidence ?? 0,
              validation_errors: summary.validation_errors ?? 0,
            },
          }
        : {}),
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error('[Quantis API] Error:', err);
    const message = err instanceof Error ? err.message : 'Erreur serveur';
    return NextResponse.json(
      { detail: message },
      { status: 500 }
    );
  }
}
