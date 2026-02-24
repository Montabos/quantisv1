/**
 * KPI calculator for mapped financial data (CERFA 2033).
 */

function getValue(data: Record<string, unknown>, key: string): number | null {
  const val = data[key];
  if (val == null) return null;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/\u202f/g, '').replace(/\s/g, '').replace(',', '.');
    const n = parseFloat(cleaned);
    return isNaN(n) ? null : n;
  }
  return null;
}

function requireAll(
  data: Record<string, unknown>,
  keys: string[]
): { ok: boolean; missing: string[]; values: Record<string, number> } {
  const missing: string[] = [];
  const values: Record<string, number> = {};
  for (const k of keys) {
    const v = getValue(data, k);
    if (v == null) missing.push(k);
    else values[k] = v;
  }
  return { ok: missing.length === 0, missing, values };
}

export function kpiEbitda(data: Record<string, unknown>): number | null {
  const { ok, values } = requireAll(data, [
    'cdr_resultat_exploitation',
    'cdr_charges_dotations_amortissements',
  ]);
  if (!ok) return null;
  return values.cdr_resultat_exploitation + values.cdr_charges_dotations_amortissements;
}

export function kpiWorkingCapitalRequirement(data: Record<string, unknown>): number | null {
  const { ok, values } = requireAll(data, [
    'actif_circ_stocks_net',
    'actif_circ_creances_clients_net',
    'passif_dettes_fournisseurs',
  ]);
  if (!ok) return null;
  return (
    values.actif_circ_stocks_net +
    values.actif_circ_creances_clients_net -
    values.passif_dettes_fournisseurs
  );
}

export function kpiWcrDays(data: Record<string, unknown>, wcr?: number | null): number | null {
  const revenue = getValue(data, 'cdr_produits_exploitation_total');
  if (revenue == null || revenue === 0) return null;
  const w = wcr ?? kpiWorkingCapitalRequirement(data);
  if (w == null) return null;
  return (w / revenue) * 365;
}

export function kpiDso(data: Record<string, unknown>): number | null {
  const { ok, values } = requireAll(data, [
    'actif_circ_creances_clients_net',
    'cdr_produits_exploitation_total',
  ]);
  if (!ok || values.cdr_produits_exploitation_total === 0) return null;
  return (values.actif_circ_creances_clients_net / values.cdr_produits_exploitation_total) * 365;
}

export function kpiNetFixedAssetRatio(data: Record<string, unknown>): number | null {
  const { ok, values } = requireAll(data, [
    'actif_immo_total_net',
    'actif_immo_total_brut',
  ]);
  if (!ok || values.actif_immo_total_brut === 0) return null;
  return (values.actif_immo_total_net / values.actif_immo_total_brut) * 100;
}

export function kpiDebtRepaymentCapacity(
  data: Record<string, unknown>,
  ebitda?: number | null
): number | null {
  const e = ebitda ?? kpiEbitda(data);
  if (e == null || e === 0) return null;
  const { ok, values } = requireAll(data, [
    'passif_dettes_emprunts',
    'actif_circ_disponibilites_net',
  ]);
  if (!ok) return null;
  const netDebt = values.passif_dettes_emprunts - values.actif_circ_disponibilites_net;
  return netDebt / e;
}

export function kpiCashFlowCapacity(data: Record<string, unknown>): number | null {
  const { ok, values } = requireAll(data, [
    'cdr_resultat_net',
    'cdr_charges_dotations_amortissements',
  ]);
  if (!ok) return null;
  return values.cdr_resultat_net + values.cdr_charges_dotations_amortissements;
}

export function kpiCurrentRatio(data: Record<string, unknown>): number | null {
  const { ok, values } = requireAll(data, [
    'actif_circ_total_net',
    'passif_dettes_total',
  ]);
  if (!ok || values.passif_dettes_total === 0) return null;
  return values.actif_circ_total_net / values.passif_dettes_total;
}

export function kpiQuickRatio(data: Record<string, unknown>): number | null {
  const { ok, values } = requireAll(data, [
    'actif_circ_creances_clients_net',
    'actif_circ_disponibilites_net',
    'passif_dettes_total',
  ]);
  if (!ok || values.passif_dettes_total === 0) return null;
  return (
    (values.actif_circ_creances_clients_net + values.actif_circ_disponibilites_net) /
    values.passif_dettes_total
  );
}

export function kpiCashRatio(data: Record<string, unknown>): number | null {
  const { ok, values } = requireAll(data, [
    'actif_circ_disponibilites_net',
    'passif_dettes_total',
  ]);
  if (!ok || values.passif_dettes_total === 0) return null;
  return values.actif_circ_disponibilites_net / values.passif_dettes_total;
}

export function kpiRoe(data: Record<string, unknown>): number | null {
  const { ok, values } = requireAll(data, [
    'cdr_resultat_net',
    'passif_capitaux_propres_total',
  ]);
  if (!ok || values.passif_capitaux_propres_total === 0) return null;
  return (values.cdr_resultat_net / values.passif_capitaux_propres_total) * 100;
}

export function kpiFinancialLeverage(data: Record<string, unknown>): number | null {
  const { ok, values } = requireAll(data, [
    'passif_dettes_emprunts',
    'passif_capitaux_propres_total',
  ]);
  if (!ok || values.passif_capitaux_propres_total === 0) return null;
  return values.passif_dettes_emprunts / values.passif_capitaux_propres_total;
}

export function computeAll(data: Record<string, unknown>): Record<string, number | null> {
  const ebitda = kpiEbitda(data);
  const wcr = kpiWorkingCapitalRequirement(data);
  return {
    ebitda: ebitda ?? null,
    working_capital_requirement: wcr ?? null,
    wcr_days: kpiWcrDays(data, wcr) ?? null,
    dso: kpiDso(data) ?? null,
    net_fixed_asset_ratio: kpiNetFixedAssetRatio(data) ?? null,
    debt_repayment_capacity: kpiDebtRepaymentCapacity(data, ebitda) ?? null,
    cash_flow_capacity: kpiCashFlowCapacity(data) ?? null,
    current_ratio: kpiCurrentRatio(data) ?? null,
    quick_ratio: kpiQuickRatio(data) ?? null,
    cash_ratio: kpiCashRatio(data) ?? null,
    roe: kpiRoe(data) ?? null,
    financial_leverage: kpiFinancialLeverage(data) ?? null,
  };
}

function isMultiPeriod(data: Record<string, unknown>): boolean {
  if (!data || typeof data !== 'object') return false;
  return Object.values(data).every((v) => typeof v === 'object' && v !== null && !Array.isArray(v));
}

export function computeAllMultiPeriod(
  data: Record<string, unknown> | Record<string, Record<string, unknown>>
): Record<string, Record<string, number | null>> {
  if (!data || Object.keys(data).length === 0) return {};
  if (isMultiPeriod(data as Record<string, Record<string, unknown>>)) {
    const out: Record<string, Record<string, number | null>> = {};
    for (const [period, periodData] of Object.entries(data)) {
      if (periodData && typeof periodData === 'object' && !Array.isArray(periodData)) {
        out[period] = computeAll(periodData as Record<string, unknown>);
      }
    }
    return out;
  }
  return { default: computeAll(data as Record<string, unknown>) };
}
