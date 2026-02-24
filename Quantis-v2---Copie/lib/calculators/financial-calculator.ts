/**
 * Calculs financiers de base (génériques)
 * Fonctions utilitaires pour calculer coûts, impacts, ratios
 */

/**
 * Calcule le coût total chargé (salaire + charges sociales)
 */
export function calculateTotalCost(
  baseAmount: number,
  chargesPercent: number = 42
): number {
  return baseAmount * (1 + chargesPercent / 100);
}

/**
 * Calcule l'impact mensuel sur trésorerie
 */
export function calculateMonthlyImpact(
  annualCost: number,
  months: number = 12
): number {
  return annualCost / months;
}

/**
 * Calcule le point mort (CA supplémentaire requis)
 */
export function calculateBreakEven(
  additionalCost: number,
  grossMarginPercent: number
): number {
  if (grossMarginPercent === 0) return Infinity;
  return (additionalCost / grossMarginPercent) * 100;
}

/**
 * Calcule un ratio financier
 */
export function calculateRatio(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return numerator / denominator;
}

/**
 * Calcule un pourcentage
 */
export function calculatePercent(value: number, total: number): number {
  if (total === 0) return 0;
  return (value / total) * 100;
}

/**
 * Formate un montant en euros
 */
export function formatCurrency(amount: number, decimals: number = 0): string {
  if (amount >= 1000) {
    return `${(amount / 1000).toFixed(decimals)}k€`;
  }
  return `${amount.toFixed(decimals)}€`;
}

/**
 * Calcule la variation en pourcentage
 */
export function calculateVariation(current: number, previous: number): number {
  if (previous === 0) return 0;
  return ((current - previous) / previous) * 100;
}

/**
 * Calcule la moyenne d'un tableau de nombres
 */
export function calculateAverage(values: number[]): number {
  if (values.length === 0) return 0;
  const sum = values.reduce((acc, val) => acc + val, 0);
  return sum / values.length;
}

/**
 * Calcule le minimum d'un tableau
 */
export function calculateMin(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.min(...values);
}

/**
 * Calcule le maximum d'un tableau
 */
export function calculateMax(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.max(...values);
}

