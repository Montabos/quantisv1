/**
 * Génère la structure JSON UI pour les analyses
 */

import { PageConfig, UIComponent } from '@/types/ui-schema';
import { DecisionType, RecruitmentParameters, FinancialData } from '@/types/analysis-types';
import { RecruitmentAnalysis } from '@/types/analysis-types';
import { analyzeRecruitment, generateRecruitmentConsiderations, generateRecruitmentActions, generateRecruitmentAlternatives } from '../analyzers/recruitment-analyzer';
import { calculateRecruitmentKPIs } from '../calculators/kpi-calculator';
import { generateRecruitmentChartData, generateMultiScenarioChartData } from './chart-generator';
import { generateRecruitmentScenarios } from '../calculators/scenario-generator';
import { generateDecisionDescription, generateImportanceText, generateContextConclusion } from './text-generator';
import { getInitialTreasury } from '../calculators/treasury-projector';

/**
 * Génère la structure UI complète pour une analyse de recrutement
 */
export async function generateRecruitmentUI(
  query: string,
  parameters: RecruitmentParameters,
  financialData?: FinancialData
): Promise<PageConfig> {
  // Analyser le recrutement
  const analysis = analyzeRecruitment(parameters, financialData);
  
  // Calculer les KPIs
  const grossMarginPercent = financialData?.incomeStatement?.grossMarginPercent || 35;
  const kpis = calculateRecruitmentKPIs(
    parameters.salary || 60000,
    parameters.charges || 42,
    grossMarginPercent
  );
  
  // Générer les données de graphiques
  const initialTreasury = getInitialTreasury(financialData) || 50000;
  const chartData = generateRecruitmentChartData(analysis, initialTreasury);
  const multiScenarioChartData = generateMultiScenarioChartData(analysis, initialTreasury);
  
  // Générer les considérations, actions, alternatives
  const considerations = generateRecruitmentConsiderations(analysis, initialTreasury);
  const actions = generateRecruitmentActions(analysis);
  const alternatives = generateRecruitmentAlternatives(
    parameters.salary || 60000,
    parameters.charges || 42
  );
  
  // Générer les scénarios
  const scenarios = generateRecruitmentScenarios(
    analysis.minTreasury,
    analysis.minTreasuryMonth,
    analysis.totalCost
  );
  
  // Générer les textes avec LLM
  const decisionDescription = await generateDecisionDescription(query, 'recruitment', parameters);
  const importanceText = await generateImportanceText('recruitment', parameters);
  const contextConclusion = await generateContextConclusion('recruitment', analysis);
  
  // Points forts/faibles
  const strengthsWeaknesses = {
    strengths: [
      `Trésorerie saine : ${(initialTreasury / 1000).toFixed(0)}k€`,
      'Croissance régulière',
      'Pas de dette structurelle',
    ],
      weaknesses: [
        financialData?.ratios?.stockRotation ? `Rotation stocks : ${financialData.ratios.stockRotation} jours` : 'Rotation stocks : 60 jours',
        financialData?.agedReceivables?.averageDelay ? `Délais clients : ${financialData.agedReceivables.averageDelay} jours` : 'Délais clients : 45 jours',
        `Marge brute : ${grossMarginPercent}%`,
      ],
  };
  
  // Construire le layout JSON
  const layout: UIComponent[] = [
    {
      type: 'Section',
      props: {
        icon: 'Target',
        title: 'La Décision à Analyser',
      },
      children: [
        {
          type: 'TextBlock',
          props: {
            content: decisionDescription,
            size: 'sm',
          },
        },
        {
          type: 'TextBlock',
          props: {
            content: `<strong>Pourquoi cette décision est importante :</strong> ${importanceText}`,
            variant: 'highlighted',
            size: 'sm',
          },
        },
      ],
    },
    {
      type: 'KPIGrid',
      props: {
        columns: 3,
        kpis: [kpis.totalCost, kpis.treasuryImpact, kpis.breakEven],
      },
    },
    {
      type: 'Section',
      props: {
        icon: 'AlertTriangle',
        title: 'Ce qu\'il faut prendre en compte',
      },
      children: [
        {
          type: 'ConsiderationsList',
          props: {
            intro: 'Avant de valider cette décision, plusieurs facteurs critiques doivent être évalués :',
            items: considerations,
          },
        },
      ],
    },
    {
      type: 'LineChart',
      props: {
        title: chartData.title,
        chartData: chartData,
      },
    },
    {
      type: 'Section',
      props: {
        icon: 'TrendingUp',
        title: 'Contexte actuel de votre entreprise',
      },
      children: [
        {
          type: 'StrengthsWeaknesses',
          props: {
            intro: 'Votre situation financière actuelle présente des forces et des fragilités :',
            data: strengthsWeaknesses,
            conclusion: contextConclusion,
          },
        },
      ],
    },
    {
      type: 'Section',
      props: {
        icon: 'Lightbulb',
        title: 'Possibilités et Prédictions',
      },
      children: [
        {
          type: 'Container',
          children: [
            {
              type: 'TextBlock',
              props: {
                content: 'Voici ce qui pourrait se passer selon différents scénarios :',
                size: 'md',
              },
            },
            {
              type: 'Grid',
              props: {
                columns: 1,
              },
              children: scenarios.map(scenario => ({
                type: 'AlertBox',
                props: {
                  title: scenario.title,
                  message: scenario.description,
                  severity: scenario.type === 'optimistic' ? 'low' : scenario.type === 'pessimistic' ? 'high' : 'medium',
                  variant: scenario.color === 'emerald' ? 'success' : scenario.color === 'red' ? 'error' : 'info',
                },
              })),
            },
          ],
        },
      ],
    },
    {
      type: 'Section',
      props: {
        icon: 'ArrowRight',
        title: 'Actions Recommandées',
      },
      children: [
        {
          type: 'ActionsList',
          props: {
            intro: 'Pour sécuriser cette décision, voici les actions prioritaires :',
            actions: actions,
          },
        },
      ],
    },
    {
      type: 'Section',
      props: {
        icon: 'Lightbulb',
        title: 'Alternatives Stratégiques',
      },
      children: [
        {
          type: 'AlternativesGrid',
          props: {
            intro: 'Si cette décision vous semble trop risquée, voici des alternatives adaptées à votre situation :',
            alternatives: alternatives,
            columns: 2,
          },
        },
      ],
    },
    {
      type: 'MultiScenarioChart',
      props: {
        title: 'Projections Multi-Scénarios',
        description: 'Visualisation de tous les scénarios possibles pour cette décision stratégique',
        chartData: multiScenarioChartData,
        scenarios: scenarios,
      },
    },
  ];
  
  return {
    pageTitle: query,
    metadata: {
      generatedAt: new Date().toISOString(),
      confidence: 95,
      decisionType: 'recruitment',
    },
    data: {
      kpis: {
        totalCost: kpis.totalCost,
        treasuryImpact: kpis.treasuryImpact,
        breakEven: kpis.breakEven,
      },
      chartData: {
        treasuryProjection: chartData,
        multiScenario: multiScenarioChartData,
      },
      scenarios: { recruitment: scenarios },
      considerations: considerations,
      actions: actions,
      alternatives: alternatives,
      strengthsWeaknesses: strengthsWeaknesses,
    },
    layout,
  };
}

