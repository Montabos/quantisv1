/**
 * Projections de trésorerie (générique)
 * Calcule les projections de trésorerie sur plusieurs mois
 */

import { FinancialData } from '@/types/analysis-types';

/**
 * Projette la trésorerie sur N mois avec un impact mensuel
 */
export function projectTreasury(
  initialTreasury: number,
  monthlyImpact: number,
  months: number = 12,
  monthlyRevenue?: number[],
  monthlyCharges?: number[]
): number[] {
  const projection: number[] = [];
  let currentTreasury = initialTreasury;

  for (let i = 0; i < months; i++) {
    // Impact mensuel fixe
    currentTreasury += monthlyImpact;

    // Ajouter revenus si disponibles
    if (monthlyRevenue && monthlyRevenue[i]) {
      currentTreasury += monthlyRevenue[i];
    }

    // Soustraire charges si disponibles
    if (monthlyCharges && monthlyCharges[i]) {
      currentTreasury -= monthlyCharges[i];
    }

    projection.push(Math.max(0, currentTreasury)); // Ne pas aller en négatif
  }

  return projection;
}

/**
 * Projette la trésorerie avec un impact qui commence à une date donnée
 */
export function projectTreasuryWithStartDate(
  initialTreasury: number,
  monthlyImpact: number,
  startMonth: number, // Mois où l'impact commence (0-indexed)
  months: number = 12,
  monthlyRevenue?: number[],
  monthlyCharges?: number[]
): number[] {
  const projection: number[] = [];
  let currentTreasury = initialTreasury;

  for (let i = 0; i < months; i++) {
    // Impact mensuel seulement à partir du mois de démarrage
    if (i >= startMonth) {
      currentTreasury += monthlyImpact;
    }

    // Ajouter revenus si disponibles
    if (monthlyRevenue && monthlyRevenue[i]) {
      currentTreasury += monthlyRevenue[i];
    }

    // Soustraire charges si disponibles
    if (monthlyCharges && monthlyCharges[i]) {
      currentTreasury -= monthlyCharges[i];
    }

    projection.push(Math.max(0, currentTreasury));
  }

  return projection;
}

/**
 * Extrait la trésorerie initiale depuis les données financières
 */
export function getInitialTreasury(financialData?: FinancialData): number {
  return financialData?.balance?.treasury || 0;
}

/**
 * Extrait les revenus mensuels depuis les données financières
 */
export function getMonthlyRevenue(financialData?: FinancialData): number[] {
  return financialData?.incomeStatement?.monthlyRevenue || [];
}

/**
 * Calcule les charges mensuelles moyennes depuis les données financières
 */
export function getMonthlyCharges(financialData?: FinancialData): number[] {
  const incomeStatement = financialData?.incomeStatement;
  if (!incomeStatement) return [];

  const totalCharges = incomeStatement.totalCharges || 0;
  const monthlyAverage = totalCharges / 12;
  
  // Retourner un tableau de 12 valeurs égales (simplifié)
  return Array(12).fill(monthlyAverage);
}

/**
 * Trouve le mois avec la trésorerie minimale
 */
export function findMinTreasuryMonth(projection: number[]): {
  month: number;
  value: number;
} {
  const minValue = Math.min(...projection);
  const month = projection.indexOf(minValue);
  return { month, value: minValue };
}

