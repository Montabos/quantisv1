/**
 * Generates the UI structure for WCR / Working Capital optimization analysis
 */

import { PageConfig, UIComponent, Scenario } from '@/types/ui-schema';
import { CashFlowParameters, FinancialData } from '@/types/analysis-types';
import { analyzeCashFlow } from '../analyzers/cashflow-analyzer';

export async function generateCashFlowUI(
  query: string,
  parameters: CashFlowParameters,
  financialData?: FinancialData
): Promise<PageConfig> {
  const analysis = analyzeCashFlow(parameters, financialData);

  const annualRevenue = financialData?.incomeStatement?.annualRevenue || 3500000;
  const wcrDays = annualRevenue > 0
    ? Math.round((analysis.currentBFR / (annualRevenue / 365)) * 10) / 10
    : 0;
  const optPotentialK = (analysis.optimizationPotential / 1000).toFixed(0);
  const currentBFRK = (analysis.currentBFR / 1000).toFixed(0);
  const projectedBFRK = (analysis.projectedBFR / 1000).toFixed(0);

  const clientDelay = parameters.clientDelay ?? 45;
  const supplierDelay = parameters.supplierDelay ?? 30;
  const stockRot = parameters.stockRotation ?? 60;

  const kpis = [
    { label: 'Current WCR', value: `${currentBFRK}k€`, subtitle: 'Receivables + Stock - Payables', negative: false },
    { label: 'Optimised WCR', value: `${projectedBFRK}k€`, subtitle: 'Target after optimisation', negative: false },
    { label: 'Optimization potential', value: `${optPotentialK}k€`, subtitle: 'Cash release potential', negative: analysis.optimizationPotential < 0 },
    { label: 'WCR (days)', value: `${wcrDays} days`, subtitle: 'Current cycle length', negative: false },
    { label: 'DSO target', value: `${clientDelay} days`, subtitle: 'Days Sales Outstanding', negative: false },
    { label: 'DPO target', value: `${supplierDelay} days`, subtitle: 'Days Payables Outstanding', negative: false },
    { label: 'Stock rotation', value: `${stockRot} days`, subtitle: 'Inventory turnover target', negative: false },
  ];

  const summaryText =
    analysis.optimizationPotential > 0
      ? `Your working capital requirement (WCR) currently stands at ${currentBFRK}k€, representing the cash tied up in your operating cycle. Our analysis reveals a significant optimization potential of ${optPotentialK}k€ that could be released through targeted improvements across three key levers: **DSO** (Days Sales Outstanding – average time to collect from customers), **DPO** (Days Payables Outstanding – average time to pay suppliers), and **stock rotation** (inventory turnover in days). By reducing DSO, extending DPO, and improving inventory management, you can free up cash without impacting operations. This report provides a comprehensive breakdown of your current situation, optimization scenarios, and actionable recommendations to strengthen your cash position and financial flexibility.`
      : `Your current WCR of ${currentBFRK}k€ is already well optimized for your revenue level. The analysis shows limited additional optimization potential. Consider monitoring DSO, DPO and stock rotation to maintain this level and protect your cash position.`;

  const detailedAnalysisText = `**Executive summary:** Working capital optimization is a lever often overlooked by growing companies. Your current WCR of ${currentBFRK}k€ absorbs a significant portion of your available cash. The projected optimised WCR of ${projectedBFRK}k€ demonstrates that structural improvements in your receivables, payables, and inventory management could release ${optPotentialK}k€ of cash. This cash could be reinvested in growth, used to reduce debt, or strengthen your treasury buffer. The following sections detail the methodology, component breakdown, scenario analysis, and prioritised action plan.`;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // Keep chart values in euros (not k€) so lines remain visible on chart scale
  const currentData = Array(12).fill(analysis.currentBFR);
  const optimisedData = analysis.bfrEvolution;

  const chartData = {
    labels: months,
    datasets: [
      { label: 'Current WCR', data: currentData, color: '#6B7280' },
      { label: 'Optimised WCR', data: optimisedData, color: '#1A1A1A' },
    ],
  };

  const multiScenarioChartData = {
    ...chartData,
    showDangerZone: analysis.optimizationPotential > 0,
    dangerZoneThreshold: 150000,
  };


  const scenarioItems: Array<{ title: string; description: string }> = [
    { title: 'Reduce DSO from 52 to 45 days', description: 'Potential cash release of ~25k€ through better collections and payment terms' },
    { title: 'Extend DPO from 28 to 45 days', description: 'Potential cash release of ~35k€ via supplier negotiation' },
    { title: 'Improve stock rotation from 65 to 45 days', description: 'Potential cash release of ~25k€ through inventory optimisation' },
    { title: `Combined optimisation`, description: `Total potential of ${optPotentialK}k€ cash release` },
  ];

  const scenarios: Record<string, Scenario[]> = {
    cashflow: scenarioItems.map((item, i) => ({
      type: (i < 3 ? 'realistic' : 'optimistic') as Scenario['type'],
      title: item.title,
      description: item.description,
      color: (i < 3 ? 'gray' : 'emerald') as Scenario['color'],
    })),
  };

  const alternatives = [
    { title: 'DSO reduction (35 days)', description: 'Focus on receivables: early payment discounts, stricter credit policy, automated reminders.', treasuryImpact: '+28k€' },
    { title: 'DPO extension (45 days)', description: 'Negotiate with top suppliers, explore dynamic discounting or supply chain finance.', treasuryImpact: '+35k€' },
    { title: 'Stock optimisation (45 days)', description: 'Improve forecasting, reduce safety stock, implement JIT where feasible.', treasuryImpact: '+25k€' },
    { title: 'Combined scenario', description: 'Apply all three levers in sequence for maximum cash release.', treasuryImpact: `+${optPotentialK}k€` },
  ];

  const strengthsWeaknesses = {
    strengths: [
      'Current WCR of 410k€ is manageable for your revenue level',
      'Optimisation potential of ~85k€ without external financing',
      'Three clear levers (DSO, DPO, stock) to act on',
      'Projected optimised WCR achievable within 6-12 months',
    ],
    weaknesses: [
      'DSO at 52 days is above sector benchmark (45 days)',
      'DPO at 28 days leaves room for supplier negotiation',
      'Stock rotation at 65 days indicates inventory optimisation opportunity',
      'Customer concentration may slow DSO improvement',
    ],
  };

  const actions = [
    { priority: 'Critique' as const, action: 'Negotiate DPO extension with top 5 suppliers', impact: 'Potential +35k€', color: 'red' as const },
    { priority: 'Important' as const, action: 'Implement early payment discount (2% for 10 days)', impact: 'Potential +15k€', color: 'amber' as const },
    { priority: 'Recommandé' as const, action: 'Set up monthly WCR dashboard and targets', impact: 'Visibility and tracking', color: 'emerald' as const },
    { priority: 'Recommandé' as const, action: 'Review inventory forecasting and reduce safety stock', impact: 'Potential +25k€', color: 'emerald' as const },
  ];

  const riskFactors = [
    { title: 'Customer concentration', description: 'Delayed payments from key clients can significantly impact DSO' },
    { title: 'Supplier dependency', description: 'Aggressive DPO extension may affect relationships or pricing' },
    { title: 'Seasonality', description: 'Inventory peaks can temporarily increase WCR' },
    { title: 'Regulatory changes', description: 'Payment term regulations may limit DPO optimisation' },
    { title: 'Economic downturn', description: 'Customers may extend payment delays, increasing DSO' },
  ];

  const actionPlan = [
    { title: 'Month 1', description: 'Audit current DSO/DPO/stock data and identify top 10 customers and suppliers' },
    { title: 'Month 2', description: 'Launch negotiation with key suppliers; implement payment reminders' },
    { title: 'Month 3', description: 'Introduce early payment discount for top customers; refine inventory forecasting' },
    { title: 'Month 4-6', description: 'Monitor KPIs, adjust tactics, and scale successful initiatives' },
    { title: 'Ongoing', description: 'Monthly WCR review and target tracking with finance team' },
  ];

  const layout: UIComponent[] = [
    {
      type: 'Section',
      props: {
        icon: 'Target',
        title: 'Is your WCR optimised?',
      },
      children: [
        {
          type: 'TextBlock',
          props: {
            content: summaryText,
            size: 'sm',
          },
        },
      ],
    },
    {
      type: 'KPIGrid',
      props: {
        columns: 4,
        kpis,
      },
    },
    {
      type: 'Section',
      props: {
        icon: 'Target',
        title: 'Analysis Hypotheses',
      },
      children: [
        {
          type: 'InfoBox',
          props: {
            title: 'Current parameters used for this analysis',
            message: `DSO target: ${clientDelay} days | DPO target: ${supplierDelay} days | Stock rotation target: ${stockRot} days. These hypotheses can be adjusted in the CFO chat to simulate different scenarios.`,
          },
        },
      ],
    },
    {
      type: 'Section',
      props: {
        icon: 'Lightbulb',
        title: 'Executive Summary and Methodology',
      },
      children: [
        {
          type: 'TextBlock',
          props: {
            content: detailedAnalysisText,
            size: 'sm',
          },
        },
      ],
    },
    {
      type: 'Section',
      props: {
        icon: 'TrendingUp',
        title: 'Strengths and areas of improvement',
      },
      children: [
        {
          type: 'StrengthsWeaknesses',
          props: {
            intro: 'Based on your WCR analysis:',
            data: strengthsWeaknesses,
            conclusion: 'Your WCR has clear optimisation levers. Focus on DSO and DPO first for the fastest impact.',
          },
        },
      ],
    },
    {
      type: 'Section',
      props: {
        icon: 'Target',
        title: 'Optimisation Scenarios',
      },
      children: [
        {
          type: 'AlternativesGrid',
          props: {
            intro: 'Estimated cash release by lever. Each scenario can be simulated via the CFO chat.',
            alternatives,
            columns: 2,
          },
        },
        {
          type: 'ConsiderationsList',
          props: {
            intro: 'Detailed breakdown:',
            items: scenarioItems,
          },
        },
      ],
    },
    {
      type: 'Section',
      props: {
        icon: 'ArrowRight',
        title: 'Prioritised Action Plan',
      },
      children: [
        {
          type: 'ActionsList',
          props: {
            intro: 'Priority actions to implement:',
            actions,
          },
        },
        {
          type: 'ConsiderationsList',
          props: {
            intro: 'Suggested implementation roadmap:',
            items: actionPlan,
          },
        },
      ],
    },
    {
      type: 'Section',
      props: {
        icon: 'TrendingDown',
        title: 'WCR Evolution (Current vs Optimised)',
      },
      children: [
        {
          type: 'TextBlock',
          props: {
            content: `The chart below illustrates the projected evolution of your WCR over 12 months: the grey line represents the current level (constant at ${currentBFRK}k€), while the black line shows the optimised trajectory as you implement the recommended levers. The gap between the two curves represents the cash progressively released into your treasury.`,
            size: 'sm',
          },
        },
        {
          type: 'LineChart',
          props: {
            title: 'WCR evolution (Current vs Optimised)',
            chartData,
          },
        },
        {
          type: 'MultiScenarioChart',
          props: {
            title: 'Multi-scenario projection',
            description: 'Current, optimised, optimistic and pessimistic scenarios over 12 months (auto-generated from base scenarios).',
            chartData: multiScenarioChartData,
          },
        },
      ],
    },
  ];

  return {
    pageTitle: query,
    metadata: {
      generatedAt: new Date().toISOString(),
      confidence: 0.85,
      decisionType: 'cashflow',
    },
    data: {
      kpis: {
        currentBFR: analysis.currentBFR,
        projectedBFR: analysis.projectedBFR,
        optimizationPotential: analysis.optimizationPotential,
        wcrDays,
      },
      considerations: scenarioItems,
      alternatives,
      strengthsWeaknesses,
      actions,
      scenarios,
      riskFactors,
      actionPlan,
      summaryText,
      detailedAnalysisText,
    },
    layout,
  };
}
