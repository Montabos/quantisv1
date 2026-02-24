/**
 * Données financières par défaut pour le tableau de bord KPI Quantis
 * + définitions des KPIs (formule, interprétation)
 */

export interface DashboardFinancialData {
  // Création de valeur
  ca_debut: number;
  ca_fin: number;
  n: number; // années
  resultat_exploitation: number;
  dotations_amortissements: number;
  marge_sur_couts_variables: number;
  ca: number;
  charges_fixes: number;
  charges_totales: number;
  charges_variables: number;
  // Investissement
  stocks: number;
  creances_clients: number;
  dettes_fournisseurs: number;
  achats: number;
  actif_immo_net: number;
  actif_immo_brut: number;
  // Financement
  dettes_financieres_nettes: number;
  ebe: number;
  resultat_net: number;
  bfr_annee_n: number;
  bfr_annee_n_minus_1: number;
  actif_circulant: number;
  passif_court_terme: number;
  disponibilites: number;
  capitaux_propres: number;
  dettes_financieres: number;
}

/** Valeurs par défaut (en k€) */
export const DEFAULT_FINANCIAL_DATA: DashboardFinancialData = {
  ca_debut: 2800,
  ca_fin: 3500,
  n: 3,
  resultat_exploitation: 420,
  dotations_amortissements: 180,
  marge_sur_couts_variables: 1400,
  ca: 3500,
  charges_fixes: 2100,
  charges_totales: 3080,
  charges_variables: 980,
  stocks: 320,
  creances_clients: 380,
  dettes_fournisseurs: 290,
  achats: 900,
  actif_immo_net: 1100,
  actif_immo_brut: 1500,
  dettes_financieres_nettes: 800,
  ebe: 600,
  resultat_net: 280,
  bfr_annee_n: 410,
  bfr_annee_n_minus_1: 380,
  actif_circulant: 720,
  passif_court_terme: 450,
  disponibilites: 20,
  capitaux_propres: 1200,
  dettes_financieres: 800,
};

export interface KPIDefinition {
  id: string;
  label: string;
  formula: string;
  interpretation: string;
  section: 'creation_valeur' | 'investissement' | 'financement' | 'rentabilite';
  format?: 'percent' | 'currency' | 'days' | 'years' | 'ratio' | 'number';
  /** Pour comparaison (ex. Clients VS Fournisseurs) */
  subLabel?: string;
  valueB?: number; // seconde valeur pour comparaison
  interpretationCompare?: string;
}

function computeKPI(id: string, d: DashboardFinancialData): number | { value: number; valueB?: number } {
  const bfr = d.stocks + d.creances_clients - d.dettes_fournisseurs;
  const ebe = d.resultat_exploitation + d.dotations_amortissements;
  const tsmcv = d.ca > 0 ? (d.marge_sur_couts_variables / d.ca) * 100 : 0;
  const caf = d.resultat_net + d.dotations_amortissements;
  const variation_bfr = d.bfr_annee_n - d.bfr_annee_n_minus_1;
  const ca_ttc = d.ca * 1.2;
  const achats_ttc = d.achats * 1.2;

  switch (id) {
    case 'tcam':
      return d.ca_debut > 0 && d.n > 0
        ? (Math.pow(d.ca_fin / d.ca_debut, 1 / d.n) - 1) * 100
        : 0;
    case 'ebe':
      return ebe;
    case 'tsmcv':
      return tsmcv;
    case 'point_mort':
      return tsmcv > 0 ? d.charges_fixes / (tsmcv / 100) : 0;
    case 'bfr':
      return bfr;
    case 'clients_vs_fournisseurs':
      const dso = d.ca > 0 ? (d.creances_clients / ca_ttc) * 365 : 0;
      const dpo = d.achats > 0 ? (d.dettes_fournisseurs / achats_ttc) * 365 : 0;
      return { value: Math.round(dso * 10) / 10, valueB: Math.round(dpo * 10) / 10 };
    case 'rotation_bfr':
      return d.ca > 0 ? (bfr / d.ca) * 365 : 0;
    case 'rotation_stocks':
      return d.ca > 0 ? (d.stocks / d.ca) * 365 : 0;
    case 'dso_clients':
      return d.ca > 0 ? (d.creances_clients / ca_ttc) * 365 : 0;
    case 'dpo_fournisseurs':
      return d.achats > 0 ? (d.dettes_fournisseurs / achats_ttc) * 365 : 0;
    case 'ratio_actif_immo':
      return d.actif_immo_brut > 0 ? (d.actif_immo_net / d.actif_immo_brut) * 100 : 0;
    case 'capacite_remboursement':
      return ebe > 0 ? Math.min(d.dettes_financieres_nettes / ebe, 99) : 99;
    case 'caf':
      return caf;
    case 'ete':
      return caf - variation_bfr;
    case 'liquidite_generale':
      return d.passif_court_terme > 0 ? d.actif_circulant / d.passif_court_terme : 0;
    case 'liquidite_reduite':
      return d.passif_court_terme > 0
        ? (d.creances_clients + d.disponibilites) / d.passif_court_terme
        : 0;
    case 'liquidite_immediate':
      return d.passif_court_terme > 0 ? d.disponibilites / d.passif_court_terme : 0;
    case 'roe':
      return d.capitaux_propres > 0 ? (d.resultat_net / d.capitaux_propres) * 100 : 0;
    case 'roce':
      const actif_economique = d.actif_immo_net + bfr;
      return actif_economique > 0
        ? ((d.resultat_exploitation * (1 - 0.25)) / actif_economique) * 100
        : 0;
    case 'effet_levier':
      return d.capitaux_propres > 0 ? d.dettes_financieres / d.capitaux_propres : 0;
    default:
      return 0;
  }
}

export function getKPIValue(
  def: KPIDefinition,
  data: DashboardFinancialData
): number | { value: number; valueB?: number } {
  return computeKPI(def.id, data);
}

export const KPI_DEFINITIONS: KPIDefinition[] = [
  // Création de valeur
  {
    id: 'tcam',
    label: 'TCAM (vitesse de croissance)',
    formula: 'TCAM = ((CA fin / CA début)^(1/n) - 1) × 100',
    interpretation:
      'Quel est votre rythme de croissance moyen annuel sur la période analysée ?',
    section: 'creation_valeur',
    format: 'percent',
  },
  {
    id: 'ebe',
    label: 'EBE (rentabilité op.)',
    formula: 'EBE = Résultat d\'exploitation + Dotations aux amortissements',
    interpretation:
      'Combien votre activité a-t-elle généré de cash avant impôts et frais financiers ?',
    section: 'creation_valeur',
    format: 'currency',
  },
  {
    id: 'tsmcv',
    label: 'TSMCV (rentabilité par vente)',
    formula: 'TSMCV = (Marge sur coûts variables / CA) × 100',
    interpretation:
      'Quel pourcentage de chaque vente reste-t-il pour payer vos charges fixes (loyer, salaires, structure) ?',
    section: 'creation_valeur',
    format: 'percent',
  },
  {
    id: 'point_mort',
    label: 'Point mort',
    formula: 'Point mort = Charges fixes / (TSMCV / 100)',
    interpretation:
      'Quel Chiffre d\'Affaires minimum devez-vous atteindre pour ne pas perdre d\'argent ?',
    section: 'creation_valeur',
    format: 'currency',
  },
  // Investissement
  {
    id: 'bfr',
    label: 'BFR (argent bloqué)',
    formula: 'BFR = Stocks + Créances clients - Dettes fournisseurs',
    interpretation:
      'Quel montant de trésorerie est immobilisé en permanence pour faire tourner la boutique (Stocks + Clients - Fournisseurs) ?',
    section: 'investissement',
    format: 'currency',
  },
  {
    id: 'clients_vs_fournisseurs',
    label: 'Clients VS Fournisseurs',
    formula: 'DSO (jours clients) vs DPO (jours fournisseurs)',
    interpretation:
      'Êtes-vous payé par vos clients avant ou après avoir payé vos fournisseurs ?',
    section: 'investissement',
    format: 'days',
    subLabel: 'Jours clients / Jours fournisseurs',
    interpretationCompare: 'Si DSO > DPO : vous avancez la trésorerie. Si DPO > DSO : vos fournisseurs vous financent.',
  },
  {
    id: 'rotation_bfr',
    label: 'Ratio de rotation du BFR (jours à avancer)',
    formula: 'Rotation BFR = (BFR / CA) × 365',
    interpretation:
      'Combien de jours de Chiffre d\'Affaires votre trésorerie doit-elle financer ?',
    section: 'investissement',
    format: 'days',
  },
  {
    id: 'rotation_stocks',
    label: 'Stocks',
    formula: 'Rotation stocks = (Stocks / CA) × 365 (ou / Coût d\'achat si dispo)',
    interpretation:
      'Combien de jours un produit reste-t-il en stock avant d\'être vendu ?',
    section: 'investissement',
    format: 'days',
  },
  {
    id: 'dso_clients',
    label: 'Clients',
    formula: 'DSO = (Créances clients / (CA × 1.2)) × 365',
    interpretation:
      'Quel est le délai moyen réel de paiement de vos clients ?',
    section: 'investissement',
    format: 'days',
  },
  {
    id: 'dpo_fournisseurs',
    label: 'Fournisseurs',
    formula: 'DPO = (Dettes fournisseurs / (Achats × 1.2)) × 365',
    interpretation:
      'Quel est le délai moyen réel de règlement de vos fournisseurs ?',
    section: 'investissement',
    format: 'days',
  },
  {
    id: 'ratio_actif_immo',
    label: "Ratio de l'actif immobilisé net (état du matériel)",
    formula: 'État matériel = (Actif immo net / Actif immo brut) × 100',
    interpretation:
      'Votre outil de travail est-il récent (proche de 100%) ou vieillissant (proche de 0%) ?',
    section: 'investissement',
    format: 'percent',
  },
  // Financement
  {
    id: 'capacite_remboursement',
    label: 'Capacité de remboursement',
    formula: 'Capacité remb. = Dettes financières nettes / EBE',
    interpretation:
      'Combien d\'années de résultat opérationnel (EBE) faudrait-il pour rembourser toute la dette ?',
    section: 'financement',
    format: 'years',
  },
  {
    id: 'caf',
    label: "Capacité d'autofinancement",
    formula: 'CAF = Résultat net + Dotations aux amortissements',
    interpretation:
      'Quel surplus monétaire l\'entreprise a-t-elle généré pour investir ou rembourser ?',
    section: 'financement',
    format: 'currency',
  },
  {
    id: 'ete',
    label: 'Flux de trésorerie d\'exploitation (cash généré)',
    formula: 'ETE = CAF - Variation du BFR',
    interpretation:
      'Combien d\'argent est réellement rentré sur le compte bancaire grâce à l\'activité ?',
    section: 'financement',
    format: 'currency',
  },
  {
    id: 'liquidite_generale',
    label: 'Ratio de liquidité générale',
    formula: 'Liquidité générale = Actif circulant / Passif court terme',
    interpretation:
      'Vos actifs à court terme couvrent-ils vos dettes à court terme ?',
    section: 'financement',
    format: 'ratio',
  },
  {
    id: 'liquidite_reduite',
    label: 'Ratio de liquidité réduite',
    formula: 'Liquidité réduite = (Créances clients + Disponibilités) / Passif court terme',
    interpretation:
      'Pouvez-vous payer vos dettes court terme sans avoir besoin de vendre vos stocks ?',
    section: 'financement',
    format: 'ratio',
  },
  {
    id: 'liquidite_immediate',
    label: 'Ratio de liquidité immédiate',
    formula: 'Liquidité immédiate = Disponibilités / Passif court terme',
    interpretation:
      'Pouvez-vous payer vos dettes urgentes avec l\'argent disponible immédiatement ?',
    section: 'financement',
    format: 'ratio',
  },
  // Rentabilité
  {
    id: 'roe',
    label: 'ROE (gain sur mon capital)',
    formula: 'ROE = (Résultat net / Capitaux propres) × 100',
    interpretation:
      'Quel est le taux de rentabilité de l\'argent que vous avez personnellement investi dans l\'entreprise ?',
    section: 'rentabilite',
    format: 'percent',
  },
  {
    id: 'roce',
    label: 'ROCE (performance de l\'activité)',
    formula: 'ROCE = (Résultat exploitation × (1 - 0,25)) / (Actif immo net + BFR) × 100',
    interpretation:
      'Quelle est la rentabilité de votre outil économique, indépendamment de comment il est financé ?',
    section: 'rentabilite',
    format: 'percent',
  },
  {
    id: 'effet_levier',
    label: 'Effet de levier (dépendance bancaire)',
    formula: 'Effet de levier = Dettes financières / Capitaux propres',
    interpretation:
      'Quelle est la part de la banque dans le financement par rapport à votre part ?',
    section: 'rentabilite',
    format: 'ratio',
  },
];

export const SECTION_LABELS: Record<KPIDefinition['section'], string> = {
  creation_valeur: 'Value creation',
  investissement: 'Investment',
  financement: 'Financing',
  rentabilite: 'Profitability',
};
