/**
 * Génère les données de graphiques pour les analyses
 */

import { ChartData } from '@/types/ui-schema';
import { RecruitmentAnalysis } from '@/types/analysis-types';

/**
 * Génère les données de graphique pour une analyse de recrutement
 */
export function generateRecruitmentChartData(
  analysis: RecruitmentAnalysis,
  initialTreasury: number
): ChartData {
  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  
  // Projection sans recrutement (basée sur trésorerie initiale)
  const baseProjection = Array(12).fill(initialTreasury);
  
  return {
    title: 'Projection de trésorerie sur 12 mois',
    labels: months,
    datasets: [
      {
        label: 'Scénario actuel',
        data: baseProjection,
        color: '#6B7280',
        type: 'line',
      },
      {
        label: 'Scénario simulé',
        data: analysis.treasuryProjection,
        color: '#D4AF37',
        type: 'line',
      },
    ],
    showDangerZone: true,
    dangerZoneThreshold: 15000,
  };
}

/**
 * Génère les données de graphique multi-scénarios
 */
export function generateMultiScenarioChartData(
  analysis: RecruitmentAnalysis,
  initialTreasury: number
): ChartData {
  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  
  return {
    title: 'Projections Multi-Scénarios',
    labels: months,
    datasets: [
      {
        label: 'Scénario Optimiste',
        data: analysis.scenarios.optimistic,
        color: '#10B981',
        type: 'line',
      },
      {
        label: 'Scénario Actuel',
        data: Array(12).fill(initialTreasury),
        color: '#6B7280',
        type: 'line',
      },
      {
        label: 'Scénario Simulé',
        data: analysis.scenarios.realistic,
        color: '#1A1A1A',
        type: 'line',
      },
      {
        label: 'Scénario Pessimiste',
        data: analysis.scenarios.pessimistic,
        color: '#EF4444',
        type: 'line',
      },
    ],
    showDangerZone: true,
    dangerZoneThreshold: 15000,
  };
}

