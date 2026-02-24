/**
 * Analyseur d'investissement (MVP)
 * Analyse complète de l'impact d'un investissement
 */

import { InvestmentParameters, FinancialData, InvestmentAnalysis } from '@/types/analysis-types';
import { getInitialTreasury } from '../calculators/treasury-projector';
import { projectTreasury } from '../calculators/treasury-projector';

/**
 * Analyse complète d'un investissement
 */
export function analyzeInvestment(
  parameters: InvestmentParameters,
  financialData?: FinancialData
): InvestmentAnalysis {
  const amount = parameters.amount || 0;
  const duration = parameters.duration || 60; // Mois
  const monthlyRevenue = parameters.impactOnRevenue || 0;
  const monthlyCharges = parameters.impactOnCharges || 0;
  
  // Calculer ROI
  const totalBenefit = (monthlyRevenue - monthlyCharges) * duration;
  const roi = amount > 0 ? ((totalBenefit - amount) / amount) * 100 : 0;
  
  // Période de récupération
  const netMonthlyBenefit = monthlyRevenue - monthlyCharges;
  const paybackPeriod = netMonthlyBenefit > 0 ? amount / netMonthlyBenefit : Infinity;
  
  // Amortissement mensuel
  const monthlyDepreciation = amount / duration;
  
  // Impact trésorerie
  const initialTreasury = getInitialTreasury(financialData) || 50000;
  const monthlyImpact = -monthlyDepreciation + netMonthlyBenefit;
  const treasuryImpact = projectTreasury(
    initialTreasury,
    monthlyImpact,
    Math.min(duration, 12)
  );
  
  return {
    roi,
    paybackPeriod: Math.ceil(paybackPeriod),
    monthlyDepreciation,
    treasuryImpact,
  };
}

