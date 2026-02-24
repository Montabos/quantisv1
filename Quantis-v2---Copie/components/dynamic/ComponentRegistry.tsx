/**
 * Registre de tous les composants UI disponibles pour le rendu dynamique
 * Mappe les types de composants vers leurs implémentations React
 */

import React from 'react';
import { ComponentType } from '@/types/ui-schema';

// Imports des composants UI
import { Section } from '@/components/ui/Section';
import { KPICard } from '@/components/ui/KPICard';
import { KPIGrid } from '@/components/ui/KPIGrid';
import { LineChart } from '@/components/ui/LineChart';
import { MultiScenarioChart } from '@/components/ui/MultiScenarioChart';
import { ConsiderationsList } from '@/components/ui/ConsiderationsList';
import { ActionsList } from '@/components/ui/ActionsList';
import { AlternativesGrid } from '@/components/ui/AlternativesGrid';
import { AlertBox, WarningBox, InfoBox, SuccessBox } from '@/components/ui/AlertBox';
import { TextBlock } from '@/components/ui/TextBlock';
import { StrengthsWeaknesses } from '@/components/ui/StrengthsWeaknesses';

export type ComponentMap = {
  [K in ComponentType]: React.ComponentType<any>;
};

/**
 * Registre des composants disponibles
 */
export const COMPONENT_MAP: Partial<ComponentMap> = {
  // Layout
  Section: Section,
  
  // Contenu
  Title: ({ children }: { children: React.ReactNode }) => (
    <h1 className="text-2xl font-semibold text-[#1A1A1A] mb-2 leading-tight" style={{ letterSpacing: '-0.02em' }}>
      {children}
    </h1>
  ),
  TextBlock: TextBlock,
  KPICard: KPICard,
  KPIGrid: KPIGrid,
  
  // Graphiques
  LineChart: LineChart,
  MultiScenarioChart: MultiScenarioChart,
  
  // Listes
  ConsiderationsList: ConsiderationsList,
  ActionsList: ActionsList,
  AlternativesGrid: AlternativesGrid,
  
  // Alertes
  AlertBox: AlertBox,
  WarningBox: WarningBox,
  InfoBox: InfoBox,
  SuccessBox: SuccessBox,
  
  // Autres
  StrengthsWeaknesses: StrengthsWeaknesses,
  
  // Composants simples
  Divider: () => <div className="h-px w-full bg-[#E5E5E5] my-8" />,
  Spacer: ({ height = 8 }: { height?: number }) => <div style={{ height: `${height * 4}px` }} />,
  
  // Containers
  Container: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Grid: ({ children, columns = 2 }: { children: React.ReactNode; columns?: number }) => {
    const gridCols = {
      1: 'grid-cols-1',
      2: 'grid-cols-1 md:grid-cols-2',
      3: 'grid-cols-1 md:grid-cols-3',
      4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
    };
    return <div className={`grid ${gridCols[columns as keyof typeof gridCols]} gap-6`}>{children}</div>;
  },
};

/**
 * Fonction helper pour obtenir un composant depuis le registre
 */
export function getComponent(type: ComponentType): React.ComponentType<any> | null {
  return COMPONENT_MAP[type] || null;
}

/**
 * Vérifie si un type de composant est disponible dans le registre
 */
export function isComponentAvailable(type: ComponentType): boolean {
  return type in COMPONENT_MAP;
}

