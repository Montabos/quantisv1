/**
 * Génère un rapport PDF professionnel et détaillé à partir d'une analyse Quantis
 * Format adapté pour présentation bancaire et usage professionnel
 */

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AnalysisResponse, PageConfig, AnalysisData } from '@/types/ui-schema';

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 20;
const GOLD = [212, 175, 55] as [number, number, number];
const DARK = [26, 26, 26] as [number, number, number];
const GRAY = [107, 114, 128] as [number, number, number];
const LIGHT_GRAY = [150, 150, 150] as [number, number, number];

type ChartDatasetLite = { label: string; data: number[] };
type ChartLite = { title?: string; labels: string[]; datasets: ChartDatasetLite[] };
type KpiLite = { label: string; value: string; subtitle?: string };

function walkComponents(components: any[] = [], visitor: (c: any) => void): void {
  components.forEach((c) => {
    visitor(c);
    if (Array.isArray(c?.children)) {
      walkComponents(c.children, visitor);
    } else if (c?.children && typeof c.children === 'object' && 'type' in c.children) {
      walkComponents([c.children], visitor);
    }
  });
}

function extractKpisFromLayout(pageConfig?: PageConfig): KpiLite[] {
  if (!pageConfig?.layout) return [];
  const kpis: KpiLite[] = [];
  walkComponents(pageConfig.layout as any[], (c) => {
    if (c?.type === 'KPIGrid' && Array.isArray(c?.props?.kpis)) {
      c.props.kpis.forEach((k: any) => {
        if (k?.label && k?.value !== undefined) {
          kpis.push({
            label: String(k.label),
            value: String(k.value),
            subtitle: k.subtitle ? String(k.subtitle) : undefined,
          });
        }
      });
    }
  });
  return kpis;
}

function extractChartsFromLayout(pageConfig?: PageConfig): ChartLite[] {
  if (!pageConfig?.layout) return [];
  const charts: ChartLite[] = [];
  walkComponents(pageConfig.layout as any[], (c) => {
    if ((c?.type === 'LineChart' || c?.type === 'MultiScenarioChart') && c?.props?.chartData) {
      const cd = c.props.chartData;
      if (Array.isArray(cd?.labels) && Array.isArray(cd?.datasets)) {
        charts.push({
          title: c?.props?.title || cd?.title,
          labels: cd.labels,
          datasets: cd.datasets.map((d: any) => ({
            label: String(d?.label ?? 'Series'),
            data: Array.isArray(d?.data) ? d.data.map((v: any) => Number(v) || 0) : [],
          })),
        });
      }
    }
  });
  return charts;
}

function drawLineChart(
  doc: jsPDF,
  chart: ChartLite,
  x: number,
  y: number,
  width: number,
  height: number
): number {
  const chartWidth = width - 22; // leave space for Y-axis labels
  const chartX = x + 22;
  const chartHeight = height - 12; // leave space for X-axis labels

  const allValues = chart.datasets.flatMap((d) => d.data);
  const max = Math.max(...allValues, 1);
  const min = Math.min(...allValues, 0);
  const range = max - min || 1;

  // Y-axis labels (5 ticks)
  doc.setFontSize(7);
  doc.setTextColor(...GRAY);
  for (let i = 0; i <= 5; i++) {
    const val = min + (range * (5 - i)) / 5;
    const displayVal = val >= 1000 ? `${(val / 1000).toFixed(0)}k€` : val.toFixed(0);
    doc.text(displayVal, x + 2, y + (chartHeight * i) / 5 + 2);
  }

  doc.setDrawColor(230, 230, 230);
  doc.setLineWidth(0.2);
  doc.rect(chartX, y, chartWidth, chartHeight);

  // horizontal grid lines
  for (let i = 1; i < 5; i++) {
    const gy = y + (chartHeight * i) / 5;
    doc.line(chartX, gy, chartX + chartWidth, gy);
  }

  const palette: Array<[number, number, number]> = [
    [26, 26, 26],
    [107, 114, 128],
    [16, 185, 129],
    [239, 68, 68],
  ];

  chart.datasets.forEach((dataset, idx) => {
    const color = palette[idx % palette.length];
    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(idx === 0 ? 0.8 : 0.6);
    for (let i = 1; i < dataset.data.length; i++) {
      const x1 = chartX + ((i - 1) / Math.max(dataset.data.length - 1, 1)) * chartWidth;
      const x2 = chartX + (i / Math.max(dataset.data.length - 1, 1)) * chartWidth;
      const y1 = y + chartHeight - ((dataset.data[i - 1] - min) / range) * chartHeight;
      const y2 = y + chartHeight - ((dataset.data[i] - min) / range) * chartHeight;
      doc.line(x1, y1, x2, y2);
    }
  });

  // X-axis labels (show first, middle, last)
  const labels = chart.labels || [];
  if (labels.length >= 3) {
    doc.setFontSize(7);
    doc.setTextColor(...GRAY);
    doc.text(labels[0], chartX, y + chartHeight + 5);
    doc.text(labels[Math.floor(labels.length / 2)] ?? '', chartX + chartWidth / 2 - 4, y + chartHeight + 5, { align: 'center' });
    doc.text(labels[labels.length - 1], chartX + chartWidth - 8, y + chartHeight + 5, { align: 'right' });
  }

  // legend - below chart
  let ly = y + chartHeight + 12;
  const legendWidth = chartWidth / Math.min(chart.datasets.length, 4);
  chart.datasets.slice(0, 4).forEach((d, idx) => {
    const lx = chartX + idx * legendWidth;
    const color = palette[idx % palette.length];
    doc.setFillColor(color[0], color[1], color[2]);
    doc.rect(lx, ly - 2, 4, 4, 'F');
    doc.setFontSize(8);
    doc.setTextColor(...DARK);
    doc.text(d.label.slice(0, 22), lx + 6, ly + 1);
  });
  return ly + 10;
}

/** Add professional cover page */
function addCoverPage(doc: jsPDF, title: string, subtitle?: string, keyFigures?: { label: string; value: string }[]): void {
  // Dark gradient-style background
  doc.setFillColor(20, 20, 24);
  doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, 'F');

  // Top accent bar (gold)
  doc.setFillColor(...GOLD);
  doc.rect(0, 0, PAGE_WIDTH, 4, 'F');

  // CONFIDENTIAL badge - refined
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.4);
  doc.setFillColor(0, 0, 0);
  doc.roundedRect(PAGE_WIDTH / 2 - 38, 42, 76, 14, 1.5, 1.5, 'FD');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...GOLD);
  doc.text('CONFIDENTIAL', PAGE_WIDTH / 2, 52, { align: 'center' });

  // Quantis wordmark
  doc.setFontSize(32);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('Quantis', PAGE_WIDTH / 2, 95, { align: 'center' });

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(180, 180, 185);
  doc.text('Strategic Financial Analysis', PAGE_WIDTH / 2, 106, { align: 'center' });

  // Decorative gold line
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.8);
  doc.line(PAGE_WIDTH / 2 - 50, 118, PAGE_WIDTH / 2 + 50, 118);

  // Main analysis title
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(title, PAGE_WIDTH - 50);
  let ty = 142;
  titleLines.forEach((line: string) => {
    doc.text(line, PAGE_WIDTH / 2, ty, { align: 'center' });
    ty += 7;
  });

  if (subtitle) {
    ty += 6;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(170, 170, 175);
    const subLines = doc.splitTextToSize(subtitle, PAGE_WIDTH - 50);
    subLines.forEach((line: string) => {
      doc.text(line, PAGE_WIDTH / 2, ty, { align: 'center' });
      ty += 6;
    });
  }

  // Key figures (if provided) - only if enough space above footer
  if (keyFigures && keyFigures.length > 0 && ty < 200) {
    const boxY = ty + 18;
    const boxH = 32;
    doc.setDrawColor(50, 50, 55);
    doc.setLineWidth(0.3);
    doc.setFillColor(15, 15, 18);
    doc.roundedRect(MARGIN, boxY, PAGE_WIDTH - 2 * MARGIN, boxH, 2, 2, 'FD');
    const cols = Math.min(keyFigures.length, 4);
    const cellW = (PAGE_WIDTH - 2 * MARGIN) / cols;
    keyFigures.slice(0, 4).forEach((kf, i) => {
      const cx = MARGIN + cellW * i + cellW / 2;
      const cy = boxY + boxH / 2;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...GOLD);
      doc.text(kf.value, cx, cy - 3, { align: 'center' });
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(160, 160, 165);
      doc.text(kf.label, cx, cy + 5, { align: 'center' });
    });
  }

  // Footer block
  const footerY = PAGE_HEIGHT - 55;
  doc.setDrawColor(60, 60, 65);
  doc.setLineWidth(0.2);
  doc.line(MARGIN, footerY - 5, PAGE_WIDTH - MARGIN, footerY - 5);

  doc.setFontSize(10);
  doc.setTextColor(140, 140, 145);
  const dateStr = new Date().toLocaleDateString('en-US', {
    day: 'numeric', month: 'long', year: 'numeric'
  });
  doc.text(`Generated on ${dateStr}`, PAGE_WIDTH / 2, footerY + 3, { align: 'center' });

  doc.setFontSize(8);
  doc.setTextColor(110, 110, 115);
  doc.text('Prepared for professional use · Lender presentation and decision support', PAGE_WIDTH / 2, footerY + 10, { align: 'center' });
}

/** Add disclaimer page */
function addDisclaimerPage(doc: jsPDF): void {
  doc.addPage();
  doc.setFillColor(250, 250, 250);
  doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, 'F');

  let y = 30;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...DARK);
  doc.text('Important Notice', MARGIN, y);
  y += 8;

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.5);
  doc.line(MARGIN, y, MARGIN + 40, y);
  y += 15;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...GRAY);
  const disclaimerTexts = [
    'This strategic report is provided for informational purposes only and does not constitute investment, legal, or tax advice. Figures and projections are based on the data and assumptions available at the time of analysis.',
    'Financial estimates, indicators, and scenarios have limited predictive value. Actual outcomes may differ materially due to external factors (market, regulation, macro context) and internal factors (execution, initial assumptions).',
    'This document is intended to support strategic decision-making and facilitate discussions with financial partners. It does not replace a full advisory review by qualified professionals.',
    'Confidential document — strictly for the intended recipient.'
  ];

  disclaimerTexts.forEach((text) => {
    const lines = doc.splitTextToSize(text, PAGE_WIDTH - 2 * MARGIN);
    lines.forEach((line: string) => {
      doc.text(line, MARGIN, y);
      y += 5;
    });
    y += 6;
  });
}

/** Add headers/footers on all content pages */
function addHeadersFooters(doc: jsPDF, startPage: number): void {
  const totalPages = doc.getNumberOfPages();
  for (let i = startPage; i <= totalPages; i++) {
    doc.setPage(i);
    const pageHeight = doc.internal.pageSize.getHeight();

    // Header
    doc.setFontSize(8);
    doc.setTextColor(...LIGHT_GRAY);
    doc.text('Quantis · Strategic Analysis Report', MARGIN, 12);
    doc.text(`Page ${i - startPage + 1} / ${totalPages - startPage + 1}`, PAGE_WIDTH - MARGIN, 12, { align: 'right' });

    // Divider
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, 16, PAGE_WIDTH - MARGIN, 16);

    // Footer
    doc.setFontSize(7);
    doc.setTextColor(...LIGHT_GRAY);
    doc.text('Confidential document — do not circulate without authorization', PAGE_WIDTH / 2, pageHeight - 8, { align: 'center' });
  }
}

export function generateReportPdf(response: AnalysisResponse, query?: string): jsPDF {
  const doc = new jsPDF({ format: 'a4', unit: 'mm' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = MARGIN;
  let y = 35; // Après l'en-tête

  const pageConfig: PageConfig | undefined = response.analysis;
  if (!pageConfig) {
    addCoverPage(doc, query || 'Analysis Report', 'No analysis available');
    return doc;
  }

  const data: AnalysisData = pageConfig.data || {};
  const title = pageConfig.pageTitle || query || 'Quantis Analysis Report';
  const layoutKpis = extractKpisFromLayout(pageConfig);
  const layoutCharts = extractChartsFromLayout(pageConfig);

  // Key figures for cover (first 4 KPIs)
  const keyFigures = layoutKpis.slice(0, 4).map((k) => ({ label: k.label, value: k.value }));

  // Page de couverture
  addCoverPage(doc, title, 'Detailed analysis for strategic decision-making', keyFigures);

  // Disclaimer page
  addDisclaimerPage(doc);

  // Start content on a new page (disclaimer is on page 2, content from page 3)
  doc.addPage();
  y = 35;

  const addPageIfNeeded = (requiredSpace: number) => {
    if (y + requiredSpace > 270) {
      doc.addPage();
      y = 35;
    }
  };

  const sectionTitle = (text: string, num?: number) => {
    addPageIfNeeded(28);
    y += 10;
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK);
    doc.text(text, margin, y);
    y += 2;
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.line(margin, y, margin + 35, y);
    y += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
  };

  const lineHeight = 7; // ensures no overlap (jsPDF default ~4mm/line for font 10)
  const paragraphGap = 10;

  const bodyText = (text: string, options?: { indent?: boolean }) => {
    addPageIfNeeded(18);
    doc.setFontSize(10);
    doc.setTextColor(55, 65, 81);
    const lines = doc.splitTextToSize(text, pageWidth - 2 * margin - (options?.indent ? 12 : 0));
    doc.text(lines, margin + (options?.indent ? 12 : 0), y);
    y += lines.length * lineHeight + paragraphGap;
  };

  // --- 1. Executive summary ---
  sectionTitle('1. Executive Decision Summary');
  const summaryText = data.summaryText;
  const detailedAnalysisText = data.detailedAnalysisText;
  if (summaryText) {
    const cleanSummary = summaryText.replace(/\*\*/g, '');
    bodyText(cleanSummary);
    y += 6; // extra space before next paragraph
  }
  if (detailedAnalysisText) {
    const cleanDetailed = detailedAnalysisText.replace(/\*\*/g, '');
    bodyText(cleanDetailed);
  }
  if (!summaryText && !detailedAnalysisText) {
    bodyText('This report provides a structured analysis of your strategic question. The metrics below are derived from your assumptions and available financial context.');
  }

  // Métadonnées si disponibles
  const meta = pageConfig.metadata;
  if (meta) {
    doc.setFontSize(9);
    doc.setTextColor(...GRAY);
    const dateStr = meta.generatedAt ? new Date(meta.generatedAt).toLocaleDateString('en-US', {
      day: 'numeric', month: 'long', year: 'numeric'
    }) : new Date().toLocaleDateString('en-US');
    doc.text(`Analysis date: ${dateStr} · Confidence level: ${meta.confidence || 'N/A'}%`, margin, y);
    y += 12;
  }

  // --- 2. KPI dashboard ---
  const kpis = layoutKpis;
  if (kpis.length > 0) {
    sectionTitle('2. KPI Dashboard');
    bodyText('The following KPIs summarize expected financial impact and are the core decision indicators for management and lenders.', { indent: true });

    addPageIfNeeded(25 + kpis.length * 16);
    const tableData = kpis.map((v) => [
      v.label || '',
      v.value || '',
      v.subtitle || ''
    ]);
    autoTable(doc, {
      startY: y,
      head: [['KPI', 'Value', 'Context']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: DARK, textColor: 255 },
      margin: { left: margin, right: margin },
      styles: { fontSize: 10 },
      columnStyles: { 0: { cellWidth: 60 }, 1: { cellWidth: 40 }, 2: { cellWidth: 'auto' } }
    });
    y = (doc as any).lastAutoTable.finalY + 14;
  }

  // --- 3. Considerations ---
  const considerations = data.considerations;
  if (considerations && considerations.length > 0) {
    sectionTitle('3. Key Considerations');
    bodyText('Before final validation, the following elements deserve specific attention as they can materially impact outcomes.', { indent: true });

    considerations.forEach((item, i) => {
      addPageIfNeeded(28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...DARK);
      doc.text(`${i + 1}. ${item.title}`, margin + 5, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...GRAY);
      const descLines = doc.splitTextToSize(item.description, pageWidth - 2 * margin - 18);
      doc.text(descLines, margin + 5, y);
      y += descLines.length * 5 + 8;
    });
    y += 4;
  }

  // --- 4. Charts and projections ---
  const charts = layoutCharts;
  if (charts.length > 0) {
    for (const chart of charts) {
      sectionTitle(`4. ${chart.title || 'Financial Projection'}`);
      bodyText('Visual projection and underlying data table for scenario review and decision support.', { indent: true });

      addPageIfNeeded(100);
      y = drawLineChart(doc, chart, margin, y, pageWidth - 2 * margin, 62);
      y += 4;

      const headerRow = ['Period', ...chart.datasets.map(d => d.label)];
      const bodyRows = chart.labels.map((label, i) => [
        label,
        ...chart.datasets.map(d => {
          const val = d.data[i];
          return val !== undefined && val !== null ? (typeof val === 'number' ? val.toLocaleString('en-US') : String(val)) : '-';
        })
      ]);
      addPageIfNeeded(35 + bodyRows.length * 7);
      autoTable(doc, {
        startY: y,
        head: [headerRow],
        body: bodyRows,
        theme: 'striped',
        headStyles: { fillColor: DARK, textColor: 255 },
        margin: { left: margin, right: margin },
        styles: { fontSize: 9 }
      });
      y = (doc as any).lastAutoTable.finalY + 14;
    }
  }

  // --- 5. Business context: strengths and weaknesses ---
  const sw = data.strengthsWeaknesses;
  if (sw && (sw.strengths?.length || sw.weaknesses?.length)) {
    sectionTitle('5. Business Context');
    bodyText('Your current situation includes strengths and watch-outs that affect execution feasibility and financing discussions.', { indent: true });

    addPageIfNeeded(45);
    const swData = [
      ['Strengths', sw.strengths?.join(' ; ') || '-'],
      ['Watch-outs', sw.weaknesses?.join(' ; ') || '-']
    ];
    autoTable(doc, {
      startY: y,
      head: [['Aspect', 'Details']],
      body: swData,
      theme: 'striped',
      headStyles: { fillColor: DARK, textColor: 255 },
      margin: { left: margin, right: margin },
      styles: { fontSize: 9, cellPadding: 5 }
    });
    y = (doc as any).lastAutoTable.finalY + 14;
  }

  // --- 6. Scenarios ---
  const scenariosRaw = data.scenarios;
  const scenariosList = scenariosRaw
    ? Array.isArray(scenariosRaw)
      ? scenariosRaw
      : (typeof scenariosRaw === 'object' && scenariosRaw !== null
          ? (Object.values(scenariosRaw) as { title: string; description: string }[][]).flat()
          : [])
    : [];
  if (scenariosList.length > 0) {
    sectionTitle('6. Scenario Analysis');
    bodyText('Possible future paths and their implications to support robust decision-making.', { indent: true });

    scenariosList.forEach((s: { title: string; description: string }) => {
      addPageIfNeeded(22);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...DARK);
      doc.text(s.title, margin + 5, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...GRAY);
      const lines = doc.splitTextToSize(s.description, pageWidth - 2 * margin - 18);
      doc.text(lines, margin + 5, y);
      y += lines.length * 5 + 10;
    });
    y += 4;
  }

  // --- 7. Recommended actions ---
  const actions = data.actions;
  if (actions && actions.length > 0) {
    sectionTitle('7. Recommended Action Plan');
    bodyText('Priority actions to secure execution and maximize expected impact.', { indent: true });

    addPageIfNeeded(18 + actions.length * 20);
    const actionRows = actions.map((a: { priority: string; action: string; impact: string }) => [
      a.priority,
      a.action,
      a.impact
    ]);
    autoTable(doc, {
      startY: y,
      head: [['Priority', 'Action', 'Expected Impact']],
      body: actionRows,
      theme: 'striped',
      headStyles: { fillColor: DARK, textColor: 255 },
      margin: { left: margin, right: margin },
      styles: { fontSize: 9 },
      columnStyles: { 0: { cellWidth: 35 }, 1: { cellWidth: 'auto' }, 2: { cellWidth: 45 } }
    });
    y = (doc as any).lastAutoTable.finalY + 14;
  }

  // --- 8. Alternatives ---
  const alternatives = data.alternatives;
  if (alternatives && alternatives.length > 0) {
    sectionTitle('8. Strategic Alternatives');
    bodyText('Alternative options to consider if risk profile or constraints require adjustment.', { indent: true });

    alternatives.forEach((alt: { title: string; description: string; treasuryImpact: string }) => {
      addPageIfNeeded(28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...DARK);
      doc.text(alt.title, margin + 5, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...GRAY);
      const descLines = doc.splitTextToSize(alt.description, pageWidth - 2 * margin - 18);
      doc.text(descLines, margin + 5, y);
      y += descLines.length * 5 + 3;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(`Cash impact: ${alt.treasuryImpact}`, margin + 5, y);
      y += 12;
    });
  }

  // --- 9. Risk factors ---
  const riskFactors = data.riskFactors;
  if (riskFactors && riskFactors.length > 0) {
    sectionTitle('9. Risk Factors');
    bodyText('Factors that may affect the success of the proposed optimisation or the reliability of projections.', { indent: true });

    riskFactors.forEach((r: { title: string; description: string }) => {
      addPageIfNeeded(28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...DARK);
      doc.text(r.title, margin + 5, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...GRAY);
      const lines = doc.splitTextToSize(r.description, pageWidth - 2 * margin - 18);
      doc.text(lines, margin + 5, y);
      y += lines.length * 5 + 10;
    });
    y += 4;
  }

  // --- 10. Implementation roadmap ---
  const actionPlan = data.actionPlan;
  if (actionPlan && actionPlan.length > 0) {
    sectionTitle('10. Implementation Roadmap');
    bodyText('Phased action plan to achieve the optimisation targets within a realistic timeframe.', { indent: true });

    actionPlan.forEach((p: { title: string; description: string }) => {
      addPageIfNeeded(28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...DARK);
      doc.text(p.title, margin + 5, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...GRAY);
      const lines = doc.splitTextToSize(p.description, pageWidth - 2 * margin - 18);
      doc.text(lines, margin + 5, y);
      y += lines.length * 5 + 10;
    });
  }

  // En-têtes et pieds de page (à partir de la page 3, après couverture et disclaimer)
  addHeadersFooters(doc, 3);

  return doc;
}

export function downloadReportPdf(response: AnalysisResponse, query?: string, filename?: string): void {
  const doc = generateReportPdf(response, query);
  const name = filename || `Quantis-Rapport-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(name);
}

/** Génère un PDF professionnel à partir d'un onglet StrategicAnalysis (fallback sans layout API) */
export function generateStrategicAnalysisPdf(
  query: string,
  chartData?: { labels: string[]; datasets: { label: string; data: number[] }[] }
): jsPDF {
  const doc = new jsPDF({ format: 'a4', unit: 'mm' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = MARGIN;
  let y = 35;

  const isInvestment = /invest|equipment|équipement|80k|80 k/i.test(query);
  const amountMatch = query.match(/(\d+)\s*k?\s*€/i) || query.match(/€\s*(\d+)\s*k?/i);
  const amount = amountMatch ? `${amountMatch[1]}k€` : (isInvestment ? '80k€' : '60k€');

  // Page de couverture
  addCoverPage(doc, query, 'Detailed analysis for strategic decision-making');

  // Disclaimer page
  addDisclaimerPage(doc);
  y = 35;

  const addPageIfNeeded = (requiredSpace: number) => {
    if (y + requiredSpace > 270) {
      doc.addPage();
      y = 35;
    }
  };

  const sectionTitle = (text: string) => {
    addPageIfNeeded(28);
    y += 10;
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK);
    doc.text(text, margin, y);
    y += 2;
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.line(margin, y, margin + 35, y);
    y += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
  };

  const bodyText = (text: string) => {
    addPageIfNeeded(18);
    doc.setFontSize(10);
    doc.setTextColor(55, 65, 81);
    const lines = doc.splitTextToSize(text, pageWidth - 2 * margin);
    doc.text(lines, margin, y);
    y += lines.length * 5.5 + 5;
  };

  // 1. Summary
  sectionTitle('1. Decision Summary');
  const intro = isInvestment
    ? `This report analyzes your ${amount} investment project in production equipment. The data below helps assess cash impact and investment feasibility.`
    : `This report analyzes your hiring project (sales director, annual gross salary around ${amount}). The data below helps assess cash impact and execution feasibility.`;
  bodyText(intro);

  doc.setFontSize(9);
  doc.setTextColor(...GRAY);
  doc.text(`Generated on ${new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}`, margin, y);
  y += 14;

  // 2. KPIs
  sectionTitle('2. KPI Dashboard');
  bodyText('The following KPIs summarize expected financial impact and are core metrics for stakeholder communication.');

  const kpiData = isInvestment
    ? [['Montant investissement', amount, 'Paiement unique'], ['Trésorerie restante', '65k€', 'Après investissement'], ['Délai de récupération', '18 mois', 'ROI estimé']]
    : [['Coût total chargé', '60k€', 'Sur 12 mois'], ['Impact trésorerie', '-12k€', 'Réduction moyenne'], ['Point mort', '+4%', 'Revenus additionnels requis']];

  addPageIfNeeded(25 + kpiData.length * 16);
  autoTable(doc, {
    startY: y,
    head: [['KPI', 'Value', 'Context']],
    body: kpiData,
    theme: 'striped',
    headStyles: { fillColor: DARK, textColor: 255 },
    margin: { left: margin, right: margin },
    styles: { fontSize: 10 }
  });
  y = (doc as any).lastAutoTable.finalY + 14;

  // 3. Key considerations
  sectionTitle('3. Key Considerations');
  const considerations = isInvestment
    ? [
        'Votre buffer de trésorerie : actuellement à 145k€, cet investissement réduirait vos réserves à 65k€. Cela laisse un buffer d\'environ 2,2 mois d\'exploitation.',
        'Besoins en fonds de roulement : une capacité de production accrue peut nécessiter un BFR supplémentaire pour les matières premières et stocks.',
        'Alternatives de financement : envisagez le crédit-bail ou le financement fournisseur pour préserver la trésorerie.'
      ]
    : [
        'Marge de sécurité trésorerie : actuellement à 45k€, elle pourrait descendre sous 15k€ en mars, exposant à un risque de découvert en cas de retard de paiement clients.',
        'Période de montée en puissance : un directeur commercial met généralement 3 à 6 mois avant de générer des résultats mesurables. Pendant cette période, c\'est un coût pur.',
        'Capacité de négociation : pouvez-vous négocier les délais de paiement avec vos fournisseurs pour compenser l\'impact trésorerie ?'
      ];

  considerations.forEach((text, i) => {
    addPageIfNeeded(25);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...DARK);
    doc.text(`${i + 1}.`, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...GRAY);
    const lines = doc.splitTextToSize(text, pageWidth - 2 * margin - 12);
    doc.text(lines, margin + 8, y);
    y += lines.length * 5 + 8;
  });
  y += 4;

  // 4. Projections
  if (chartData?.labels?.length && chartData?.datasets?.length) {
    sectionTitle('4. Financial Projections');
    bodyText('Projection data for the analysis period, used to visualize expected evolution and decision risks.');

    const headerRow = ['Period', ...chartData.datasets.map(d => d.label)];
    const bodyRows = chartData.labels.map((label, i) => [
      label,
      ...chartData.datasets.map(d => {
        const val = d.data[i];
        return val !== undefined && val !== null ? (typeof val === 'number' ? val.toLocaleString('en-US') : String(val)) : '-';
      })
    ]);
    addPageIfNeeded(35 + bodyRows.length * 7);
    autoTable(doc, {
      startY: y,
      head: [headerRow],
      body: bodyRows,
      theme: 'striped',
      headStyles: { fillColor: DARK, textColor: 255 },
      margin: { left: margin, right: margin },
      styles: { fontSize: 9 }
    });
    y = (doc as any).lastAutoTable.finalY + 14;
  }

  // 5. Recommended actions
  sectionTitle('5. Recommended Actions');
  const actions = isInvestment
    ? [['Critical', 'Recover idle cash (36k€) before investing', 'Increases post-investment buffer to ~101k€'], ['Important', 'Negotiate financing or lease', 'Preserves liquidity and spreads cost'], ['Recommended', 'Negotiate supplier payment terms', 'Releases additional working capital']]
    : [['Critical', 'Negotiate supplier terms (+5 days)', 'Releases ~8k€ cash'], ['Important', 'Postpone hiring to February 1st', 'Saves ~7k€ in January'], ['Recommended', 'Set up weekly cash monitoring', 'Improves visibility']];

  addPageIfNeeded(18 + actions.length * 20);
  autoTable(doc, {
    startY: y,
    head: [['Priority', 'Action', 'Expected impact']],
    body: actions,
    theme: 'striped',
    headStyles: { fillColor: DARK, textColor: 255 },
    margin: { left: margin, right: margin },
    styles: { fontSize: 9 }
  });
  y = (doc as any).lastAutoTable.finalY + 14;

  // 6. Alternatives
  sectionTitle('6. Strategic Alternatives');
  bodyText('If this decision appears too risky, consider the alternatives below.');

  const alts = isInvestment
    ? [['Equipment leasing', 'Lease equipment over 36 months to preserve cash.', '-2.5k€/month'], ['Phased investment', 'Invest 40k€ now and 40k€ after 6 months if KPIs are met.', '-40k€ then -40k€']]
    : [['Part-time hiring', 'Hire part-time to test demand before full commitment.', '-6k€'], ['Senior freelancer', 'Use a senior consultant for 6 months to validate approach.', '-24k€']];

  alts.forEach(([title, desc, impact]) => {
    addPageIfNeeded(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...DARK);
    doc.text(title, margin + 5, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...GRAY);
    const lines = doc.splitTextToSize(desc, pageWidth - 2 * margin - 18);
    doc.text(lines, margin + 5, y);
    y += lines.length * 5 + 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`Cash impact: ${impact}`, margin + 5, y);
    y += 12;
  });

  addHeadersFooters(doc, 3);
  return doc;
}

export function downloadStrategicAnalysisPdf(query: string, chartData?: { labels: string[]; datasets: { label: string; data: number[] }[] }): void {
  const doc = generateStrategicAnalysisPdf(query, chartData);
  doc.save(`Quantis-Rapport-${new Date().toISOString().slice(0, 10)}.pdf`);
}
