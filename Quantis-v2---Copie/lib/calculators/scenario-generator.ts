/**
 * Génération de scénarios (optimiste/réaliste/pessimiste)
 */

import { Scenario } from '@/types/ui-schema';

/**
 * Génère 3 scénarios de projection de trésorerie
 */
export function generateTreasuryScenarios(
  baseProjection: number[],
  impactMultiplier: number = 1
): {
  optimistic: number[];
  realistic: number[];
  pessimistic: number[];
} {
  return {
    optimistic: baseProjection.map((val, i) => {
      // Scénario optimiste: meilleure performance, revenus supplémentaires
      const improvement = i < 3 ? 0 : (i - 2) * 0.05; // Amélioration progressive
      return val * (1 + improvement) + (i > 2 ? 5000 : 0);
    }),
    realistic: baseProjection, // Scénario réaliste = projection de base
    pessimistic: baseProjection.map((val) => {
      // Scénario pessimiste: pire performance, retards de paiement
      return Math.max(0, val * 0.85 - 3000);
    }),
  };
}

/**
 * Génère les descriptions de scénarios pour une analyse de recrutement
 */
export function generateRecruitmentScenarios(
  minTreasury: number,
  minTreasuryMonth: number,
  totalCost: number
): Scenario[] {
  const monthNames = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const minMonthName = monthNames[minTreasuryMonth] || 'mars';

  return [
    {
      type: 'optimistic',
      title: 'Scénario Optimiste',
      description: `Le directeur commercial génère +15% de CA dès le 3ème mois. Votre trésorerie remonte à 50k€ en juin. Le recrutement est rentabilisé dès le 8ème mois.`,
      color: 'emerald',
    },
    {
      type: 'realistic',
      title: 'Scénario Réaliste',
      description: `Montée en charge progressive sur 6 mois. Impact positif sur le CA à partir du 6ème mois. Trésorerie minimale à ${(minTreasury / 1000).toFixed(0)}k€ en ${minMonthName}, puis remontée progressive.`,
      color: 'gray',
    },
    {
      type: 'pessimistic',
      title: 'Scénario Pessimiste',
      description: `Retard dans la génération de CA. Trésorerie sous les 10k€ en ${minMonthName}-${monthNames[(minTreasuryMonth + 1) % 12]}. Risque de découvert si un client majeur retarde son paiement.`,
      color: 'red',
    },
  ];
}

/**
 * Génère les descriptions de scénarios pour une analyse d'investissement
 */
export function generateInvestmentScenarios(
  roi: number,
  paybackMonths: number
): Scenario[] {
  return [
    {
      type: 'optimistic',
      title: 'Scénario Optimiste',
      description: `ROI de ${(roi * 1.2).toFixed(1)}% avec récupération en ${Math.ceil(paybackMonths * 0.8)} mois. Impact positif dès le 2ème mois.`,
      color: 'emerald',
    },
    {
      type: 'realistic',
      title: 'Scénario Réaliste',
      description: `ROI de ${roi.toFixed(1)}% avec récupération en ${Math.ceil(paybackMonths)} mois. Montée en charge progressive.`,
      color: 'gray',
    },
    {
      type: 'pessimistic',
      title: 'Scénario Pessimiste',
      description: `ROI réduit à ${(roi * 0.7).toFixed(1)}% avec récupération en ${Math.ceil(paybackMonths * 1.3)} mois. Retards dans la génération de revenus.`,
      color: 'red',
    },
  ];
}

