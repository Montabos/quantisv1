/**
 * Data validators for extracted financial data.
 */

import type { VariableDef } from './config-loader';
import { getConfigLoader } from './config-loader';

export interface ValidationError {
  variable: string;
  error_type: string;
  message: string;
  value?: unknown;
}

function toDict(e: ValidationError): Record<string, unknown> {
  return {
    variable: e.variable,
    error_type: e.error_type,
    message: e.message,
    value: e.value,
  };
}

export function validateData(
  data: Record<string, unknown>,
  configLoader?: ReturnType<typeof getConfigLoader>
): ValidationError[] {
  const loader = configLoader ?? getConfigLoader();
  loader.load();
  const variables = loader.getAllVariables();
  const varsMap = new Map(variables.map((v) => [v.name, v]));
  const validationRules = loader.getValidationRules();
  const errors: ValidationError[] = [];

  for (const [varName, value] of Object.entries(data)) {
    if (value == null) continue;
    const varDef = varsMap.get(varName);
    if (!varDef) continue;

    const typeErr = validateType(varName, value, varDef);
    if (typeErr) errors.push(typeErr);

    const rangeErr = validateRange(varName, value, varDef);
    if (rangeErr) errors.push(rangeErr);
  }

  const balanceErr = validateBalanceSheetEquality(data, validationRules);
  if (balanceErr) errors.push(balanceErr);

  const calcErrors = validateCalculatedFields(data);
  errors.push(...calcErrors);

  return errors;
}

function validateType(varName: string, value: unknown, varDef: VariableDef): ValidationError | null {
  const expected = varDef.data_type ?? 'float';
  if (expected === 'float') {
    try {
      parseFloat(String(value));
    } catch {
      return {
        variable: varName,
        error_type: 'type_error',
        message: `Expected float, got ${typeof value}`,
        value,
      };
    }
  }
  return null;
}

function validateRange(varName: string, value: unknown, varDef: VariableDef): ValidationError | null {
  const validation = varDef.validation ?? {};
  const num = parseFloat(String(value));
  if (isNaN(num)) return null;

  if ('min' in validation && typeof validation.min === 'number' && num < validation.min) {
    return {
      variable: varName,
      error_type: 'range_error',
      message: `Value ${value} is below minimum ${validation.min}`,
      value,
    };
  }
  if ('max' in validation && typeof validation.max === 'number' && num > validation.max) {
    return {
      variable: varName,
      error_type: 'range_error',
      message: `Value ${value} is above maximum ${validation.max}`,
      value,
    };
  }
  if (validation.allow_negative === false && num < 0) {
    return {
      variable: varName,
      error_type: 'range_error',
      message: `Value ${value} is negative but should be non-negative`,
      value,
    };
  }
  return null;
}

function validateBalanceSheetEquality(
  data: Record<string, unknown>,
  rules: Record<string, unknown>
): ValidationError | null {
  const actif = data.actif_total_general_net;
  const passif = data.passif_total_general;
  if (actif == null || passif == null) return null;

  const actifVal = parseFloat(String(actif));
  const passifVal = parseFloat(String(passif));
  if (isNaN(actifVal) || isNaN(passifVal)) return null;

  const tolerance =
    (rules?.balance_sheet_equality as { tolerance?: number })?.tolerance ?? 0.01;
  const diff = Math.abs(actifVal - passifVal);
  if (diff > tolerance) {
    return {
      variable: 'balance_sheet_equality',
      error_type: 'balance_error',
      message: `Balance sheet imbalance: Actif (${actifVal}) != Passif (${passifVal}), difference: ${diff}`,
      value: { actif: actifVal, passif: passifVal, difference: diff },
    };
  }
  return null;
}

const CALCULATED_FIELDS: Record<string, string[]> = {
  actif_immo_total_net: [
    'actif_immo_fonds_commercial_net',
    'actif_immo_immobilisations_incorporelles_net',
    'actif_immo_immobilisations_corporelles_net',
    'actif_immo_immobilisations_financieres_net',
  ],
  actif_circ_total_net: [
    'actif_circ_stocks_net',
    'actif_circ_avances_acomptes_verses_net',
    'actif_circ_creances_clients_net',
    'actif_circ_autres_creances_net',
    'actif_circ_valeurs_mobilieres_net',
    'actif_circ_disponibilites_net',
    'actif_circ_charges_constatees_avance_net',
  ],
  passif_capitaux_propres_total: [
    'passif_capitaux_propres_capital',
    'passif_capitaux_propres_ecarts_reevaluation',
    'passif_capitaux_propres_reserve_legale',
    'passif_capitaux_propres_reserves_reglementees',
    'passif_capitaux_propres_autres_reserves',
    'passif_capitaux_propres_report_nouveau',
    'passif_capitaux_propres_resultat_exercice',
    'passif_capitaux_propres_provisions_reglementees',
  ],
  cdr_produits_exploitation_total: [
    'cdr_produits_ventes_marchandises',
    'cdr_produits_production_vendue',
    'cdr_produits_production_stockee',
    'cdr_produits_production_immobilisee',
    'cdr_produits_subventions_exploitation',
    'cdr_produits_autres_produits',
  ],
  cdr_charges_exploitation_total: [
    'cdr_charges_achats_marchandises',
    'cdr_charges_variation_stocks_marchandises',
    'cdr_charges_achats_matieres_premieres',
    'cdr_charges_variation_stocks_matieres',
    'cdr_charges_autres_charges_externes',
    'cdr_charges_impots_taxes',
    'cdr_charges_remunerations_personnel',
    'cdr_charges_charges_sociales',
    'cdr_charges_dotations_amortissements',
    'cdr_charges_dotations_provisions',
    'cdr_charges_autres_charges',
  ],
};

function validateCalculatedFields(data: Record<string, unknown>): ValidationError[] {
  const errors: ValidationError[] = [];
  const tolerance = 0.01;

  for (const [totalVar, components] of Object.entries(CALCULATED_FIELDS)) {
    const totalValue = data[totalVar];
    if (totalValue == null) continue;

    const componentValues = components
      .map((c) => data[c])
      .filter((v): v is number => v != null);
    if (componentValues.length === 0) continue;

    const totalVal = parseFloat(String(totalValue));
    const sumVal = componentValues.reduce((a, b) => a + parseFloat(String(b)), 0);
    const diff = Math.abs(totalVal - sumVal);
    if (diff > tolerance) {
      errors.push({
        variable: totalVar,
        error_type: 'calculated_field_error',
        message: `Total ${totalVar} (${totalVal}) doesn't match sum of components (${sumVal}), difference: ${diff}`,
        value: { total: totalVal, sum: sumVal, difference: diff },
      });
    }
  }
  return errors;
}

export function validationErrorsToDict(errors: ValidationError[]): Record<string, unknown>[] {
  return errors.map(toDict);
}
