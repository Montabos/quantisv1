/**
 * Analyseur BFR/Trésorerie (MVP)
 * Analyse complète du besoin en fonds de roulement
 */

import { CashFlowParameters, FinancialData, CashFlowAnalysis } from '@/types/analysis-types';

/**
 * Analyse complète du BFR
 */
export function analyzeCashFlow(
  parameters: CashFlowParameters,
  financialData?: FinancialData
): CashFlowAnalysis {
  // Calculer BFR actuel depuis les données financières (valeurs par défaut si absentes)
  const receivables = financialData?.agedReceivables?.total ?? 380000;
  const payables = financialData?.agedPayables?.total ?? 290000;
  const stock = financialData?.balance?.totalAssets
    ? (financialData.balance.totalAssets * 0.1) // Estimation: 10% de l'actif
    : 320000;
  
  const currentBFR = receivables + stock - payables;
  
  // Calculer BFR projeté si délais modifiés
  const annualRevenue = financialData?.incomeStatement?.annualRevenue || 3500000;
  const monthlyRevenue = annualRevenue / 12;
  
  const targetClientDelay = parameters.clientDelay || financialData?.agedReceivables?.averageDelay || 45;
  const targetSupplierDelay = parameters.supplierDelay || financialData?.agedPayables?.averageDelay || 30;
  
  const projectedReceivables = (annualRevenue * targetClientDelay) / 365;
  // Estimate purchases as 60% of revenue if not available
  const purchases = annualRevenue * 0.6;
  const projectedPayables = (purchases * targetSupplierDelay) / 365;
  const projectedBFR = projectedReceivables + stock - projectedPayables;
  
  // Potentiel d'optimisation
  const optimizationPotential = currentBFR - projectedBFR;
  
  // Évolution mensuelle (simplifiée)
  const bfrEvolution = Array(12).fill(currentBFR).map((_, i) => {
    const progress = i / 11;
    return currentBFR - (optimizationPotential * progress);
  });
  
  // Recommandations
  const recommendations: string[] = [];
  const currentClientDelay = financialData?.agedReceivables?.averageDelay || 45;
  const currentSupplierDelay = financialData?.agedPayables?.averageDelay || 30;
  
  if (targetClientDelay < currentClientDelay) {
    recommendations.push(`Réduire les délais clients de ${currentClientDelay - targetClientDelay} jours`);
  }
  if (targetSupplierDelay > currentSupplierDelay) {
    recommendations.push(`Augmenter les délais fournisseurs de ${targetSupplierDelay - currentSupplierDelay} jours`);
  }
  if (optimizationPotential > 0) {
    recommendations.push(`Optimiser la rotation des stocks pour libérer ${(optimizationPotential / 1000).toFixed(0)}k€`);
  }
  
  return {
    currentBFR,
    projectedBFR,
    bfrEvolution,
    optimizationPotential,
    recommendations,
  };
}

