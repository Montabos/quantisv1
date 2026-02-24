/**
 * Analyseur de stock/inventaire (MVP)
 * Analyse complète de l'argent dormant dans le stock
 */

import { InventoryParameters, FinancialData, InventoryAnalysis } from '@/types/analysis-types';

/**
 * Analyse complète du stock
 */
export function analyzeInventory(
  parameters: InventoryParameters,
  financialData?: FinancialData
): InventoryAnalysis {
  const currentStockValue = parameters.currentStockValue || 0;
  const targetRotation = parameters.targetRotation || 45; // Jours
  const currentRotation = financialData?.ratios?.stockRotation || 60; // Jours
  
  // Calculer l'argent dormant
  // Si rotation actuelle > rotation cible, il y a de l'argent dormant
  const excessDays = Math.max(0, currentRotation - targetRotation);
  const dormantMoney = (currentStockValue * excessDays) / currentRotation;
  
  // Stocks lents (plus de 90 jours)
  const slowMovingThreshold = parameters.slowMovingThreshold || 90;
  const slowMovingStock = currentRotation > slowMovingThreshold 
    ? (currentStockValue * (currentRotation - slowMovingThreshold)) / currentRotation
    : 0;
  
  // Potentiel d'optimisation
  const optimizationPotential = dormantMoney;
  
  return {
    dormantMoney,
    currentRotation,
    targetRotation,
    optimizationPotential,
    slowMovingStock,
  };
}

