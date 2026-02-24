'use client';

import { useState } from 'react';
import { Info, TrendingUp, Droplets, Wallet, BarChart3 } from 'lucide-react';
import {
  KPI_DEFINITIONS,
  SECTION_LABELS,
  DEFAULT_FINANCIAL_DATA,
  getKPIValue,
  KPIDefinition,
} from '@/data/default-financial-kpis';
import type { DashboardFinancialData } from '@/data/default-financial-kpis';
import {
  API_KPI_DEFINITIONS,
  API_SECTION_LABELS,
  getAPIKPIValue,
  formatAPIKPIValue as formatAPIValue,
  API_FEATURED_BY_SECTION,
  API_FEATURED_INSIGHTS,
} from '@/data/api-financial-kpis';
import type { APIKPIDefinition } from '@/data/api-financial-kpis';
import type { QuantisMapResponse, QuantisKPIPeriod, QuantisKPIKey } from '@/types/quantis-api';

function computeHealthScore(data: DashboardFinancialData): { score: number; label: string } {
  const ebe = data.resultat_exploitation + data.dotations_amortissements;
  const roe = data.capitaux_propres > 0 ? (data.resultat_net / data.capitaux_propres) * 100 : 0;
  const liquidite = data.passif_court_terme > 0 ? data.actif_circulant / data.passif_court_terme : 0;
  const capaciteRemb = ebe > 0 ? Math.min(data.dettes_financieres_nettes / ebe, 99) : 99;
  const tcam =
    data.ca_debut > 0 && data.n > 0
      ? (Math.pow(data.ca_fin / data.ca_debut, 1 / data.n) - 1) * 100
      : 0;

  const sRoe = Math.min((roe / 30) * 25, 25);
  const sLiq = Math.min((liquidite / 2) * 25, 25);
  const sDette = capaciteRemb <= 99 ? Math.max(0, 25 - capaciteRemb * 0.25) : 0;
  const sCroissance = Math.min(Math.max(((tcam + 5) / 15) * 25, 0), 25);
  const score = Math.round(Math.min(sRoe + sLiq + sDette + sCroissance, 100));

  const label =
    score >= 75 ? 'Solid' : score >= 60 ? 'Good' : score >= 40 ? 'Watch' : 'Fragile';
  return { score, label };
}

function getGaugeColor(score: number): string {
  if (score >= 75) return '#16a34a';
  if (score >= 60) return '#ca8a04';
  if (score >= 40) return '#ea580c';
  return '#dc2626';
}

/** Health score à partir des KPI API (roe, current_ratio, debt_repayment_capacity, ebitda) */
function computeHealthScoreFromAPI(periodData: QuantisKPIPeriod): { score: number; label: string } {
  const roe = getAPIKPIValue(periodData, 'roe') ?? 0;
  const currentRatio = getAPIKPIValue(periodData, 'current_ratio') ?? 0;
  const debtRepayment = getAPIKPIValue(periodData, 'debt_repayment_capacity') ?? 99;
  const ebitda = getAPIKPIValue(periodData, 'ebitda') ?? 0;

  const sRoe = Math.min((roe / 30) * 25, 25);
  const sLiq = Math.min((currentRatio / 2) * 25, 25);
  const sDette = debtRepayment <= 99 ? Math.max(0, 25 - debtRepayment * 0.25) : 0;
  const sEbitda = ebitda > 0 ? Math.min(25, 25) : 0;
  const score = Math.round(Math.min(sRoe + sLiq + sDette + sEbitda, 100));

  const label =
    score >= 75 ? 'Solid' : score >= 60 ? 'Good' : score >= 40 ? 'Watch' : 'Fragile';
  return { score, label };
}

const SECTION_INTRO_API: Record<string, string> = {
  creation_valeur: 'Growth and profitability of the business.',
  investissement: 'Working capital and operating cycles.',
  financement: 'Repayment capacity and liquidity.',
  rentabilite: 'Capital and economic tool performance.',
};

function HealthScoreGauge({ score, label }: { score: number; label: string }) {
  const size = 128;
  const cx = 64;
  const r = 58;
  const circumference = 2 * Math.PI * r;
  const color = getGaugeColor(score);

  return (
    <>
      <div className="relative w-32 h-32 shrink-0">
        <svg width={size} height={size} className="-rotate-90 w-32 h-32" aria-hidden>
          <circle cx={cx} cy={cx} r={r} fill="none" stroke="#F5F5F5" strokeWidth={4} />
          <circle
            cx={cx}
            cy={cx}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray={`${(score / 100) * circumference} ${circumference}`}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="text-3xl font-semibold tabular-nums"
            style={{ color, letterSpacing: '-0.03em', fontFamily: 'ui-monospace, monospace' }}
          >
            {score}
          </span>
        </div>
      </div>
      <p
        className="mt-6 text-xs font-medium"
        style={{ color: getGaugeColor(score), letterSpacing: '-0.01em' }}
      >
        {label}
      </p>
    </>
  );
}

function formatValue(
  raw: number,
  format?: KPIDefinition['format']
): string {
  if (format === 'percent') return `${raw.toFixed(1)} %`;
  if (format === 'currency') return `${Math.round(raw).toLocaleString('fr-FR')} k€`;
  if (format === 'days') return `${Math.round(raw)} j`;
  if (format === 'years') return raw >= 99 ? '> 99 ans' : `${raw.toFixed(1)} an${raw >= 2 ? 's' : ''}`;
  if (format === 'ratio') return raw.toFixed(2);
  return raw.toLocaleString('fr-FR');
}

const SECTION_INTRO: Record<string, string> = {
  creation_valeur: 'Growth and profitability of the business.',
  investissement: 'Working capital and operating cycles.',
  financement: 'Repayment capacity and liquidity.',
  rentabilite: 'Capital and economic tool performance.',
};

/** KPIs mis en avant avec insight (id → phrase courte) */
const FEATURED_INSIGHTS: Record<string, string> = {
  ebe: 'Solid operational profitability.',
  tcam: 'Sustained growth over the period.',
  bfr: 'Working capital under control.',
  ete: 'Cash generated by operations.',
  roe: 'Return on invested capital.',
  liquidite_generale: 'Short-term coverage assured.',
};

function KPICard({
  def,
  value,
  variant = 'default',
  insight,
}: {
  def: KPIDefinition;
  value: number | { value: number; valueB?: number };
  variant?: 'default' | 'feature' | 'compact';
  insight?: string;
}) {
  const [showTooltip, setShowTooltip] = useState(false);
  const isCompare = typeof value === 'object' && 'valueB' in value;
  const numValue = typeof value === 'object' ? value.value : value;
  const numValueB = typeof value === 'object' ? value.valueB : undefined;
  const interpretation = def.interpretationCompare ?? def.interpretation;

  const isFeature = variant === 'feature';

  return (
    <div
      className={`group relative flex min-h-[280px] h-full cursor-pointer flex-col items-center justify-center rounded-lg border border-[#E5E5E5] bg-white p-6 transition-all duration-200 hover:border-[#D4AF37]/30 hover:shadow-sm ${
        isFeature ? 'border-l-[3px] border-l-[#D4AF37]' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => setShowTooltip(!showTooltip)}
        onBlur={() => setShowTooltip(false)}
        className="absolute right-3 top-3 rounded p-1 text-[#a3a3a3] opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 focus:outline-none hover:text-[#1A1A1A]"
        aria-label="Interpretation"
      >
        <Info className="h-3.5 w-3.5" strokeWidth={1.5} />
      </button>
      {showTooltip && (
        <div
          className="absolute right-3 top-12 z-10 w-72 rounded-lg border border-[#E5E5E5] bg-white p-3 text-[11px] text-[#1A1A1A] shadow-[0_4px_12px_rgba(0,0,0,0.08)]"
          style={{ letterSpacing: '-0.01em' }}
        >
          <p className="mb-2 font-medium text-[#737373]">{def.formula}</p>
          {interpretation}
        </div>
      )}

      <h3 className="mb-6 text-center text-[11px] font-medium uppercase tracking-wider text-[#737373]" style={{ letterSpacing: '0.04em' }}>
        {def.label}
      </h3>

      <div className="flex flex-col items-center text-center">
        {isCompare && numValueB !== undefined ? (
          <div className="flex flex-wrap items-baseline justify-center gap-1.5">
            <span className="text-2xl font-semibold tabular-nums text-[#1A1A1A]" style={{ letterSpacing: '-0.03em', fontFamily: 'ui-monospace, monospace' }}>
              {formatValue(numValue, 'days')}
            </span>
            <span className="text-[13px] text-[#a3a3a3]">/</span>
            <span className="text-2xl font-semibold tabular-nums text-[#1A1A1A]" style={{ letterSpacing: '-0.03em', fontFamily: 'ui-monospace, monospace' }}>
              {formatValue(numValueB, 'days')}
            </span>
            <span className="ml-1 text-[11px] text-[#a3a3a3]">
              {numValue > numValueB ? 'Clients after suppliers' : 'Clients before suppliers'}
            </span>
          </div>
        ) : (
          <span
            className={`tabular-nums text-[#1A1A1A] ${isFeature ? 'text-2xl font-semibold md:text-3xl' : 'text-2xl font-semibold'}`}
            style={{ letterSpacing: '-0.03em', fontFamily: 'ui-monospace, monospace' }}
          >
            {formatValue(numValue, def.format)}
          </span>
        )}
      </div>

      {insight && (
        <p className="mt-6 text-center text-xs font-medium text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
          {insight}
        </p>
      )}
    </div>
  );
}

/** Carte KPI pour les données API (valeur unique, peut être null) */
function APIKPICard({
  def,
  value,
  variant = 'default',
  insight,
}: {
  def: APIKPIDefinition;
  value: number | null;
  variant?: 'default' | 'feature' | 'compact';
  insight?: string;
}) {
  const [showTooltip, setShowTooltip] = useState(false);
  const isFeature = variant === 'feature';
  const displayValue =
    value !== null ? formatAPIValue(value, def.format) : '—';

  return (
    <div
      className={`group relative flex min-h-[280px] h-full cursor-pointer flex-col items-center justify-center rounded-lg border border-[#E5E5E5] bg-white p-6 transition-all duration-200 hover:border-[#D4AF37]/30 hover:shadow-sm ${
        isFeature ? 'border-l-[3px] border-l-[#D4AF37]' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => setShowTooltip(!showTooltip)}
        onBlur={() => setShowTooltip(false)}
        className="absolute right-3 top-3 rounded p-1 text-[#a3a3a3] opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 focus:outline-none hover:text-[#1A1A1A]"
        aria-label="Interpretation"
      >
        <Info className="h-3.5 w-3.5" strokeWidth={1.5} />
      </button>
      {showTooltip && (
        <div
          className="absolute right-3 top-12 z-10 w-72 rounded-lg border border-[#E5E5E5] bg-white p-3 text-[11px] text-[#1A1A1A] shadow-[0_4px_12px_rgba(0,0,0,0.08)]"
          style={{ letterSpacing: '-0.01em' }}
        >
          <p className="mb-2 font-medium text-[#737373]">{def.formula}</p>
          {def.interpretation}
        </div>
      )}

      <h3 className="mb-6 text-center text-[11px] font-medium uppercase tracking-wider text-[#737373]" style={{ letterSpacing: '0.04em' }}>
        {def.label}
      </h3>

      <span
        className={`tabular-nums text-[#1A1A1A] ${isFeature ? 'text-2xl font-semibold md:text-3xl' : 'text-2xl font-semibold'}`}
        style={{ letterSpacing: '-0.03em', fontFamily: 'ui-monospace, monospace' }}
      >
        {displayValue}
      </span>

      {insight && (
        <p className="mt-6 text-center text-xs font-medium text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
          {insight}
        </p>
      )}
    </div>
  );
}

/** Carte “chiffre clé” pour la Bento (icône + valeur + label) */
function HeroMetricCard({
  icon: Icon,
  value,
  label,
}: {
  icon: React.ElementType;
  value: string;
  label: string;
}) {
  return (
    <div className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-lg border border-[#E5E5E5] bg-white p-6 transition-all duration-200 hover:border-[#D4AF37]/30 hover:shadow-sm h-full">
      <div className="mb-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">
        <Icon className="h-5 w-5 text-[#737373]" strokeWidth={1.5} />
      </div>
      <p className="text-2xl font-semibold tabular-nums text-[#1A1A1A]" style={{ letterSpacing: '-0.03em' }}>
        {value}
      </p>
      <p className="mt-2 text-[11px] font-medium uppercase tracking-wider text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
        {label}
      </p>
    </div>
  );
}

const DEMO_HERO_CARDS = [
  { icon: TrendingUp, id: 'tcam', label: 'Growth (CAGR)' },
  { icon: BarChart3, id: 'ebe', label: 'EBE' },
  { icon: Droplets, id: 'bfr', label: 'BFR' },
  { icon: Wallet, id: 'ete', label: 'Cash generated (OCF)' },
];

const API_HERO_CARDS: { icon: typeof BarChart3; id: QuantisKPIKey; label: string }[] = [
  { icon: BarChart3, id: 'ebitda', label: 'EBITDA / EBE' },
  { icon: Droplets, id: 'working_capital_requirement', label: 'BFR' },
  { icon: TrendingUp, id: 'wcr_days', label: 'BFR (jours)' },
  { icon: Wallet, id: 'cash_flow_capacity', label: 'CAF' },
];

export function KPIDashboard({ apiResult = null }: { apiResult?: QuantisMapResponse | null }) {
  const periodData: QuantisKPIPeriod | null = apiResult
    ? (apiResult.kpis['default'] ?? apiResult.kpis[Object.keys(apiResult.kpis)[0]] ?? null)
    : null;

  if (apiResult && periodData) {
    const apiSections = (['creation_valeur', 'investissement', 'financement', 'rentabilite'] as const).map(
      (section) => ({
        id: section,
        label: API_SECTION_LABELS[section],
        intro: SECTION_INTRO_API[section],
        kpis: API_KPI_DEFINITIONS.filter((k) => k.section === section),
      })
    );
    const apiHealth = computeHealthScoreFromAPI(periodData);

    return (
      <div className="min-h-full bg-[#FAFAFA]">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <header className="mb-10">
            <h1 className="text-2xl font-semibold text-[#1A1A1A] md:text-3xl" style={{ letterSpacing: '-0.03em' }}>
              Dashboard
            </h1>
            <p className="mt-1 text-[13px] text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
              Financial summary · {apiResult.metadata.source_files?.join(', ') || 'Analyzed files'}
            </p>
            <div className="mt-4 h-px w-12 bg-[#D4AF37]" />
          </header>

          <section className="mb-12 grid grid-cols-1 gap-4 md:grid-cols-3 md:grid-rows-2">
            <div className="flex min-h-[280px] cursor-pointer flex-col items-center justify-center rounded-lg border border-[#E5E5E5] bg-white p-6 transition-all duration-200 hover:border-[#D4AF37]/30 hover:shadow-sm md:row-span-2 md:h-full">
              <h3 className="mb-8 text-[11px] font-medium uppercase tracking-wider text-[#737373]" style={{ letterSpacing: '0.04em' }}>
                Health score
              </h3>
              <HealthScoreGauge score={apiHealth.score} label={apiHealth.label} />
            </div>
            <div className="grid h-full grid-cols-2 gap-4 md:col-span-2 md:row-span-2 md:grid-cols-2">
              {API_HERO_CARDS.map((card) => {
                const def = API_KPI_DEFINITIONS.find((d) => d.id === card.id)!;
                const val = getAPIKPIValue(periodData, card.id);
                return (
                  <HeroMetricCard
                    key={card.id}
                    icon={card.icon}
                    value={val !== null ? formatAPIValue(val, def.format) : '—'}
                    label={card.label}
                  />
                );
              })}
            </div>
          </section>

          <div className="space-y-12">
            {apiSections.map((section) => {
              const featuredId = API_FEATURED_BY_SECTION[section.id];
              const featuredDef = section.kpis.find((k) => k.id === featuredId) ?? null;
              const restKpis = featuredDef ? section.kpis.filter((k) => k.id !== featuredId) : section.kpis;

              return (
                <section key={section.id}>
                  <div className="mb-4">
                    <h2 className="text-[11px] font-medium uppercase tracking-wider text-[#737373]" style={{ letterSpacing: '0.04em' }}>
                      {section.label}
                    </h2>
                    <p className="mt-1 text-[13px] text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
                      {section.intro}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {featuredDef && (
                      <div className="sm:col-span-2 lg:col-span-1">
                        <APIKPICard
                          def={featuredDef}
                          value={getAPIKPIValue(periodData, featuredDef.id)}
                          variant="feature"
                          insight={API_FEATURED_INSIGHTS[featuredDef.id]}
                        />
                      </div>
                    )}
                    {restKpis.map((def) => (
                      <APIKPICard key={def.id} def={def} value={getAPIKPIValue(periodData, def.id)} variant="compact" />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const data = DEFAULT_FINANCIAL_DATA;
  const sections = (['creation_valeur', 'investissement', 'financement', 'rentabilite'] as const).map(
    (section) => ({
      id: section,
      label: SECTION_LABELS[section],
      intro: SECTION_INTRO[section],
      kpis: KPI_DEFINITIONS.filter((k) => k.section === section),
    })
  );

  const health = computeHealthScore(data);

  /** IDs des KPIs “vedettes” par section (1 par section) */
  const featuredIds: Record<string, string> = {
    creation_valeur: 'ebe',
    investissement: 'bfr',
    financement: 'ete',
    rentabilite: 'roe',
  };

  return (
    <div className="min-h-full bg-[#FAFAFA]">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <header className="mb-10">
          <h1
            className="text-2xl font-semibold text-[#1A1A1A] md:text-3xl"
            style={{ letterSpacing: '-0.03em' }}
          >
            Tableau de bord
          </h1>
          <p className="mt-1 text-[13px] text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
            Company financial summary
          </p>
          <div className="mt-4 h-px w-12 bg-[#D4AF37]" />
        </header>

        {/* Bento : Health + 4 chiffres clés */}
        <section className="mb-12 grid grid-cols-1 gap-4 md:grid-cols-3 md:grid-rows-2">
          <div className="flex min-h-[280px] cursor-pointer flex-col items-center justify-center rounded-lg border border-[#E5E5E5] bg-white p-6 transition-all duration-200 hover:border-[#D4AF37]/30 hover:shadow-sm md:row-span-2 md:h-full">
            <h3 className="mb-8 text-[11px] font-medium uppercase tracking-wider text-[#737373]" style={{ letterSpacing: '0.04em' }}>
              Health score
            </h3>
            <HealthScoreGauge score={health.score} label={health.label} />
          </div>
          <div className="grid h-full grid-cols-2 gap-4 md:col-span-2 md:row-span-2 md:grid-cols-2">
            {DEMO_HERO_CARDS.map((card) => {
              const def = KPI_DEFINITIONS.find((d) => d.id === card.id)!;
              const val = getKPIValue(def, data);
              const numVal = typeof val === 'object' ? (val as { value: number }).value : (val as number);
              return (
                <HeroMetricCard
                  key={card.id}
                  icon={card.icon}
                  value={formatValue(numVal, def.format)}
                  label={card.label}
                />
              );
            })}
          </div>
        </section>

        {/* Sections avec 1 carte vedette + grille */}
        <div className="space-y-12">
          {sections.map((section) => {
            const featuredId = featuredIds[section.id];
            const featuredDef = featuredId ? section.kpis.find((k) => k.id === featuredId) : null;
            const restKpis = featuredDef
              ? section.kpis.filter((k) => k.id !== featuredId)
              : section.kpis;

            return (
              <section key={section.id}>
                <div className="mb-4">
                  <h2
                    className="text-[11px] font-medium uppercase tracking-wider text-[#737373]"
                    style={{ letterSpacing: '0.04em' }}
                  >
                    {section.label}
                  </h2>
                  <p className="mt-1 text-[13px] text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
                    {section.intro}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {featuredDef && (
                    <div className="sm:col-span-2 lg:col-span-1">
                      <KPICard
                        def={featuredDef}
                        value={getKPIValue(featuredDef, data)}
                        variant="feature"
                        insight={FEATURED_INSIGHTS[featuredDef.id]}
                      />
                    </div>
                  )}
                  {restKpis.map((def) => (
                    <KPICard
                      key={def.id}
                      def={def}
                      value={getKPIValue(def, data)}
                      variant="compact"
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
