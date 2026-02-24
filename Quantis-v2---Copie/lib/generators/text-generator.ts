/**
 * Génère les textes d'analyse personnalisés avec OpenAI
 */

import OpenAI from 'openai';
import { DecisionType } from '@/types/analysis-types';

// Initialize OpenAI client only if API key is available
let openai: OpenAI | null = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 15000, // 15 secondes timeout global pour le client
    maxRetries: 1, // Réduire les retries pour éviter les timeouts
  });
}

/**
 * Génère le texte de description de la décision
 */
export async function generateDecisionDescription(
  query: string,
  decisionType: DecisionType,
  parameters: Record<string, any>
): Promise<string> {
  try {
    // If OpenAI is not available, use fallback
    if (!openai) {
      return generateFallbackDescription(decisionType, parameters);
    }

    const prompt = `Génère une description professionnelle et concise (2-3 phrases) de cette décision financière en français:

Question: "${query}"
Type: ${decisionType}
Paramètres: ${JSON.stringify(parameters)}

Réponds uniquement avec le texte de description, sans titre ni formatage.`;

    // Timeout de 10 secondes avec Promise.race
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('OpenAI API timeout')), 10000)
    );
    
    const completion = await Promise.race([
      openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Tu es un expert financier qui rédige des analyses claires et professionnelles pour dirigeants de PME.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 150,
      }),
      timeoutPromise
    ]) as any;

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      console.warn('OpenAI returned empty content, using fallback');
      return generateFallbackDescription(decisionType, parameters);
    }
    
    return content;
  } catch (error) {
    console.error('Error generating text:', error);
    // Fallback en cas d'erreur ou timeout
    if (error instanceof Error && error.message.includes('timeout')) {
      console.warn('OpenAI timeout, using fallback description');
    }
    return generateFallbackDescription(decisionType, parameters);
  }
}

/**
 * Génère le texte d'importance de la décision
 */
export async function generateImportanceText(
  decisionType: DecisionType,
  parameters: Record<string, any>
): Promise<string> {
  const importanceTexts: Record<DecisionType, string> = {
    recruitment: 'Un recrutement peut transformer votre croissance, mais il représente aussi un coût fixe significatif qui réduit votre flexibilité financière.',
    investment: 'Cet investissement peut améliorer votre productivité et votre compétitivité, mais il nécessite un engagement financier important.',
    pricing: 'Une modification de prix impacte directement votre marge et votre positionnement marché. Il est crucial d\'en mesurer les conséquences.',
    cashflow: 'L\'optimisation de votre BFR peut libérer des liquidités importantes et améliorer votre santé financière.',
    inventory: 'Une meilleure gestion de stock peut libérer de l\'argent dormant et améliorer votre rentabilité.',
  };

  return importanceTexts[decisionType] || 'Cette décision a un impact significatif sur votre situation financière.';
}

/**
 * Génère le texte de conclusion/contexte
 */
export async function generateContextConclusion(
  decisionType: DecisionType,
  analysis: any
): Promise<string> {
  const conclusions: Record<DecisionType, (analysis: any) => string> = {
    recruitment: (a) => `Dans ce contexte, un recrutement est ${a.minTreasury > 15000 ? 'faisable' : 'risqué'} mais nécessite une gestion prudente de la trésorerie.`,
    investment: (a) => `Cet investissement présente un ROI de ${a.roi?.toFixed(1) || 'N/A'}% et peut être rentabilisé en ${a.paybackPeriod || 'N/A'} mois.`,
    pricing: (a) => `Cette modification de prix impacte votre marge de ${a.marginImpact?.toFixed(0) || 'N/A'}€ et nécessite une attention particulière.`,
    cashflow: (a) => `L'optimisation de votre BFR peut libérer ${(a.optimizationPotential / 1000).toFixed(0) || 'N/A'}k€ de trésorerie.`,
    inventory: (a) => `Votre stock contient ${(a.dormantMoney / 1000).toFixed(0) || 'N/A'}k€ d'argent dormant qui peut être optimisé.`,
  };

  const generator = conclusions[decisionType];
  return generator ? generator(analysis) : 'Cette décision nécessite une analyse approfondie.';
}

/**
 * Fallback si OpenAI échoue
 */
function generateFallbackDescription(decisionType: DecisionType, parameters: Record<string, any>): string {
  if (decisionType === 'recruitment') {
    return `Vous envisagez de recruter avec un salaire brut annuel de ${parameters.salary ? (parameters.salary / 1000).toFixed(0) + 'k' : 'N/A'}€, pour un démarrage prévu ${parameters.startDate ? 'le ' + new Date(parameters.startDate).toLocaleDateString('fr-FR') : 'prochainement'}. Cette décision stratégique va impacter directement votre trésorerie et votre capacité d'investissement sur les 12 prochains mois.`;
  }
  return 'Cette décision va impacter votre situation financière.';
}

