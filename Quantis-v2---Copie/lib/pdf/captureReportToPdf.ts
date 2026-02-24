/**
 * Point d'entrée principal pour l'export PDF du rapport
 * Utilise la génération jsPDF (rapport structuré professionnel) quand les données sont disponibles,
 * adapté pour présentation bancaire et usage professionnel
 */

import { downloadReportPdf, downloadStrategicAnalysisPdf } from './generateReportPdf';
import type { AnalysisResponse } from '@/types/ui-schema';

export interface PdfExportTab {
  query: string;
  dynamicAnalysis?: AnalysisResponse | null;
  chartData?: {
    labels: string[];
    datasets: { label: string; data: number[] }[];
  };
}

/**
 * Télécharge le rapport en PDF au format professionnel
 * - Si analyse dynamique (API) : rapport complet structuré avec couverture, disclaimer, sections détaillées
 * - Sinon (StrategicAnalysis) : rapport avec synthèse, KPIs, projections et recommandations
 */
export async function captureReportToPdf(tab?: PdfExportTab | null): Promise<void> {
  if (!tab?.query) {
    console.error('[PDF] Données du rapport manquantes');
    return;
  }

  // Analyse dynamique avec structure complète (API)
  if (tab.dynamicAnalysis?.analysis) {
    downloadReportPdf(tab.dynamicAnalysis, tab.query);
    return;
  }

  // Fallback : StrategicAnalysis (query + chartData)
  downloadStrategicAnalysisPdf(tab.query, tab.chartData);
}
