/**
 * Calcul des KPIs (générique)
 * Calcule les indicateurs clés de performance pour les analyses
 */

import { KPIData } from '@/types/ui-schema';
import { calculateTotalCost, calculateMonthlyImpact, calculateBreakEven, formatCurrency } from './financial-calculator';

/**
 * Calcule les KPIs pour une analyse de recrutement
 */
export function calculateRecruitmentKPIs(
  salary: number,
  chargesPercent: number,
  grossMarginPercent: number,
  months: number = 12
): {
  totalCost: KPIData;
  treasuryImpact: KPIData;
  breakEven: KPIData;
} {
  const totalCostAnnual = calculateTotalCost(salary, chargesPercent);
  const monthlyImpact = -calculateMonthlyImpact(totalCostAnnual, months); // Négatif car c'est un coût
  const breakEvenPercent = calculateBreakEven(totalCostAnnual, grossMarginPercent / 100);

  return {
    totalCost: {
      label: 'Coût Total Chargé',
      value: formatCurrency(salary), // Affiche le salaire brut au lieu du coût total chargé
      subtitle: `Sur ${months} mois`,
      negative: false,
    },
    treasuryImpact: {
      label: 'Impact Trésorerie',
      value: formatCurrency(monthlyImpact),
      subtitle: 'Réduction moyenne',
      negative: true,
    },
    breakEven: {
      label: 'Point Mort',
      value: `+${breakEvenPercent.toFixed(1)}%`,
      subtitle: 'CA supplémentaire requis',
      negative: false,
    },
  };
}

/**
 * Calcule les KPIs pour une analyse d'investissement
 */
export function calculateInvestmentKPIs(
  amount: number,
  monthlyRevenue: number,
  monthlyCharges: number,
  duration: number
): {
  roi: KPIData;
  paybackPeriod: KPIData;
  monthlyDepreciation: KPIData;
} {
  const netMonthlyBenefit = monthlyRevenue - monthlyCharges;
  const totalBenefit = netMonthlyBenefit * duration;
  const roi = ((totalBenefit - amount) / amount) * 100;
  const paybackMonths = amount / netMonthlyBenefit;
  const monthlyDepreciation = amount / duration;

  return {
    roi: {
      label: 'ROI',
      value: `${roi.toFixed(1)}%`,
      subtitle: 'Retour sur investissement',
      negative: roi < 0,
    },
    paybackPeriod: {
      label: 'Période de récupération',
      value: `${Math.ceil(paybackMonths)} mois`,
      subtitle: 'Temps pour récupérer l\'investissement',
      negative: false,
    },
    monthlyDepreciation: {
      label: 'Amortissement mensuel',
      value: formatCurrency(monthlyDepreciation),
      subtitle: `Sur ${duration} mois`,
      negative: false,
    },
  };
}

/**
 * Calcule les KPIs pour une analyse de prix
 */
export function calculatePricingKPIs(
  currentPrice: number,
  newPrice: number,
  volume: number,
  costPrice: number
): {
  revenueImpact: KPIData;
  marginImpact: KPIData;
  netResultImpact: KPIData;
} {
  const currentRevenue = currentPrice * volume;
  const newRevenue = newPrice * volume;
  const revenueImpact = newRevenue - currentRevenue;

  const currentMargin = (currentPrice - costPrice) * volume;
  const newMargin = (newPrice - costPrice) * volume;
  const marginImpact = newMargin - currentMargin;

  return {
    revenueImpact: {
      label: 'Impact CA',
      value: formatCurrency(revenueImpact),
      subtitle: 'Variation du chiffre d\'affaires',
      negative: revenueImpact < 0,
    },
    marginImpact: {
      label: 'Impact Marge',
      value: formatCurrency(marginImpact),
      subtitle: 'Variation de la marge brute',
      negative: marginImpact < 0,
    },
    netResultImpact: {
      label: 'Impact Résultat Net',
      value: formatCurrency(marginImpact), // Simplifié: marge = résultat net
      subtitle: 'Variation du résultat net',
      negative: marginImpact < 0,
    },
  };
}

