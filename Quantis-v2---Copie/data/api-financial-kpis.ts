/**
 * Définitions des KPIs renvoyés par l'API Quantis (POST /map)
 * Alignées sur les clés JSON de l'API : ebitda, working_capital_requirement, etc.
 */

import type { QuantisKPIKey, QuantisKPIPeriod } from '@/types/quantis-api';

export type APIKPISection = 'creation_valeur' | 'investissement' | 'financement' | 'rentabilite';

export interface APIKPIDefinition {
  id: QuantisKPIKey;
  label: string;
  formula: string;
  interpretation: string;
  section: APIKPISection;
  format: 'percent' | 'currency' | 'days' | 'ratio' | 'number';
}

export const API_KPI_DEFINITIONS: APIKPIDefinition[] = [
  // Création de valeur
  {
    id: 'ebitda',
    label: 'EBITDA / EBE',
    formula: "EBE = Résultat d'exploitation + Dotations aux amortissements",
    interpretation:
      "Combien votre activité a-t-elle généré de cash avant impôts et frais financiers ?",
    section: 'creation_valeur',
    format: 'currency',
  },
  // Investissement
  {
    id: 'working_capital_requirement',
    label: 'BFR',
    formula: 'BFR = Stocks + Créances clients - Dettes fournisseurs',
    interpretation:
      'Quel montant de trésorerie est immobilisé en permanence pour faire tourner la boutique ?',
    section: 'investissement',
    format: 'currency',
  },
  {
    id: 'wcr_days',
    label: 'BFR en jours',
    formula: 'BFR en jours = (BFR / CA) × 365',
    interpretation: 'Combien de jours de CA votre trésorerie doit-elle financer ?',
    section: 'investissement',
    format: 'days',
  },
  {
    id: 'dso',
    label: 'DSO – délai clients',
    formula: 'DSO = (Créances clients / CA TTC) × 365',
    interpretation: 'Quel est le délai moyen réel de paiement de vos clients ?',
    section: 'investissement',
    format: 'days',
  },
  {
    id: 'net_fixed_asset_ratio',
    label: "Taux d'usure des immobilisations",
    formula: 'État matériel = (Actif immo net / Actif immo brut) × 100',
    interpretation:
      "Votre outil de travail est-il récent (proche de 100%) ou vieillissant (proche de 0%) ?",
    section: 'investissement',
    format: 'percent',
  },
  // Financement
  {
    id: 'debt_repayment_capacity',
    label: 'Capacité de remboursement',
    formula: 'Capacité remb. = Dettes financières nettes / EBE',
    interpretation:
      "Combien d'années de résultat opérationnel (EBE) faudrait-il pour rembourser toute la dette ?",
    section: 'financement',
    format: 'ratio',
  },
  {
    id: 'cash_flow_capacity',
    label: "Capacité d'autofinancement (CAF)",
    formula: 'CAF = Résultat net + Dotations aux amortissements',
    interpretation:
      'Quel surplus monétaire l\'entreprise a-t-elle généré pour investir ou rembourser ?',
    section: 'financement',
    format: 'currency',
  },
  {
    id: 'current_ratio',
    label: 'Current ratio',
    formula: 'Liquidité générale = Actif circulant / Passif court terme',
    interpretation: 'Vos actifs à court terme couvrent-ils vos dettes à court terme ?',
    section: 'financement',
    format: 'ratio',
  },
  {
    id: 'quick_ratio',
    label: 'Quick ratio',
    formula: 'Liquidité réduite = (Créances clients + Disponibilités) / Passif court terme',
    interpretation: 'Pouvez-vous payer vos dettes court terme sans vendre vos stocks ?',
    section: 'financement',
    format: 'ratio',
  },
  {
    id: 'cash_ratio',
    label: 'Cash ratio',
    formula: 'Liquidité immédiate = Disponibilités / Passif court terme',
    interpretation: 'Pouvez-vous payer vos dettes urgentes avec l\'argent disponible ?',
    section: 'financement',
    format: 'ratio',
  },
  // Rentabilité
  {
    id: 'roe',
    label: 'ROE',
    formula: 'ROE = (Résultat net / Capitaux propres) × 100',
    interpretation:
      'Quel est le taux de rentabilité de l\'argent que vous avez investi dans l\'entreprise ?',
    section: 'rentabilite',
    format: 'percent',
  },
  {
    id: 'financial_leverage',
    label: 'Levier financier',
    formula: 'Effet de levier = Dettes financières / Capitaux propres',
    interpretation:
      'Quelle est la part de la banque dans le financement par rapport à votre part ?',
    section: 'rentabilite',
    format: 'ratio',
  },
];

export const API_SECTION_LABELS: Record<APIKPISection, string> = {
  creation_valeur: 'Value creation',
  investissement: 'Investment',
  financement: 'Financing',
  rentabilite: 'Profitability',
};

/** Retourne la valeur d'un KPI depuis la réponse API (période "default" ou première dispo) */
export function getAPIKPIValue(
  periodData: QuantisKPIPeriod,
  key: QuantisKPIKey
): number | null {
  const val = periodData[key];
  return typeof val === 'number' && !Number.isNaN(val) ? val : null;
}

/** Formate une valeur selon le type du KPI (API) */
export function formatAPIKPIValue(
  raw: number,
  format: APIKPIDefinition['format']
): string {
  if (format === 'percent') return `${raw.toFixed(1)} %`;
  if (format === 'currency') return `${Math.round(raw).toLocaleString('fr-FR')} k€`;
  if (format === 'days') return `${Math.round(raw)} j`;
  if (format === 'ratio') return raw.toFixed(2);
  return raw.toLocaleString('fr-FR');
}

/** IDs des KPIs "vedettes" pour le hero (Bento) – alignés sur l'API */
export const API_HERO_KPI_IDS: QuantisKPIKey[] = [
  'ebitda',
  'working_capital_requirement',
  'wcr_days',
  'cash_flow_capacity',
];

/** IDs vedettes par section (1 par section) */
export const API_FEATURED_BY_SECTION: Record<APIKPISection, QuantisKPIKey> = {
  creation_valeur: 'ebitda',
  investissement: 'working_capital_requirement',
  financement: 'cash_flow_capacity',
  rentabilite: 'roe',
};

/** Short insights for featured KPIs */
export const API_FEATURED_INSIGHTS: Partial<Record<QuantisKPIKey, string>> = {
  ebitda: 'Operational profitability.',
  working_capital_requirement: 'Working capital.',
  wcr_days: 'WCR in days of revenue.',
  cash_flow_capacity: 'Cash generated by operations.',
  roe: 'Return on invested capital.',
  current_ratio: 'Short-term coverage.',
};
