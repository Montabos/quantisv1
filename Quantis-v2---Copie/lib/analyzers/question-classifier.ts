/**
 * Classifie le type de décision parmi les 5 types MVP
 */

import { DecisionType } from '@/types/analysis-types';

/**
 * Identifie le type de décision à partir de la question de l'utilisateur
 */
export function classifyQuestion(_query: string): DecisionType | null {
  // Always use WCR / cashflow analysis regardless of question
  return 'cashflow';
}

/**
 * Vérifie si une question correspond à un type spécifique
 */
export function isQuestionType(query: string, type: DecisionType): boolean {
  return classifyQuestion(query) === type;
}

