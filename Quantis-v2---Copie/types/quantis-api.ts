/**
 * Types pour l'API Quantis – Mapping & KPI
 * Réponse POST /map et POST /kpis
 */

/** Clés KPI renvoyées par l'API */
export type QuantisKPIKey =
  | 'ebitda'
  | 'working_capital_requirement'
  | 'wcr_days'
  | 'dso'
  | 'net_fixed_asset_ratio'
  | 'debt_repayment_capacity'
  | 'cash_flow_capacity'
  | 'current_ratio'
  | 'quick_ratio'
  | 'cash_ratio'
  | 'roe'
  | 'financial_leverage';

/** Valeurs KPI par période (default ou année) */
export type QuantisKPIPeriod = Record<QuantisKPIKey, number | null>;

/** Métadonnées de la réponse */
export interface QuantisMetadata {
  source_files: string[];
  mapping_date: string;
  overall_confidence_score: number;
  document_type: string;
  periods_detected: string[];
}

/** Résumé du mapping (optionnel) */
export interface QuantisMappingSummary {
  total_variables: number;
  mapped: number;
  unmapped: number;
  low_confidence: number;
  validation_errors: number;
}

/** Réponse POST /map */
export interface QuantisMapResponse {
  kpis: Record<string, QuantisKPIPeriod>;
  metadata: QuantisMetadata;
  data?: Record<string, unknown> | null;
  mapping_summary?: QuantisMappingSummary;
}

/** Réponse POST /kpis (sous-ensemble) */
export interface QuantisKPIsResponse {
  kpis: Record<string, QuantisKPIPeriod>;
  metadata: QuantisMetadata;
}
