/**
 * Types pour les analyses financières
 * Définit les types de décisions et leurs structures de données
 */

/**
 * Types de décisions supportées dans le MVP
 */
export type DecisionType =
  | 'recruitment' // Recrutement
  | 'investment' // Investissement
  | 'pricing' // Prix/Tarifs
  | 'cashflow' // BFR/Trésorerie
  | 'inventory'; // Stock/Inventaire

/**
 * Paramètres extraits d'une question de recrutement
 */
export interface RecruitmentParameters {
  salary?: number; // Salaire brut annuel en euros
  startDate?: string; // Date d'embauche (ISO format)
  charges?: number; // Pourcentage de charges sociales (ex: 42)
  position?: string; // Type de poste
  fullTime?: boolean; // Temps plein ou partiel
}

/**
 * Paramètres extraits d'une question d'investissement
 */
export interface InvestmentParameters {
  amount?: number; // Montant investissement en euros
  duration?: number; // Durée d'amortissement en mois
  financing?: 'cash' | 'loan'; // Type de financement
  impactOnRevenue?: number; // Impact sur CA (en euros/mois)
  impactOnCharges?: number; // Impact sur charges (en euros/mois)
}

/**
 * Paramètres extraits d'une question de prix
 */
export interface PricingParameters {
  newPrice?: number; // Nouveau prix unitaire
  currentPrice?: number; // Prix actuel
  volume?: number; // Volume de vente estimé
  costPrice?: number; // Coût de revient
  priceChange?: number; // Variation de prix (%)
}

/**
 * Paramètres extraits d'une question BFR/Trésorerie
 */
export interface CashFlowParameters {
  clientDelay?: number; // Délai clients souhaité (en jours)
  supplierDelay?: number; // Délai fournisseurs souhaité (en jours)
  stockRotation?: number; // Rotation stocks souhaitée (en jours)
  targetTreasury?: number; // Trésorerie cible (en euros)
}

/**
 * Paramètres extraits d'une question de stock
 */
export interface InventoryParameters {
  currentStockValue?: number; // Valeur stock actuel (en euros)
  targetRotation?: number; // Rotation souhaitée (en jours)
  storageCost?: number; // Coût stockage (en euros/mois)
  slowMovingThreshold?: number; // Seuil pour stocks lents (en jours)
}

/**
 * Union type pour tous les paramètres possibles
 */
export type DecisionParameters =
  | RecruitmentParameters
  | InvestmentParameters
  | PricingParameters
  | CashFlowParameters
  | InventoryParameters;

/**
 * Données financières disponibles depuis les fichiers uploadés
 */
export interface FinancialData {
  // Balance Générale
  balance?: {
    treasury: number; // Trésorerie actuelle
    totalAssets: number;
    totalLiabilities: number;
    equity: number;
    debts: number;
  };
  
  // Compte de Résultat
  incomeStatement?: {
    annualRevenue: number; // CA annuel
    monthlyRevenue: number[]; // CA mensuel (12 mois)
    totalCharges: number;
    netResult: number;
    grossMargin: number; // Marge brute
    grossMarginPercent: number; // Marge brute en %
  };
  
  // Balance Âgée Clients
  agedReceivables?: {
    total: number;
    averageDelay: number; // Délai moyen en jours
    breakdown: Array<{
      days: number;
      amount: number;
    }>;
  };
  
  // Balance Âgée Fournisseurs
  agedPayables?: {
    total: number;
    averageDelay: number; // Délai moyen en jours
    breakdown: Array<{
      days: number;
      amount: number;
    }>;
  };
  
  // Grand Livre
  generalLedger?: {
    totalEntries: number;
    monthlyEntries: number[]; // Nombre d'écritures par mois
  };
  
  // Ratios calculés
  ratios?: {
    liquidity: number; // Ratio de liquidité
    debtRatio: number; // Ratio d'endettement
    grossMargin: number; // Marge brute
    stockRotation: number; // Rotation stocks (en jours)
  };
}

/**
 * Résultat d'une analyse de recrutement
 */
export interface RecruitmentAnalysis {
  totalCost: number; // Coût total chargé sur 12 mois
  monthlyImpact: number; // Impact mensuel sur trésorerie
  breakEven: number; // CA supplémentaire requis (%)
  treasuryProjection: number[]; // Projection trésorerie sur 12 mois
  minTreasury: number; // Trésorerie minimale atteinte
  minTreasuryMonth: number; // Mois où trésorerie minimale
  scenarios: {
    optimistic: number[];
    realistic: number[];
    pessimistic: number[];
  };
}

/**
 * Résultat d'une analyse d'investissement
 */
export interface InvestmentAnalysis {
  roi: number; // Retour sur investissement (%)
  paybackPeriod: number; // Période de récupération (en mois)
  monthlyDepreciation: number; // Amortissement mensuel
  treasuryImpact: number[]; // Impact trésorerie sur durée
  netPresentValue?: number; // Valeur actuelle nette
}

/**
 * Résultat d'une analyse de prix
 */
export interface PricingAnalysis {
  revenueImpact: number; // Impact sur CA
  marginImpact: number; // Impact sur marge brute
  netResultImpact: number; // Impact sur résultat net
  breakEvenVolume: number; // Volume de rupture d'équilibre
  sensitivity: Array<{
    volume: number;
    revenue: number;
    margin: number;
  }>;
}

/**
 * Résultat d'une analyse BFR
 */
export interface CashFlowAnalysis {
  currentBFR: number; // BFR actuel
  projectedBFR: number; // BFR projeté
  bfrEvolution: number[]; // Évolution BFR mensuel
  optimizationPotential: number; // Potentiel d'optimisation (en euros)
  recommendations: string[];
}

/**
 * Résultat d'une analyse de stock
 */
export interface InventoryAnalysis {
  dormantMoney: number; // Argent dormant dans stock
  currentRotation: number; // Rotation actuelle (en jours)
  targetRotation: number; // Rotation cible (en jours)
  optimizationPotential: number; // Potentiel d'optimisation (en euros)
  slowMovingStock: number; // Valeur stocks lents
}

/**
 * Union type pour tous les résultats d'analyse
 */
export type AnalysisResult =
  | RecruitmentAnalysis
  | InvestmentAnalysis
  | PricingAnalysis
  | CashFlowAnalysis
  | InventoryAnalysis;

