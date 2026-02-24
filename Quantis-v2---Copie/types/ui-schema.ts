/**
 * Schema TypeScript pour le système Server-Driven UI
 * Définit tous les types de composants et structures de données
 * pour la génération dynamique d'analyses financières
 */

import { LucideIcon } from 'lucide-react';

/**
 * Types de composants UI disponibles dans le système
 */
export type ComponentType =
  // Layout
  | 'Section' // Container avec titre/icône
  | 'Grid' // Grille responsive
  | 'Container' // Container simple
  
  // Contenu
  | 'Title' // Titre principal
  | 'TextBlock' // Paragraphe de texte
  | 'KPICard' // Carte KPI
  | 'KPIGrid' // Grille de KPIs
  
  // Graphiques
  | 'LineChart' // Graphique ligne
  | 'BarChart' // Graphique barres
  | 'MultiScenarioChart' // Projections multi-scénarios
  | 'AreaChart' // Graphique aires
  | 'Sparkline' // Mini-graphique
  
  // Listes
  | 'ConsiderationsList' // Liste numérotée
  | 'ActionsList' // Liste d'actions
  | 'AlternativesGrid' // Grille d'alternatives
  | 'BulletList' // Liste à puces
  
  // Alertes & Info
  | 'AlertBox' // Boîte d'alerte
  | 'InfoBox' // Boîte d'info
  | 'WarningBox' // Boîte d'avertissement
  | 'SuccessBox' // Boîte de succès
  
  // Tableaux
  | 'ComparisonTable' // Tableau comparatif
  | 'DataTable' // Tableau de données
  | 'CalculationTable' // Tableau de calculs
  
  // Autres
  | 'Divider' // Séparateur
  | 'Spacer' // Espacement
  | 'Timeline' // Timeline
  | 'StrengthsWeaknesses' // Points forts/faibles
  | 'ScenarioCards'; // Cartes de scénarios

/**
 * Nom d'icône disponible (correspond aux icônes de lucide-react)
 */
export type IconName =
  | 'Target'
  | 'AlertTriangle'
  | 'TrendingUp'
  | 'Lightbulb'
  | 'ArrowRight'
  | 'CheckCircle'
  | 'XCircle'
  | 'Info'
  | 'DollarSign'
  | 'Users'
  | 'Package'
  | 'TrendingDown';

/**
 * Structure d'un composant UI dans l'arbre JSON
 */
export interface UIComponent {
  id?: string; // ID unique pour les interactions futures
  type: ComponentType;
  props?: Record<string, any>; // Props spécifiques au type de composant
  children?: UIComponent[] | string; // Enfants récursifs ou texte
}

/**
 * Structure de données pour les KPIs
 */
export interface KPIData {
  label: string;
  value: string; // Formaté avec unité (ex: "85k€", "+4%")
  subtitle?: string;
  negative?: boolean; // Si valeur négative (rouge)
  trend?: 'up' | 'down' | 'neutral';
  color?: 'default' | 'warning' | 'danger' | 'success';
}

/**
 * Structure de données pour les graphiques
 */
export interface ChartDataset {
  label: string;
  data: number[];
  color: string;
  type?: 'line' | 'bar' | 'area';
}

export interface ChartData {
  title?: string;
  labels: string[]; // Labels pour l'axe X (ex: ["Jan", "Fév", ...])
  datasets: ChartDataset[];
  showDangerZone?: boolean;
  dangerZoneThreshold?: number; // Seuil de danger (ex: 15000)
}

/**
 * Structure pour une considération
 */
export interface ConsiderationItem {
  title: string;
  description: string;
  priority?: 'high' | 'medium' | 'low';
}

/**
 * Structure pour une action recommandée
 */
export interface ActionItem {
  priority: 'Critique' | 'Important' | 'Recommandé';
  action: string;
  impact: string;
  color: 'red' | 'amber' | 'emerald';
}

/**
 * Structure pour une alternative
 */
export interface AlternativeItem {
  title: string;
  description: string;
  treasuryImpact: string; // Ex: "-6k€"
}

/**
 * Structure pour les points forts/faibles
 */
export interface StrengthsWeaknesses {
  strengths: string[];
  weaknesses: string[];
}

/**
 * Structure pour un scénario
 */
export interface Scenario {
  type: 'optimistic' | 'realistic' | 'pessimistic';
  title: string;
  description: string;
  color: 'emerald' | 'gray' | 'red';
}

/**
 * Données calculées injectables dans les composants
 */
export interface AnalysisData {
  kpis?: Record<string, KPIData | any>;
  chartData?: Record<string, ChartData>;
  scenarios?: Record<string, Scenario[]>;
  considerations?: ConsiderationItem[];
  actions?: ActionItem[];
  alternatives?: AlternativeItem[];
  strengthsWeaknesses?: StrengthsWeaknesses;
  [key: string]: any; // Permet d'ajouter d'autres données
}

/**
 * Métadonnées de l'analyse
 */
export interface AnalysisMetadata {
  generatedAt: string; // ISO date string
  confidence: number; // 0-100
  decisionType: 'recruitment' | 'investment' | 'pricing' | 'cashflow' | 'inventory';
  missingData?: string[]; // Liste des données manquantes détectées
}

/**
 * Structure complète d'une page d'analyse
 */
export interface PageConfig {
  pageTitle: string;
  metadata: AnalysisMetadata;
  data: AnalysisData;
  layout: UIComponent[];
}

/**
 * Structure de réponse pour données manquantes
 */
export interface MissingDataField {
  id: string;
  label: string;
  type: 'number' | 'text' | 'date' | 'select';
  required: boolean;
  description?: string;
  options?: string[]; // Pour les champs select
  placeholder?: string;
}

export interface MissingDataResponse {
  fields: MissingDataField[];
  message: string;
}

/**
 * Structure complète de réponse du backend
 */
export interface AnalysisResponse {
  status: 'complete' | 'missing_data' | 'processing';
  query: string;
  
  // Si missing_data
  missingData?: MissingDataResponse;
  
  // Si complete
  analysis?: PageConfig;
  
  // Si processing
  progress?: {
    step: string;
    percentage: number;
  };
}

/**
 * Props pour le composant Section
 */
export interface SectionProps {
  icon?: IconName;
  title: string;
  variant?: 'default' | 'highlighted';
}

/**
 * Props pour le composant KPICard
 */
export interface KPICardProps {
  label: string;
  value: string;
  subtitle?: string;
  negative?: boolean;
  trend?: 'up' | 'down' | 'neutral';
  color?: 'default' | 'warning' | 'danger' | 'success';
}

/**
 * Props pour le composant KPIGrid
 */
export interface KPIGridProps {
  columns?: 1 | 2 | 3 | 4;
  kpis: KPIData[];
}

/**
 * Props pour le composant LineChart
 */
export interface LineChartProps {
  title?: string;
  chartData: ChartData;
}

/**
 * Props pour le composant ConsiderationsList
 */
export interface ConsiderationsListProps {
  intro?: string;
  items: ConsiderationItem[];
}

/**
 * Props pour le composant ActionsList
 */
export interface ActionsListProps {
  intro?: string;
  actions: ActionItem[];
}

/**
 * Props pour le composant AlternativesGrid
 */
export interface AlternativesGridProps {
  intro?: string;
  alternatives: AlternativeItem[];
  columns?: 1 | 2 | 3;
}

/**
 * Props pour le composant AlertBox
 */
export interface AlertBoxProps {
  title: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  variant?: 'info' | 'warning' | 'error' | 'success';
}

/**
 * Props pour le composant StrengthsWeaknesses
 */
export interface StrengthsWeaknessesProps {
  intro?: string;
  data: StrengthsWeaknesses;
  conclusion?: string;
}

/**
 * Props pour le composant ScenarioCards
 */
export interface ScenarioCardsProps {
  intro?: string;
  scenarios: Scenario[];
}

/**
 * Props pour le composant TextBlock
 */
export interface TextBlockProps {
  content: string;
  variant?: 'default' | 'highlighted' | 'muted';
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Helper type pour extraire les props d'un composant selon son type
 */
export type ComponentProps<T extends ComponentType> =
  T extends 'Section' ? SectionProps :
  T extends 'KPICard' ? KPICardProps :
  T extends 'KPIGrid' ? KPIGridProps :
  T extends 'LineChart' ? LineChartProps :
  T extends 'ConsiderationsList' ? ConsiderationsListProps :
  T extends 'ActionsList' ? ActionsListProps :
  T extends 'AlternativesGrid' ? AlternativesGridProps :
  T extends 'AlertBox' | 'WarningBox' | 'InfoBox' | 'SuccessBox' ? AlertBoxProps :
  T extends 'StrengthsWeaknesses' ? StrengthsWeaknessesProps :
  T extends 'ScenarioCards' ? ScenarioCardsProps :
  T extends 'TextBlock' ? TextBlockProps :
  Record<string, any>;

