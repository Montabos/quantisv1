'use client';

import React from 'react';
import { UIComponent, PageConfig, AnalysisResponse } from '@/types/ui-schema';
import { getComponent, isComponentAvailable } from './ComponentRegistry';

interface DynamicRendererProps {
  config: PageConfig | AnalysisResponse | null;
  data?: Record<string, any>; // Données supplémentaires à injecter
}

/**
 * Composant principal qui rend récursivement une structure JSON UI
 * en composants React réels
 */
export function DynamicRenderer({ config, data = {} }: DynamicRendererProps) {
  if (!config) {
    return (
      <div id="report-pdf-content" className="max-w-6xl mx-auto py-12 px-8">
        <div className="text-center text-[#6B7280]">No analysis available</div>
      </div>
    );
  }

  // Si c'est une AnalysisResponse, extraire le PageConfig
  const pageConfig: PageConfig | null = 
    'analysis' in config ? config.analysis || null :
    'layout' in config ? config as PageConfig :
    null;

  if (!pageConfig) {
    return (
      <div id="report-pdf-content" className="max-w-6xl mx-auto py-12 px-8">
        <div className="text-center text-[#6B7280]">Analysis in progress...</div>
      </div>
    );
  }

  // Fusionner les données du config avec les données supplémentaires
  const mergedData = {
    ...pageConfig.data,
    ...data,
  };

  return (
    <div id="report-pdf-content" className="max-w-6xl mx-auto py-12 px-8">
      {/* Titre de la page */}
      {pageConfig.pageTitle && (
        <div className="mb-12">
          <h1 
            className="text-2xl font-semibold text-[#1A1A1A] mb-2 leading-tight" 
            style={{ letterSpacing: '-0.02em' }}
          >
            {pageConfig.pageTitle}
          </h1>
          <div className="h-px w-16 bg-[#D4AF37] mt-4"></div>
        </div>
      )}

      {/* Rendu récursif du layout */}
      {pageConfig.layout.map((component, index) => (
        <ComponentRenderer
          key={component.id || `component-${index}`}
          component={component}
          data={mergedData}
        />
      ))}
    </div>
  );
}

/**
 * Composant qui rend récursivement un composant UI
 */
function ComponentRenderer({ 
  component, 
  data 
}: { 
  component: UIComponent; 
  data: Record<string, any> 
}) {
  const Component = getComponent(component.type);
  
  if (!Component) {
    console.warn(`Composant non disponible: ${component.type}`);
    return (
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg mb-4">
        <p className="text-sm text-yellow-800">
          Composant &quot;{component.type}&quot; non encore implémenté
        </p>
      </div>
    );
  }

  // Traitement des props avec injection de données
  const processedProps = processProps(component.props || {}, data);

  // Rendu des enfants
  let children: React.ReactNode = null;
  
  if (component.children) {
    if (Array.isArray(component.children)) {
      children = component.children.map((child, index) => {
        if (typeof child === 'string') {
          return processTemplateString(child, data);
        } else if (typeof child === 'object' && 'type' in child) {
          return <ComponentRenderer key={child.id || `child-${index}`} component={child} data={data} />;
        }
        return null;
      });
    } else if (typeof component.children === 'string') {
      children = processTemplateString(component.children, data);
    } else if (typeof component.children === 'object' && 'type' in component.children) {
      children = <ComponentRenderer component={component.children} data={data} />;
    }
  }

  return <Component {...processedProps}>{children}</Component>;
}

/**
 * Traite les props en remplaçant les template strings par les valeurs réelles
 * Ex: "${data.kpis.totalCost}" → valeur réelle
 */
function processProps(props: Record<string, any>, data: Record<string, any>): Record<string, any> {
  return Object.entries(props).reduce((acc, [key, value]) => {
    if (typeof value === 'string' && value.startsWith('${') && value.endsWith('}')) {
      // Template string : ${data.path.to.value}
      const path = value.slice(2, -1);
      acc[key] = getNestedValue(data, path) ?? value;
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      // Objet récursif
      acc[key] = processProps(value, data);
    } else if (Array.isArray(value)) {
      // Tableau : traiter chaque élément
      acc[key] = value.map(item => 
        typeof item === 'string' && item.startsWith('${') && item.endsWith('}')
          ? getNestedValue(data, item.slice(2, -1)) ?? item
          : typeof item === 'object' && item !== null
          ? processProps(item, data)
          : item
      );
    } else {
      acc[key] = value;
    }
    return acc;
  }, {} as Record<string, any>);
}

/**
 * Traite une chaîne de template en remplaçant les variables
 * Ex: "Coût total : ${data.kpis.totalCost.value}"
 */
function processTemplateString(template: string, data: Record<string, any>): string {
  return template.replace(/\$\{([^}]+)\}/g, (_, path) => {
    const value = getNestedValue(data, path);
    return value !== undefined && value !== null ? String(value) : '';
  });
}

/**
 * Récupère une valeur imbriquée depuis un objet en utilisant un chemin
 * Ex: getNestedValue(data, "kpis.totalCost.value") → data.kpis.totalCost.value
 */
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => {
    if (current === null || current === undefined) return undefined;
    return current[key];
  }, obj);
}

