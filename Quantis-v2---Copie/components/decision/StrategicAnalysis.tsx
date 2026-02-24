'use client';

import { DecisionTab } from '@/contexts/TabsContext';
import { AlertTriangle, TrendingUp, Target, Lightbulb, ArrowRight, Package, TrendingDown } from 'lucide-react';
import { KPIWidget } from './KPIWidget';
import { AnalysisSection } from './AnalysisSection';
import { ChartSection } from './ChartSection';
import { ProjectionsChart } from './ProjectionsChart';
import { useMemo } from 'react';

export function StrategicAnalysis({ tab }: { tab: DecisionTab }) {
  const chartData = tab.chartData || {
    labels: [],
    datasets: [],
  };

  // Detect question type based on query
  const isInvestmentQuestion = useMemo(() => {
    const query = tab.query.toLowerCase();
    return query.includes('invest') || query.includes('equipment') || query.includes('80k') || query.includes('80 k');
  }, [tab.query]);

  // Always WCR - analysis type is forced regardless of question
  const isWcrQuestion = true;

  // Extract investment amount if mentioned
  const investmentAmount = useMemo(() => {
    const match = tab.query.match(/(\d+)\s*k?\s*€/i) || tab.query.match(/€\s*(\d+)\s*k?/i);
    return match ? `${match[1]}k€` : '80k€';
  }, [tab.query]);

  if (isWcrQuestion) {
    return <WCRAnalysis tab={tab} chartData={chartData} />;
  }

  if (isInvestmentQuestion) {
    return <InvestmentAnalysis tab={tab} chartData={chartData} investmentAmount={investmentAmount} />;
  }

  return (
    <div id="report-pdf-content" className="max-w-6xl mx-auto py-12 px-8">
      {/* Titre principal - Style Notion/Apple */}
      <div className="mb-12">
        <h1 className="text-2xl font-semibold text-[#1A1A1A] mb-2 leading-tight" style={{ letterSpacing: '-0.02em' }}>
          {tab.query}
        </h1>
        <div className="h-px w-16 bg-[#D4AF37] mt-4"></div>
      </div>

      {/* Section 1: The Decision to Analyze */}
      <AnalysisSection
        icon={Target}
        title="The Decision to Analyze"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-4 text-sm" style={{ letterSpacing: '-0.01em' }}>
              You are considering hiring a sales director with an annual gross salary of €60,000, 
              with a planned start date of January 1st, 2024. This strategic decision will directly 
              impact your cash flow and investment capacity over the next 12 months.
            </p>
            <div className="bg-[#D4AF37]/5 rounded-lg border border-[#D4AF37]/20 p-4">
              <p className="text-sm text-[#1A1A1A] font-medium leading-relaxed" style={{ letterSpacing: '-0.01em' }}>
                <strong>Why this decision matters:</strong> A sales director can transform your growth, 
                but they also represent a significant fixed cost that reduces your financial flexibility.
              </p>
            </div>
          </>
        }
      />

      {/* Decision KPIs - Premium Style */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-10">
        <KPIWidget
          label="Total Cost Charged"
          value="60k€"
          subtitle="Over 12 months"
          gradient=""
          border="border-[#E5E5E5]"
        />
        <KPIWidget
          label="Cash Flow Impact"
          value="-12k€"
          subtitle="Average reduction"
          gradient=""
          border="border-[#E5E5E5]"
          negative
        />
        <KPIWidget
          label="Break-Even Point"
          value="+4%"
          subtitle="Additional revenue required"
          gradient=""
          border="border-[#E5E5E5]"
        />
      </div>

      {/* Section 2: What to Consider */}
      <AnalysisSection
        icon={AlertTriangle}
        title="What to Consider"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
              Before validating this decision, several critical factors must be evaluated:
            </p>
            <ul className="space-y-4 mb-4">
              <li className="flex items-start gap-4">
                <div className="w-6 h-6 rounded bg-[#1A1A1A] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-white">1</span>
                </div>
                <div>
                  <p className="text-[#1A1A1A] font-medium mb-1">Your cash flow safety margin</p>
                  <p className="text-[#6B7280] text-sm font-light leading-relaxed">Currently at €45k, it would drop below €15k in March, 
                  exposing you to overdraft risk if clients delay payments.</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="w-6 h-6 rounded bg-[#1A1A1A] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-white">2</span>
                </div>
                <div>
                  <p className="text-[#1A1A1A] font-medium mb-1">Ramp-up period</p>
                  <p className="text-[#6B7280] text-sm font-light leading-relaxed">A sales director typically takes 3 to 6 months 
                  before generating measurable results. During this period, it&apos;s purely a cost.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-md bg-[#D4AF37]/10 border border-[#D4AF37]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-[10px] font-semibold text-[#D4AF37]">3</span>
                </div>
                <div>
                  <p className="text-[#1A1A1A] font-semibold mb-1.5 text-sm">Your negotiation capacity</p>
                  <p className="text-[#737373] text-sm leading-relaxed" style={{ letterSpacing: '-0.01em' }}>Can you negotiate payment terms with your 
                  suppliers to offset the cash flow impact?</p>
                </div>
              </li>
            </ul>
          </>
        }
      />

      {/* Graphique de projection */}
      <ChartSection chartData={chartData} />

      {/* Section 3: Current Company Context */}
      <AnalysisSection
        icon={TrendingUp}
        title="Current Company Context"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
              Your current financial situation shows both strengths and vulnerabilities:
            </p>
            <div className="grid grid-cols-2 gap-6 mb-6">
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
                <p className="text-xs font-medium text-[#6B7280] mb-3 uppercase tracking-wider">Strengths</p>
                <ul className="text-sm text-[#1A1A1A] space-y-2 font-light">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Healthy cash flow: €45k
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Steady growth
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    No structural debt
                  </li>
                </ul>
              </div>
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
                <p className="text-xs font-medium text-[#6B7280] mb-3 uppercase tracking-wider">Areas of concern</p>
                <ul className="text-sm text-[#1A1A1A] space-y-2 font-light">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    Inventory turnover: 60 days
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    Client payment terms: 45 days
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    Gross margin: 35%
                  </li>
                </ul>
              </div>
            </div>
            <p className="text-sm text-[#6B7280] font-light italic">
              In this context, a hire is feasible but requires careful cash flow management.
            </p>
          </>
        }
      />

      {/* Section 4: Possibilities and Predictions */}
      <AnalysisSection
        icon={Lightbulb}
        title="Possibilities and Predictions"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
              Here&apos;s what could happen under different scenarios:
            </p>
            <div className="space-y-4">
              <div className="border-l-2 border-emerald-500 pl-5 py-4 bg-white border border-[#E0E0E0] rounded-lg">
                <p className="font-medium text-[#1A1A1A] mb-2 text-sm">Optimistic Scenario</p>
                <p className="text-sm text-[#6B7280] font-light leading-relaxed">
                  The sales director generates +15% revenue starting from the 3rd month. Your cash flow 
                  rises to €50k in June. The hire becomes profitable by the 8th month.
                </p>
              </div>
              <div className="border-l-2 border-[#6B7280] pl-5 py-4 bg-white border border-[#E0E0E0] rounded-lg">
                <p className="font-medium text-[#1A1A1A] mb-2 text-sm">Realistic Scenario</p>
                <p className="text-sm text-[#6B7280] font-light leading-relaxed">
                  Progressive ramp-up over 6 months. Positive impact on revenue starting from the 6th month. 
                  Minimum cash flow at €12k in March, then gradual recovery.
                </p>
              </div>
              <div className="border-l-2 border-red-500 pl-5 py-4 bg-white border border-[#E0E0E0] rounded-lg">
                <p className="font-medium text-[#1A1A1A] mb-2 text-sm">Pessimistic Scenario</p>
                <p className="text-sm text-[#6B7280] font-light leading-relaxed">
                  Delay in revenue generation. Cash flow below €10k in March-April. Risk of overdraft 
                  if a major client delays payment.
                </p>
              </div>
            </div>
          </>
        }
      />

      {/* Section 5: Recommended Actions */}
      <AnalysisSection
        icon={ArrowRight}
        title="Recommended Actions"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-5 text-sm" style={{ letterSpacing: '-0.01em' }}>
              To secure this decision, here are the priority actions:
            </p>
            <div className="space-y-2.5">
              {[
                {
                  priority: 'Critical',
                  action: 'Negotiate supplier payment terms (+5 days)',
                  impact: 'Frees up €8k in cash flow',
                  color: 'red',
                },
                {
                  priority: 'Important',
                  action: 'Delay hiring to February 1st',
                  impact: 'Saves €7k in January',
                  color: 'amber',
                },
                {
                  priority: 'Recommended',
                  action: 'Set up weekly cash flow monitoring',
                  impact: 'Better visibility',
                  color: 'emerald',
                },
              ].map((item, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-4 bg-white border border-[#E5E5E5] rounded-lg hover:border-[#D4AF37]/30 hover:shadow-sm transition-all duration-200"
                >
                  <div className="flex-shrink-0">
                    <span
                      className={`text-[10px] font-semibold px-2 py-1 rounded-md uppercase tracking-wider ${
                        item.color === 'red'
                          ? 'bg-red-50 text-red-600 border border-red-200'
                          : item.color === 'amber'
                          ? 'bg-amber-50 text-amber-600 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                      }`}
                    >
                      {item.priority}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-[#1A1A1A] mb-1 text-sm" style={{ letterSpacing: '-0.01em' }}>{item.action}</p>
                    <p className="text-xs text-[#737373] font-medium">{item.impact}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        }
      />

      {/* Section 6: Alternatives */}
      <AnalysisSection
        icon={Lightbulb}
        title="Strategic Alternatives"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
              If this decision seems too risky, here are alternatives suited to your situation:
            </p>
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-6 hover:border-[#1A1A1A] transition-colors">
                <p className="font-medium text-[#1A1A1A] mb-3 text-sm">Alternative 1: Part-Time Hire</p>
                <p className="text-sm text-[#6B7280] mb-4 font-light leading-relaxed">
                  Hire part-time (€30k/year) to test the market before a full commitment.
                </p>
                <div className="flex items-center gap-2 text-xs text-[#6B7280] font-light">
                  <span className="font-medium">Cash flow impact:</span>
                  <span>-€6k</span>
                </div>
              </div>
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-6 hover:border-[#1A1A1A] transition-colors">
                <p className="font-medium text-[#1A1A1A] mb-3 text-sm">Alternative 2: Premium Freelance</p>
                <p className="text-sm text-[#6B7280] mb-4 font-light leading-relaxed">
                  Work with a senior consultant (€4k/month) for 6 months to validate the approach.
                </p>
                <div className="flex items-center gap-2 text-xs text-[#6B7280] font-light">
                  <span className="font-medium">Cash flow impact:</span>
                  <span>-€24k</span>
                </div>
              </div>
            </div>
          </>
        }
      />

      {/* Grand Graphique de Projections Multi-Scénarios */}
      <ProjectionsChart chartData={chartData} />
    </div>
  );
}

// Investment Analysis Component
function InvestmentAnalysis({ 
  tab, 
  chartData, 
  investmentAmount 
}: { 
  tab: DecisionTab; 
  chartData: { labels: string[]; datasets: any[] };
  investmentAmount: string;
}) {
  return (
    <div id="report-pdf-content" className="max-w-6xl mx-auto py-12 px-8">
      {/* Titre principal - Style Notion/Apple */}
      <div className="mb-12">
        <h1 className="text-2xl font-semibold text-[#1A1A1A] mb-2 leading-tight" style={{ letterSpacing: '-0.02em' }}>
          {tab.query}
        </h1>
        <div className="h-px w-16 bg-[#D4AF37] mt-4"></div>
      </div>

      {/* Section 1: The Decision to Analyze */}
      <AnalysisSection
        icon={Package}
        title="The Decision to Analyze"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-4 text-sm" style={{ letterSpacing: '-0.01em' }}>
              You are considering investing {investmentAmount} in new production equipment to increase your 
              manufacturing capacity. This capital expenditure will impact your cash flow, fixed assets, 
              and operational efficiency over the next 12 months.
            </p>
            <div className="bg-[#D4AF37]/5 rounded-lg border border-[#D4AF37]/20 p-4">
              <p className="text-sm text-[#1A1A1A] font-medium leading-relaxed" style={{ letterSpacing: '-0.01em' }}>
                <strong>Why this decision matters:</strong> New equipment can improve productivity and reduce 
                production costs, but it requires significant upfront capital and reduces your cash reserves.
              </p>
            </div>
          </>
        }
      />

      {/* Investment KPIs - Premium Style */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-10">
        <KPIWidget
          label="Investment Amount"
          value={investmentAmount}
          subtitle="One-time payment"
          gradient=""
          border="border-[#E5E5E5]"
        />
        <KPIWidget
          label="Remaining Cash"
          value="65k€"
          subtitle="After investment"
          gradient=""
          border="border-[#E5E5E5]"
        />
        <KPIWidget
          label="Payback Period"
          value="18 months"
          subtitle="Estimated ROI"
          gradient=""
          border="border-[#E5E5E5]"
        />
      </div>

      {/* Section 2: What to Consider */}
      <AnalysisSection
        icon={AlertTriangle}
        title="What to Consider"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
              Before validating this investment, several critical factors must be evaluated:
            </p>
            <ul className="space-y-4 mb-4">
              <li className="flex items-start gap-4">
                <div className="w-6 h-6 rounded bg-[#1A1A1A] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-white">1</span>
                </div>
                <div>
                  <p className="text-[#1A1A1A] font-medium mb-1">Your cash flow buffer</p>
                  <p className="text-[#6B7280] text-sm font-light leading-relaxed">Currently at €145k, this investment would reduce 
                  your cash reserves to €65k. This leaves you with a 2.2-month operating buffer, which is tight for a manufacturing company.</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="w-6 h-6 rounded bg-[#1A1A1A] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-white">2</span>
                </div>
                <div>
                  <p className="text-[#1A1A1A] font-medium mb-1">Working capital requirements</p>
                  <p className="text-[#6B7280] text-sm font-light leading-relaxed">Increased production capacity may require additional 
                  working capital for raw materials and inventory. Your current inventory turnover of 45 days suggests you&apos;ll need 
                  an additional €15-20k in working capital.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-md bg-[#D4AF37]/10 border border-[#D4AF37]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-[10px] font-semibold text-[#D4AF37]">3</span>
                </div>
                <div>
                  <p className="text-[#1A1A1A] font-semibold mb-1.5 text-sm">Financing alternatives</p>
                  <p className="text-[#737373] text-sm leading-relaxed" style={{ letterSpacing: '-0.01em' }}>Consider equipment leasing or 
                  supplier financing to preserve cash flow while still acquiring the equipment.</p>
                </div>
              </li>
            </ul>
          </>
        }
      />

      {/* Graphique de projection */}
      <ChartSection chartData={chartData} />

      {/* Section 3: Current Company Context */}
      <AnalysisSection
        icon={TrendingUp}
        title="Current Company Context"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
              Your current financial situation shows both strengths and vulnerabilities:
            </p>
            <div className="grid grid-cols-2 gap-6 mb-6">
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
                <p className="text-xs font-medium text-[#6B7280] mb-3 uppercase tracking-wider">Strengths</p>
                <ul className="text-sm text-[#1A1A1A] space-y-2 font-light">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Strong cash position: €145k
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Healthy gross margin: 38-44%
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    No structural debt
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Steady annual growth: +8%
                  </li>
                </ul>
              </div>
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
                <p className="text-xs font-medium text-[#6B7280] mb-3 uppercase tracking-wider">Areas of concern</p>
                <ul className="text-sm text-[#1A1A1A] space-y-2 font-light">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    Client payment terms: 45 days
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    Dormant cash: €36k (slow inventory + old receivables)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    Fixed assets already high: €1.33M
                  </li>
                </ul>
              </div>
            </div>
            <p className="text-sm text-[#6B7280] font-light italic">
              In this context, the investment is financially feasible but requires careful cash flow planning and 
              consideration of alternative financing options.
            </p>
          </>
        }
      />

      {/* Section 4: Possibilities and Predictions */}
      <AnalysisSection
        icon={Lightbulb}
        title="Possibilities and Predictions"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
              Here&apos;s what could happen under different scenarios:
            </p>
            <div className="space-y-4">
              <div className="border-l-2 border-emerald-500 pl-5 py-4 bg-white border border-[#E0E0E0] rounded-lg">
                <p className="font-medium text-[#1A1A1A] mb-2 text-sm">Optimistic Scenario</p>
                <p className="text-sm text-[#6B7280] font-light leading-relaxed">
                  Equipment increases production efficiency by 25% and reduces unit costs by 8%. Revenue grows 
                  by 12% within 6 months. Payback period: 14 months. Cash flow recovers to €90k by month 9.
                </p>
              </div>
              <div className="border-l-2 border-[#6B7280] pl-5 py-4 bg-white border border-[#E0E0E0] rounded-lg">
                <p className="font-medium text-[#1A1A1A] mb-2 text-sm">Realistic Scenario</p>
                <p className="text-sm text-[#6B7280] font-light leading-relaxed">
                  Gradual efficiency gains over 6-9 months. Production capacity increases by 15%, unit costs 
                  decrease by 5%. Payback period: 18 months. Cash flow minimum at €45k in month 3-4, then 
                  gradual recovery as efficiency gains materialize.
                </p>
              </div>
              <div className="border-l-2 border-red-500 pl-5 py-4 bg-white border border-[#E0E0E0] rounded-lg">
                <p className="font-medium text-[#1A1A1A] mb-2 text-sm">Pessimistic Scenario</p>
                <p className="text-sm text-[#6B7280] font-light leading-relaxed">
                  Delayed efficiency gains due to learning curve and integration issues. Additional working 
                  capital needs strain cash flow. Cash reserves drop to €35k in months 2-3. Risk of cash 
                  flow issues if major client delays payment. Payback period extends to 24+ months.
                </p>
              </div>
            </div>
          </>
        }
      />

      {/* Section 5: Recommended Actions */}
      <AnalysisSection
        icon={ArrowRight}
        title="Recommended Actions"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-5 text-sm" style={{ letterSpacing: '-0.01em' }}>
              To secure this investment decision, here are the priority actions:
            </p>
            <div className="space-y-2.5">
              {[
                {
                  priority: 'Critical',
                  action: 'Recover dormant cash (€36k) before investing',
                  impact: 'Increases cash buffer to €101k post-investment',
                  color: 'red',
                },
                {
                  priority: 'Important',
                  action: 'Negotiate equipment financing or leasing',
                  impact: 'Preserves €65k+ cash flow, spreads cost over 36 months',
                  color: 'amber',
                },
                {
                  priority: 'Recommended',
                  action: 'Negotiate extended payment terms with suppliers',
                  impact: 'Frees up €12-15k in working capital',
                  color: 'emerald',
                },
                {
                  priority: 'Recommended',
                  action: 'Plan for additional working capital needs',
                  impact: 'Prevents cash flow strain during ramp-up',
                  color: 'emerald',
                },
              ].map((item, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-4 bg-white border border-[#E5E5E5] rounded-lg hover:border-[#D4AF37]/30 hover:shadow-sm transition-all duration-200"
                >
                  <div className="flex-shrink-0">
                    <span
                      className={`text-[10px] font-semibold px-2 py-1 rounded-md uppercase tracking-wider ${
                        item.color === 'red'
                          ? 'bg-red-50 text-red-600 border border-red-200'
                          : item.color === 'amber'
                          ? 'bg-amber-50 text-amber-600 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                      }`}
                    >
                      {item.priority}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-[#1A1A1A] mb-1 text-sm" style={{ letterSpacing: '-0.01em' }}>{item.action}</p>
                    <p className="text-xs text-[#737373] font-medium">{item.impact}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        }
      />

      {/* Section 6: Alternatives */}
      <AnalysisSection
        icon={Lightbulb}
        title="Strategic Alternatives"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
              If this investment seems too risky, here are alternatives suited to your situation:
            </p>
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-6 hover:border-[#1A1A1A] transition-colors">
                <p className="font-medium text-[#1A1A1A] mb-3 text-sm">Alternative 1: Equipment Leasing</p>
                <p className="text-sm text-[#6B7280] mb-4 font-light leading-relaxed">
                  Lease the equipment for 36 months at €2,500/month. Preserves cash flow, includes maintenance, 
                  and allows upgrade flexibility.
                </p>
                <div className="flex items-center gap-2 text-xs text-[#6B7280] font-light">
                  <span className="font-medium">Cash flow impact:</span>
                  <span>-€2.5k/month</span>
                </div>
              </div>
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-6 hover:border-[#1A1A1A] transition-colors">
                <p className="font-medium text-[#1A1A1A] mb-3 text-sm">Alternative 2: Phased Investment</p>
                <p className="text-sm text-[#6B7280] mb-4 font-light leading-relaxed">
                  Invest €40k now, evaluate results after 6 months, then invest remaining €40k if performance 
                  meets expectations.
                </p>
                <div className="flex items-center gap-2 text-xs text-[#6B7280] font-light">
                  <span className="font-medium">Cash flow impact:</span>
                  <span>-€40k now, -€40k in 6 months</span>
                </div>
              </div>
            </div>
          </>
        }
      />

      {/* Grand Graphique de Projections Multi-Scénarios */}
      <ProjectionsChart chartData={chartData} />
    </div>
  );
}

// WCR / Working Capital Analysis Component (fallback when API returns empty layout)
function WCRAnalysis({
  tab,
  chartData,
}: {
  tab: DecisionTab;
  chartData: { labels: string[]; datasets: any[] };
}) {
  const currentWcr = 410; // k€
  const optimisationPotential = 85; // k€
  const dso = 52;
  const dpo = 28;
  const stockRotation = 65;

  return (
    <div id="report-pdf-content" className="max-w-6xl mx-auto py-12 px-8">
      <div className="mb-12">
        <h1 className="text-2xl font-semibold text-[#1A1A1A] mb-2 leading-tight" style={{ letterSpacing: '-0.02em' }}>
          Is your WCR optimised?
        </h1>
        <div className="h-px w-16 bg-[#D4AF37] mt-4"></div>
      </div>

      {/* WCR KPIs - 7 cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 my-10">
        <KPIWidget label="Current WCR" value={`${currentWcr}k€`} subtitle="Receivables + Stock - Payables" gradient="" border="border-[#E5E5E5]" />
        <KPIWidget label="Optimised WCR" value="325k€" subtitle="Target after optimisation" gradient="" border="border-[#E5E5E5]" />
        <KPIWidget label="Optimization potential" value={`${optimisationPotential}k€`} subtitle="Cash release potential" gradient="" border="border-[#E5E5E5]" negative={false} />
        <KPIWidget label="WCR (days)" value="45 days" subtitle="Target vs 52 current" gradient="" border="border-[#E5E5E5]" />
        <KPIWidget label="DSO target" value="45 days" subtitle="Days Sales Outstanding" gradient="" border="border-[#E5E5E5]" />
        <KPIWidget label="DPO target" value="45 days" subtitle="Days Payables Outstanding" gradient="" border="border-[#E5E5E5]" />
        <KPIWidget label="Stock rotation" value="60 days" subtitle="Inventory turnover target" gradient="" border="border-[#E5E5E5]" />
      </div>

      {/* Hypotheses */}
      <AnalysisSection
        icon={Target}
        title="Analysis Hypotheses"
        content={
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-900 font-medium mb-2">Current parameters used for this analysis</p>
            <p className="text-sm text-blue-800">DSO target: 45 days | DPO target: 45 days | Stock rotation target: 60 days. Adjust via the CFO chat to simulate different scenarios.</p>
          </div>
        }
      />

      {/* Current vs Target table */}
      <AnalysisSection
        icon={TrendingDown}
        title="Current vs Target (DSO, DPO, Stock)"
        content={
          <div className="overflow-x-auto rounded-lg border border-[#E0E0E0]">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAFAFA] text-[#6B7280] uppercase text-xs tracking-wider">
                <tr>
                  <th className="px-5 py-4">Lever</th>
                  <th className="px-5 py-4">Current</th>
                  <th className="px-5 py-4">Target</th>
                  <th className="px-5 py-4">Potential impact</th>
                </tr>
              </thead>
              <tbody className="text-[#1A1A1A]">
                <tr className="border-t border-[#E5E5E5]"><td className="px-5 py-4 font-medium">DSO</td><td className="px-5 py-4">{dso} days</td><td className="px-5 py-4">45 days</td><td className="px-5 py-4 text-emerald-600">~25k€</td></tr>
                <tr className="border-t border-[#E5E5E5]"><td className="px-5 py-4 font-medium">DPO</td><td className="px-5 py-4">{dpo} days</td><td className="px-5 py-4">45 days</td><td className="px-5 py-4 text-emerald-600">~35k€</td></tr>
                <tr className="border-t border-[#E5E5E5]"><td className="px-5 py-4 font-medium">Stock rotation</td><td className="px-5 py-4">{stockRotation} days</td><td className="px-5 py-4">45 days</td><td className="px-5 py-4 text-emerald-600">~25k€</td></tr>
              </tbody>
            </table>
          </div>
        }
      />

      {/* DSO / DPO / Stock */}
      <AnalysisSection
        icon={TrendingDown}
        title="Current WCR Components"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
              Your working capital is composed of three main levers:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
                <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">DSO</p>
                <p className="text-xl font-semibold text-[#1A1A1A]">{dso} days</p>
                <p className="text-sm text-[#6B7280] font-light mt-1">Days Sales Outstanding (receivables)</p>
              </div>
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
                <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">DPO</p>
                <p className="text-xl font-semibold text-[#1A1A1A]">{dpo} days</p>
                <p className="text-sm text-[#6B7280] font-light mt-1">Days Payables Outstanding (payables)</p>
              </div>
              <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
                <p className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">Stock rotation</p>
                <p className="text-xl font-semibold text-[#1A1A1A]">{stockRotation} days</p>
                <p className="text-sm text-[#6B7280] font-light mt-1">Inventory turnover</p>
              </div>
            </div>
            <p className="text-sm text-[#6B7280] font-light italic">
              Your WCR could be optimised by approximately {optimisationPotential}k€. Main levers: reduce DSO by 7 days, extend DPO by 15 days, improve stock rotation to 45 days.
            </p>
          </>
        }
      />

      {/* Strengths / Weaknesses */}
      <AnalysisSection
        icon={Target}
        title="Strengths and areas of improvement"
        content={
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
              <p className="text-xs font-medium text-[#6B7280] mb-3 uppercase tracking-wider">Strengths</p>
              <ul className="text-sm text-[#1A1A1A] space-y-2 font-light">
                {['WCR manageable for revenue level', '~85k€ optimisation potential', 'Three clear levers (DSO, DPO, stock)', 'Achievable in 6-12 months'].map((s, i) => (
                  <li key={i} className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />{s}</li>
                ))}
              </ul>
            </div>
            <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
              <p className="text-xs font-medium text-[#6B7280] mb-3 uppercase tracking-wider">Areas of attention</p>
              <ul className="text-sm text-[#1A1A1A] space-y-2 font-light">
                {['DSO above benchmark (52 vs 45 days)', 'DPO leaves room for negotiation', 'Stock rotation at 65 days', 'Customer concentration risk'].map((w, i) => (
                  <li key={i} className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />{w}</li>
                ))}
              </ul>
            </div>
          </div>
        }
      />

      {/* Recommendations */}
      <AnalysisSection
        icon={Lightbulb}
        title="Recommendations"
        content={
          <>
            <ul className="space-y-3">
              {[
                'Reduce DSO to 45 days (negotiate payment terms, early payment discounts)',
                'Extend DPO to 45 days (supplier negotiation, dynamic discounting)',
                'Improve stock rotation to 45 days (JIT, demand forecasting)',
                'Implement early payment discounts (e.g. 2% for payment within 10 days)',
                'Set up demand forecasting to reduce safety stock',
                'Establish monthly WCR dashboards and target tracking',
              ].map((rec, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-[#D4AF37]/20 text-[#1A1A1A] flex items-center justify-center text-xs font-medium flex-shrink-0">
                    {i + 1}
                  </span>
                  <span className="text-sm text-[#1A1A1A] font-light">{rec}</span>
                </li>
              ))}
            </ul>
          </>
        }
      />

      {/* Optimisation Scenarios */}
      <AnalysisSection
        icon={Target}
        title="Optimisation Scenarios"
        content={
          <>
            <p className="text-[#1A1A1A] leading-relaxed mb-4 text-[15px] font-light">
              Estimated cash release by lever:
            </p>
            <ul className="space-y-2 text-sm text-[#1A1A1A] font-light">
              <li>• Reduce DSO from 52 to 45 days: ~25k€</li>
              <li>• Extend DPO from 28 to 45 days: ~35k€</li>
              <li>• Improve stock rotation to 45 days: ~25k€</li>
              <li>• Combined optimisation: ~{optimisationPotential}k€ total potential</li>
            </ul>
          </>
        }
      />

      {/* Action Plan */}
      <AnalysisSection
        icon={ArrowRight}
        title="Prioritised Action Plan"
        content={
          <>
            <ul className="space-y-2 text-sm text-[#1A1A1A] font-light">
              <li>• Month 1: Audit DSO/DPO/stock data, identify top customers and suppliers</li>
              <li>• Month 2: Launch supplier negotiations; implement payment reminders</li>
              <li>• Month 3: Introduce early payment discount; refine inventory forecasting</li>
              <li>• Month 4-6: Monitor KPIs, scale successful initiatives</li>
              <li>• Ongoing: Monthly WCR review with finance team</li>
            </ul>
          </>
        }
      />

      <ChartSection chartData={chartData} />
    </div>
  );
}

