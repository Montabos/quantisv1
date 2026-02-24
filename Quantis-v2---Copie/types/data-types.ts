/**
 * Types pour les données financières
 * Définit les structures de données extraites des fichiers Excel/PDF
 */

/**
 * Structure d'une ligne de Balance Générale
 */
export interface BalanceRow {
  accountNumber: string; // Numéro de compte (ex: "512")
  label: string; // Libellé du compte
  debitBalance?: number; // Solde débiteur
  creditBalance?: number; // Solde créditeur
  netBalance?: number; // Solde net
}

/**
 * Structure complète d'une Balance Générale
 */
export interface BalanceSheet {
  date: string; // Date de clôture (ISO format)
  rows: BalanceRow[];
  totalAssets: number;
  totalLiabilities: number;
  isBalanced: boolean; // Actif = Passif
}

/**
 * Structure d'une ligne de Compte de Résultat mensuel
 */
export interface IncomeStatementRow {
  month: number; // Mois (1-12)
  revenue: number; // CA HT
  revenueTTC: number; // CA TTC
  purchases: number; // Achats
  personnelCharges: number; // Charges personnel
  socialCharges: number; // Charges sociales
  otherCharges: number; // Autres charges
  netResult: number; // Résultat net
}

/**
 * Structure complète d'un Compte de Résultat
 */
export interface IncomeStatement {
  year: number;
  monthlyData: IncomeStatementRow[];
  annualTotal: {
    revenue: number;
    revenueTTC: number;
    purchases: number;
    totalCharges: number;
    netResult: number;
  };
}

/**
 * Structure d'une écriture du Grand Livre
 */
export interface LedgerEntry {
  date: string; // Date de l'écriture (ISO format)
  journal: string; // Code journal (ex: "VT", "AC", "BQ")
  documentNumber: string; // Numéro de pièce
  account: string; // Numéro de compte
  label: string; // Libellé
  debit: number; // Montant débit
  credit: number; // Montant crédit
  thirdParty?: string; // Tiers
  balance?: number; // Solde
}

/**
 * Structure complète d'un Grand Livre
 */
export interface GeneralLedger {
  entries: LedgerEntry[];
  totalDebits: number;
  totalCredits: number;
  isBalanced: boolean; // Débits = Crédits
  dateRange: {
    start: string;
    end: string;
  };
}

/**
 * Structure d'une créance client (Balance Âgée Clients)
 */
export interface Receivable {
  client: string; // Nom du client
  invoiceNumber: string; // Numéro de facture
  invoiceDate: string; // Date facture (ISO format)
  dueDate: string; // Date échéance (ISO format)
  amountHT: number; // Montant HT
  amountTTC: number; // Montant TTC
  daysOverdue: number; // Jours de retard
  status: 'paid' | 'current' | 'overdue' | 'very_overdue';
}

/**
 * Structure complète d'une Balance Âgée Clients
 */
export interface AgedReceivables {
  total: number;
  averageDelay: number; // Délai moyen en jours
  receivables: Receivable[];
  breakdown: {
    paid: number; // Payé
    current: number; // En cours (0-30j)
    overdue: number; // En retard (31-90j)
    veryOverdue: number; // Très en retard (>90j)
  };
}

/**
 * Structure d'une dette fournisseur (Balance Âgée Fournisseurs)
 */
export interface Payable {
  supplier: string; // Nom du fournisseur
  invoiceNumber: string; // Numéro de facture
  invoiceDate: string; // Date facture (ISO format)
  dueDate: string; // Date échéance (ISO format)
  amountHT: number; // Montant HT
  amountTTC: number; // Montant TTC
  daysUntilDue: number; // Jours jusqu'à échéance
  status: 'paid' | 'current' | 'due_soon';
}

/**
 * Structure complète d'une Balance Âgée Fournisseurs
 */
export interface AgedPayables {
  total: number;
  averageDelay: number; // Délai moyen en jours
  payables: Payable[];
  breakdown: {
    paid: number; // Payé
    current: number; // En cours
    dueSoon: number; // À échéer bientôt
  };
}

/**
 * Ratios financiers calculés
 */
export interface FinancialRatios {
  // Ratios de liquidité
  liquidityRatio: number; // Ratio de liquidité générale
  quickRatio: number; // Ratio de liquidité réduite
  
  // Ratios d'endettement
  debtRatio: number; // Ratio d'endettement
  equityRatio: number; // Ratio de fonds propres
  
  // Ratios de rentabilité
  grossMargin: number; // Marge brute (%)
  netMargin: number; // Marge nette (%)
  roe: number; // Return on Equity (%)
  
  // Ratios d'activité
  stockRotation: number; // Rotation stocks (en jours)
  clientDelay: number; // Délai clients moyen (en jours)
  supplierDelay: number; // Délai fournisseurs moyen (en jours)
  bfr: number; // Besoin en fonds de roulement (en euros)
  
  // Ratios de structure
  workingCapital: number; // Fonds de roulement (en euros)
  cashFlow: number; // Capacité d'autofinancement (en euros)
}

/**
 * Données financières complètes extraites
 */
export interface ExtractedFinancialData {
  balanceSheet?: BalanceSheet;
  incomeStatement?: IncomeStatement;
  generalLedger?: GeneralLedger;
  agedReceivables?: AgedReceivables;
  agedPayables?: AgedPayables;
  ratios?: FinancialRatios;
  extractionDate: string; // Date d'extraction (ISO format)
  sourceFiles: string[]; // Liste des fichiers sources
}

/**
 * Métadonnées d'un fichier uploadé
 */
export interface UploadedFileMetadata {
  id: string;
  filename: string;
  type: 'balance' | 'income_statement' | 'general_ledger' | 'aged_receivables' | 'aged_payables' | 'tax_return' | 'unknown';
  uploadDate: string; // ISO format
  status: 'pending' | 'processing' | 'processed' | 'error';
  error?: string;
}

/**
 * Résultat de l'extraction d'un fichier
 */
export interface ExtractionResult {
  success: boolean;
  data?: Partial<ExtractedFinancialData>;
  errors?: string[];
  warnings?: string[];
  metadata: UploadedFileMetadata;
}

