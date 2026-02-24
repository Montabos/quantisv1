/**
 * Analyseur de recrutement (MVP)
 * Analyse complète de l'impact d'un recrutement sur la trésorerie
 */

import { RecruitmentParameters, FinancialData, RecruitmentAnalysis } from '@/types/analysis-types';
import { calculateRecruitmentKPIs } from '../calculators/kpi-calculator';
import { 
  projectTreasuryWithStartDate, 
  getInitialTreasury, 
  getMonthlyRevenue, 
  getMonthlyCharges,
  findMinTreasuryMonth 
} from '../calculators/treasury-projector';
import { generateTreasuryScenarios, generateRecruitmentScenarios } from '../calculators/scenario-generator';
import { calculateTotalCost } from '../calculators/financial-calculator';

/**
 * Analyse complète d'un recrutement
 */
export function analyzeRecruitment(
  parameters: RecruitmentParameters,
  financialData?: FinancialData
): RecruitmentAnalysis {
  // Valeurs par défaut
  const salary = parameters.salary || 60000;
  const chargesPercent = parameters.charges || 42;
  const startDate = parameters.startDate ? new Date(parameters.startDate) : new Date();
  
  // Calculer le coût total chargé
  const totalCostAnnual = calculateTotalCost(salary, chargesPercent);
  const monthlyImpact = -totalCostAnnual / 12; // Négatif car c'est un coût
  
  // Déterminer le mois de démarrage (0-indexed)
  const currentMonth = new Date().getMonth();
  const startMonth = startDate.getMonth();
  const monthsUntilStart = startMonth >= currentMonth 
    ? startMonth - currentMonth 
    : 12 - currentMonth + startMonth;
  
  // Obtenir les données financières
  const initialTreasury = getInitialTreasury(financialData) || 50000; // Fallback
  const monthlyRevenue = getMonthlyRevenue(financialData);
  const monthlyCharges = getMonthlyCharges(financialData);
  
  // Projeter la trésorerie avec le recrutement
  const treasuryProjection = projectTreasuryWithStartDate(
    initialTreasury,
    monthlyImpact,
    monthsUntilStart,
    12,
    monthlyRevenue,
    monthlyCharges
  );
  
  // Trouver le minimum
  const { month: minMonth, value: minTreasury } = findMinTreasuryMonth(treasuryProjection);
  
  // Générer les scénarios
  const scenarios = generateTreasuryScenarios(treasuryProjection, 1);
  
  // Calculer le point mort (simplifié)
  const grossMarginPercent = financialData?.incomeStatement?.grossMarginPercent || 35;
  const breakEven = (totalCostAnnual / (grossMarginPercent / 100)) / (financialData?.incomeStatement?.annualRevenue || 3500000) * 100;
  
  return {
    totalCost: totalCostAnnual,
    monthlyImpact,
    breakEven,
    treasuryProjection,
    minTreasury,
    minTreasuryMonth: minMonth,
    scenarios,
  };
}

/**
 * Génère les considérations pour un recrutement
 */
export function generateRecruitmentConsiderations(
  analysis: RecruitmentAnalysis,
  initialTreasury: number
): Array<{ title: string; description: string; priority: 'high' | 'medium' | 'low' }> {
  const considerations = [];
  
  // Considération sur la marge de sécurité
  if (analysis.minTreasury < 15000) {
    considerations.push({
      title: 'Votre marge de sécurité trésorerie',
      description: `Actuellement à ${(initialTreasury / 1000).toFixed(0)}k€, elle passerait sous les 15k€ en ${getMonthName(analysis.minTreasuryMonth)}, ce qui vous expose à un risque de découvert en cas de retard client.`,
      priority: 'high' as const,
    });
  }
  
  // Considération sur le délai de montée en charge
  considerations.push({
    title: 'Le délai de montée en charge',
    description: 'Un directeur commercial met généralement 3 à 6 mois avant de générer des résultats mesurables. Pendant cette période, c\'est uniquement un coût.',
    priority: 'high' as const,
  });
  
  // Considération sur la négociation
  considerations.push({
    title: 'Votre capacité de négociation',
    description: 'Pouvez-vous négocier des délais de paiement avec vos fournisseurs pour compenser l\'impact trésorerie ?',
    priority: 'medium' as const,
  });
  
  return considerations;
}

/**
 * Génère les actions recommandées pour un recrutement
 */
export function generateRecruitmentActions(
  analysis: RecruitmentAnalysis
): Array<{ priority: 'Critique' | 'Important' | 'Recommandé'; action: string; impact: string; color: 'red' | 'amber' | 'emerald' }> {
  const actions = [];
  
  // Action critique si trésorerie minimale très basse
  if (analysis.minTreasury < 10000) {
    actions.push({
      priority: 'Critique' as const,
      action: 'Négocier des délais de paiement fournisseurs (+5 jours)',
      impact: 'Libère environ 8k€ de trésorerie',
      color: 'red' as const,
    });
  }
  
  // Action importante pour décaler l'embauche
  if (analysis.minTreasuryMonth < 3) {
    actions.push({
      priority: 'Important' as const,
      action: 'Décaler l\'embauche au mois suivant',
      impact: `Gain d'environ ${Math.abs(analysis.monthlyImpact / 1000).toFixed(0)}k€ le premier mois`,
      color: 'amber' as const,
    });
  }
  
  // Action recommandée
  actions.push({
    priority: 'Recommandé' as const,
    action: 'Mettre en place un suivi trésorerie hebdomadaire',
    impact: 'Meilleure visibilité et réactivité',
    color: 'emerald' as const,
  });
  
  return actions;
}

/**
 * Génère les alternatives pour un recrutement
 */
export function generateRecruitmentAlternatives(
  salary: number,
  chargesPercent: number
): Array<{ title: string; description: string; treasuryImpact: string }> {
  const partTimeCost = calculateTotalCost(salary * 0.5, chargesPercent);
  const freelanceCost = 4000 * 6; // 4k€/mois sur 6 mois
  
  return [
    {
      title: 'Alternative 1 : Recrutement Partiel',
      description: `Recruter à mi-temps (${(salary * 0.5 / 1000).toFixed(0)}k€/an) pour tester le marché avant un engagement complet.`,
      treasuryImpact: `-${(partTimeCost / 12 / 1000).toFixed(0)}k€`,
    },
    {
      title: 'Alternative 2 : Freelance Premium',
      description: 'Travailler avec un consultant senior (4k€/mois) sur 6 mois pour valider l\'approche.',
      treasuryImpact: `-${(freelanceCost / 6 / 1000).toFixed(0)}k€`,
    },
  ];
}

/**
 * Helper pour obtenir le nom du mois
 */
function getMonthName(monthIndex: number): string {
  const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  return months[monthIndex] || 'mars';
}

