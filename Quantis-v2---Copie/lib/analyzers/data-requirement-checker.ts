/**
 * Vérifie les données nécessaires vs disponibles pour chaque type d'analyse
 */

import { DecisionType } from '@/types/analysis-types';
import { MissingDataField } from '@/types/ui-schema';
import { FinancialData } from '@/types/analysis-types';

/**
 * Définit les données nécessaires pour chaque type d'analyse
 */
const REQUIRED_DATA: Record<DecisionType, string[]> = {
  recruitment: ['salary', 'startDate'], // Salaire et date d'embauche minimum
  investment: ['amount', 'duration'], // Montant et durée minimum
  pricing: ['newPrice', 'volume'], // Nouveau prix et volume minimum
  cashflow: [], // Tout depuis fichiers financiers
  inventory: ['currentStockValue'], // Valeur stock actuel minimum
};

/**
 * Vérifie quelles données manquent pour une analyse
 */
export function checkDataRequirements(
  decisionType: DecisionType,
  providedData: Record<string, any>,
  financialData?: FinancialData
): MissingDataField[] {
  const required = REQUIRED_DATA[decisionType];
  const missing: MissingDataField[] = [];

  // Vérifier les données fournies par l'utilisateur
  required.forEach((field) => {
    if (!providedData[field]) {
      missing.push(getFieldDefinition(decisionType, field));
    }
  });

  // Vérifier les données financières nécessaires (cashflow can run with defaults)
  if (decisionType === 'recruitment') {
    if (!financialData?.balance?.treasury) {
      missing.push({
        id: 'financial_data',
        label: 'Données financières',
        type: 'text',
        required: true,
        description: 'Veuillez uploader vos fichiers financiers (Balance, Compte de Résultat)',
      });
    }
  }

  return missing;
}

/**
 * Retourne la définition d'un champ manquant selon le type de décision
 */
function getFieldDefinition(decisionType: DecisionType, field: string): MissingDataField {
  const definitions: Record<string, Record<string, MissingDataField>> = {
    recruitment: {
      salary: {
        id: 'salary',
        label: 'Salaire brut annuel',
        type: 'number',
        required: true,
        description: 'Montant du salaire brut annuel en euros',
        placeholder: 'Ex: 60000',
      },
      startDate: {
        id: 'startDate',
        label: 'Date d\'embauche',
        type: 'date',
        required: true,
        description: 'Date prévue de démarrage',
      },
      charges: {
        id: 'charges',
        label: 'Charges sociales (%)',
        type: 'number',
        required: false,
        description: 'Pourcentage de charges sociales (défaut: 42%)',
        placeholder: '42',
      },
    },
    investment: {
      amount: {
        id: 'amount',
        label: 'Montant de l\'investissement',
        type: 'number',
        required: true,
        description: 'Montant total de l\'investissement en euros',
        placeholder: 'Ex: 100000',
      },
      duration: {
        id: 'duration',
        label: 'Durée d\'amortissement (mois)',
        type: 'number',
        required: true,
        description: 'Durée d\'amortissement en mois',
        placeholder: 'Ex: 60',
      },
      financing: {
        id: 'financing',
        label: 'Type de financement',
        type: 'select',
        required: false,
        description: 'Comment sera financé cet investissement ?',
        options: ['cash', 'loan'],
      },
    },
    pricing: {
      newPrice: {
        id: 'newPrice',
        label: 'Nouveau prix unitaire',
        type: 'number',
        required: true,
        description: 'Nouveau prix unitaire en euros',
        placeholder: 'Ex: 150',
      },
      volume: {
        id: 'volume',
        label: 'Volume de vente estimé',
        type: 'number',
        required: true,
        description: 'Nombre d\'unités vendues estimé',
        placeholder: 'Ex: 1000',
      },
    },
    inventory: {
      currentStockValue: {
        id: 'currentStockValue',
        label: 'Valeur du stock actuel',
        type: 'number',
        required: true,
        description: 'Valeur totale du stock actuel en euros',
        placeholder: 'Ex: 50000',
      },
    },
    cashflow: {
      clientDelay: {
        id: 'clientDelay',
        label: 'DSO (Days Sales Outstanding)',
        type: 'number',
        required: false,
        description: 'Average days to collect from customers',
        placeholder: 'Ex: 45',
      },
      supplierDelay: {
        id: 'supplierDelay',
        label: 'DPO (Days Payables Outstanding)',
        type: 'number',
        required: false,
        description: 'Average days to pay suppliers',
        placeholder: 'Ex: 30',
      },
      stockRotation: {
        id: 'stockRotation',
        label: 'Stock rotation (days)',
        type: 'number',
        required: false,
        description: 'Days inventory sits before sale',
        placeholder: 'Ex: 60',
      },
    },
  };

  return definitions[decisionType]?.[field] || {
    id: field,
    label: field,
    type: 'text',
    required: true,
  };
}

/**
 * Génère un message personnalisé pour demander les données manquantes
 */
export function generateMissingDataMessage(
  decisionType: DecisionType,
  missingFields: MissingDataField[]
): string {
  if (missingFields.length === 0) {
    return '';
  }

  const messages: Record<DecisionType, string> = {
    recruitment: 'Pour analyser l\'impact de ce recrutement sur votre trésorerie, nous avons besoin de quelques informations supplémentaires.',
    investment: 'Pour calculer le retour sur investissement et l\'impact financier, merci de compléter ces informations.',
    pricing: 'Pour analyser l\'impact de cette modification de prix sur votre marge et votre résultat, nous avons besoin de ces données.',
    cashflow: 'Pour optimiser votre BFR et votre trésorerie, veuillez compléter ces informations.',
    inventory: 'Pour analyser votre stock et identifier l\'argent dormant, nous avons besoin de ces données.',
  };

  return messages[decisionType] || 'Veuillez compléter les informations suivantes pour générer l\'analyse.';
}

