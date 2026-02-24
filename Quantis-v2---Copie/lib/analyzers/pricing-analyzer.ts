/**
 * Analyseur de prix/tarifs (MVP)
 * Analyse complète de l'impact d'une modification de prix
 */

import { PricingParameters, FinancialData, PricingAnalysis } from '@/types/analysis-types';

/**
 * Analyse complète d'une modification de prix
 */
export function analyzePricing(
  parameters: PricingParameters,
  financialData?: FinancialData
): PricingAnalysis {
  const currentPrice = parameters.currentPrice || 100;
  const newPrice = parameters.newPrice || currentPrice;
  const volume = parameters.volume || 1000;
  const costPrice = parameters.costPrice || currentPrice * 0.65; // 35% de marge par défaut
  
  // Calculs d'impact
  const currentRevenue = currentPrice * volume;
  const newRevenue = newPrice * volume;
  const revenueImpact = newRevenue - currentRevenue;
  
  const currentMargin = (currentPrice - costPrice) * volume;
  const newMargin = (newPrice - costPrice) * volume;
  const marginImpact = newMargin - currentMargin;
  
  // Volume de rupture d'équilibre
  const breakEvenVolume = currentMargin > 0 
    ? Math.ceil(currentMargin / (newPrice - costPrice))
    : volume;
  
  // Sensibilité volume
  const sensitivity = [
    { volume: volume * 0.8, revenue: newPrice * volume * 0.8, margin: (newPrice - costPrice) * volume * 0.8 },
    { volume: volume, revenue: newRevenue, margin: newMargin },
    { volume: volume * 1.2, revenue: newPrice * volume * 1.2, margin: (newPrice - costPrice) * volume * 1.2 },
  ];
  
  return {
    revenueImpact,
    marginImpact,
    netResultImpact: marginImpact, // Simplifié
    breakEvenVolume,
    sensitivity,
  };
}

