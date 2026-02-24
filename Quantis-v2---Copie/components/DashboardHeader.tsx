'use client';

import { useState } from 'react';
import { TrendingUp, DollarSign, AlertCircle, ChevronDown, ChevronUp, BarChart3, Wallet, Percent, Calendar, Package, PieChart, Activity, Target, Clock } from 'lucide-react';
import { HeroDecisionBar } from './HeroDecisionBar';

interface QuickStat {
  label: string;
  value: string;
  change?: string;
  icon: typeof TrendingUp;
  color: string;
  trend?: 'up' | 'down' | 'neutral';
}

const quickStats: QuickStat[] = [
  {
    label: 'Cash',
    value: '145,230 €',
    change: '+12%',
    icon: DollarSign,
    color: 'text-emerald-600',
    trend: 'up',
  },
  {
    label: 'Overall Health',
    value: '85%',
    change: 'Stable',
    icon: TrendingUp,
    color: 'text-[#D4AF37]',
    trend: 'neutral',
  },
  {
    label: 'Alerts',
    value: '3',
    change: 'To review',
    icon: AlertCircle,
    color: 'text-amber-500',
    trend: 'neutral',
  },
];

const extendedStats: QuickStat[] = [
  {
    label: 'BFR',
    value: '42,100 €',
    change: '-8%',
    icon: Wallet,
    color: 'text-blue-600',
    trend: 'down',
  },
  {
    label: 'Revenue',
    value: '1.2M €',
    change: '+5%',
    icon: BarChart3,
    color: 'text-indigo-600',
    trend: 'up',
  },
  {
    label: 'EBITDA margin',
    value: '12%',
    change: '+1.2pp',
    icon: Percent,
    color: 'text-violet-600',
    trend: 'up',
  },
  {
    label: 'DSO',
    value: '45 days',
    change: '-3',
    icon: Calendar,
    color: 'text-cyan-600',
    trend: 'down',
  },
  {
    label: 'DPO',
    value: '62 days',
    change: '+5',
    icon: Clock,
    color: 'text-teal-600',
    trend: 'up',
  },
  {
    label: 'Inventory turnover',
    value: '8.2x',
    change: '+0.4',
    icon: Package,
    color: 'text-sky-600',
    trend: 'up',
  },
  {
    label: 'Gross margin',
    value: '34%',
    change: '+2pp',
    icon: PieChart,
    color: 'text-rose-600',
    trend: 'up',
  },
  {
    label: 'Net margin',
    value: '6.5%',
    change: '+0.8pp',
    icon: Target,
    color: 'text-fuchsia-600',
    trend: 'up',
  },
  {
    label: 'Operating cash flow',
    value: '78,400 €',
    change: '+18%',
    icon: Activity,
    color: 'text-orange-600',
    trend: 'up',
  },
];

interface DashboardHeaderProps {
  variant?: 'hero' | 'kpis-only' | 'full';
  onNewAnalysis?: () => void;
  onSaveClick?: () => void;
}

function KpiCard({ stat }: { stat: QuickStat }) {
  const Icon = stat.icon;
  return (
    <div className="bg-white rounded-xl border border-[#E5E5E5] p-5 hover:border-[#D4AF37]/40 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-200">
      <div className="flex items-start justify-between mb-2">
        <div className={`${stat.color} flex-shrink-0`}>
          <Icon className="w-4 h-4" strokeWidth={1.5} />
        </div>
        {stat.change && (
          <span className={`text-[10px] font-medium ${
            stat.trend === 'up' ? 'text-emerald-600' :
            stat.trend === 'down' ? 'text-red-500' :
            'text-[#737373]'
          }`}>
            {stat.change}
          </span>
        )}
      </div>
      <div className="mb-1">
        <span className="text-lg font-semibold text-[#1A1A1A]" style={{ letterSpacing: '-0.02em', fontFamily: stat.label === 'Cash' ? 'ui-monospace, monospace' : 'inherit' }}>
          {stat.value}
        </span>
      </div>
      <p className="text-[11px] text-[#737373] font-medium uppercase tracking-wider">
        {stat.label}
      </p>
    </div>
  );
}

export function DashboardHeader({ variant = 'full', onNewAnalysis, onSaveClick }: DashboardHeaderProps = {}) {
  const [showMoreKpis, setShowMoreKpis] = useState(false);
  const showHero = variant === 'hero';
  const showKpisOnly = variant === 'kpis-only';

  return (
    <div className="w-full">
      {/* Hero: barre de questions uniquement */}
      {showHero && (
        <div className="w-full">
          <HeroDecisionBar />
        </div>
      )}

      {/* KPIs uniquement (pour layout dashboard) */}
      {showKpisOnly && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            {quickStats.map((stat, index) => (
              <KpiCard key={index} stat={stat} />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowMoreKpis(!showMoreKpis)}
            className="flex items-center gap-1.5 text-[13px] font-medium text-[#737373] hover:text-[#1A1A1A] transition-colors mb-8"
            style={{ letterSpacing: '-0.01em' }}
          >
            {showMoreKpis ? (
              <>
                See fewer KPIs
                <ChevronUp className="w-3.5 h-3.5" strokeWidth={2} />
              </>
            ) : (
              <>
                See more KPIs
                <ChevronDown className="w-3.5 h-3.5" strokeWidth={2} />
              </>
            )}
          </button>
          {showMoreKpis && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 animate-slide-up">
              {extendedStats.map((stat, index) => (
                <KpiCard key={index} stat={stat} />
              ))}
            </div>
          )}
        </>
      )}

      {/* Full: KPIs + barre + suggestions */}
      {!showHero && !showKpisOnly && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {quickStats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <div
                  key={index}
                  className="bg-white rounded-xl border border-[#E5E5E5] p-5 hover:border-[#D4AF37]/40 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-200"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className={`${stat.color} flex-shrink-0`}>
                      <Icon className="w-4 h-4" strokeWidth={1.5} />
                    </div>
                    {stat.change && (
                      <span className={`text-[10px] font-medium ${
                        stat.trend === 'up' ? 'text-emerald-600' :
                        stat.trend === 'down' ? 'text-red-500' :
                        'text-[#737373]'
                      }`}>
                        {stat.change}
                      </span>
                    )}
                  </div>
                  <div className="mb-1">
                    <span className="text-lg font-semibold text-[#1A1A1A]" style={{ letterSpacing: '-0.02em', fontFamily: stat.label === 'Cash' ? 'ui-monospace, monospace' : 'inherit' }}>
                      {stat.value}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#737373] font-medium uppercase tracking-wider">
                    {stat.label}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="mb-8">
            <HeroDecisionBar />
            <div className="mt-4">
              <p
                className="text-[11px] font-medium uppercase tracking-wider text-[#737373] mb-3"
                style={{ letterSpacing: '0.04em' }}
              >
                Suggestions basées sur vos données
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded-xl px-4 py-2.5 bg-white border border-[#E5E5E5] hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/5 text-[13px] font-medium text-[#1A1A1A] transition-all duration-200"
                  style={{ letterSpacing: '-0.01em' }}
                >
                  Optimiser le stock <span className="text-emerald-600 font-semibold">+15k€</span>
                </button>
                <button
                  className="rounded-xl px-4 py-2.5 bg-white border border-[#E5E5E5] hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/5 text-[13px] font-medium text-[#1A1A1A] transition-all duration-200"
                  style={{ letterSpacing: '-0.01em' }}
                >
                  Analyser les délais clients
                </button>
                <button
                  className="rounded-xl px-4 py-2.5 bg-white border border-[#E5E5E5] hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/5 text-[13px] font-medium text-[#1A1A1A] transition-all duration-200"
                  style={{ letterSpacing: '-0.01em' }}
                >
                  Projeter la trésorerie T1
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

