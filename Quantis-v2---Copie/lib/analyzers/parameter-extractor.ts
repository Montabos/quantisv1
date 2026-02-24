/**
 * Extrait les paramètres d'une question utilisateur
 * Utilise OpenAI API pour extraction intelligente
 */

import OpenAI from 'openai';
import { DecisionType, RecruitmentParameters, InvestmentParameters, PricingParameters, CashFlowParameters, InventoryParameters } from '@/types/analysis-types';

// Initialize OpenAI client only if API key is available
let openai: OpenAI | null = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 20000, // 20 secondes timeout global pour le client
    maxRetries: 1, // Réduire les retries pour éviter les timeouts
  });
}

/**
 * Extrait les paramètres selon le type de décision
 */
export async function extractParameters(
  query: string,
  decisionType: DecisionType
): Promise<RecruitmentParameters | InvestmentParameters | PricingParameters | CashFlowParameters | InventoryParameters | null> {
  try {
    // Prompt pour extraction selon le type
    const prompts: Record<DecisionType, string> = {
      recruitment: `Extrais les paramètres de recrutement de cette question: "${query}"
Réponds en JSON avec cette structure:
{
  "salary": nombre (salaire brut annuel en euros),
  "startDate": "YYYY-MM-DD" (date d'embauche),
  "charges": nombre (pourcentage charges sociales, défaut 42),
  "position": "string" (type de poste),
  "fullTime": boolean (temps plein ou partiel)
}
Si un paramètre n'est pas mentionné, utilise null.`,

      investment: `Extrais les paramètres d'investissement de cette question: "${query}"
Réponds en JSON avec cette structure:
{
  "amount": nombre (montant investissement en euros),
  "duration": nombre (durée amortissement en mois),
  "financing": "cash" ou "loan",
  "impactOnRevenue": nombre (impact sur CA en euros/mois),
  "impactOnCharges": nombre (impact sur charges en euros/mois)
}
Si un paramètre n'est pas mentionné, utilise null.`,

      pricing: `Extrais les paramètres de prix de cette question: "${query}"
Réponds en JSON avec cette structure:
{
  "newPrice": nombre (nouveau prix unitaire),
  "currentPrice": nombre (prix actuel),
  "volume": nombre (volume de vente estimé),
  "costPrice": nombre (coût de revient),
  "priceChange": nombre (variation de prix en %)
}
Si un paramètre n'est pas mentionné, utilise null.`,

      cashflow: `Extrais les paramètres BFR/Trésorerie de cette question: "${query}"
Réponds en JSON avec cette structure:
{
  "clientDelay": nombre (délai clients souhaité en jours),
  "supplierDelay": nombre (délai fournisseurs souhaité en jours),
  "stockRotation": nombre (rotation stocks souhaitée en jours),
  "targetTreasury": nombre (trésorerie cible en euros)
}
Si un paramètre n'est pas mentionné, utilise null.`,

      inventory: `Extrais les paramètres de stock de cette question: "${query}"
Réponds en JSON avec cette structure:
{
  "currentStockValue": nombre (valeur stock actuel en euros),
  "targetRotation": nombre (rotation souhaitée en jours),
  "storageCost": nombre (coût stockage en euros/mois),
  "slowMovingThreshold": nombre (seuil stocks lents en jours)
}
Si un paramètre n'est pas mentionné, utilise null.`,
    };

    const prompt = prompts[decisionType];

    // If OpenAI is not available, use basic extraction
    if (!openai) {
      console.log('OpenAI API key not available, using basic extraction');
      return extractParametersBasic(query, decisionType);
    }

    // Timeout de 15 secondes avec Promise.race
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('OpenAI API timeout')), 15000)
    );
    
    const completion = await Promise.race([
      openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Tu es un assistant qui extrait des paramètres financiers depuis des questions en français. Réponds UNIQUEMENT avec du JSON valide, sans texte supplémentaire.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 300,
        response_format: { type: 'json_object' },
      }),
      timeoutPromise
    ]) as any;

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      console.warn('OpenAI returned empty content, using basic extraction');
      return extractParametersBasic(query, decisionType);
    }

    const parsed = JSON.parse(content);
    return parsed as any;
  } catch (error) {
    console.error('Error extracting parameters:', error);
    // Fallback: extraction basique par regex
    if (error instanceof Error && error.message.includes('timeout')) {
      console.warn('OpenAI timeout, falling back to basic extraction');
    }
    return extractParametersBasic(query, decisionType);
  }
}

/**
 * Extraction basique par regex (fallback si OpenAI échoue)
 */
function extractParametersBasic(
  query: string,
  decisionType: DecisionType
): any {
  const lowerQuery = query.toLowerCase();
  const params: any = {};

  if (decisionType === 'recruitment') {
    // Extraire salaire (ex: "60k€", "60000€", "60 000€")
    const salaryMatch = lowerQuery.match(/(\d+)\s*(?:k|000)?\s*€/);
    if (salaryMatch) {
      params.salary = parseInt(salaryMatch[1]) * (lowerQuery.includes('k') ? 1000 : 1);
    }

    // Extraire date (formats variés)
    const dateMatch = query.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (dateMatch) {
      const [, day, month, year] = dateMatch;
      params.startDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
  }

  return Object.keys(params).length > 0 ? params : null;
}

