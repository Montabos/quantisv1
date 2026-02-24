'use client';

import { createContext, useContext, useState, ReactNode, useCallback } from 'react';

import { AnalysisResponse } from '@/types/ui-schema';

export interface DecisionTab {
  id: string;
  label: string;
  query: string;
  hypothesis?: HypothesisChip[];
  chartData?: ChartData;
  chatHistory?: ChatMessage[];
  dynamicAnalysis?: AnalysisResponse | null; // Analyse dynamique générée par le backend
  reportGeneratedAt?: number; // Timestamp de génération du rapport pour l'animation
}

export interface HypothesisChip {
  id: string;
  label: string;
  value: string | number;
  type: 'number' | 'text' | 'date';
}

export interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    type: 'line' | 'bar';
    color: string;
  }[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isRefinementQuestion?: boolean;
  quickReplies?: string[];
  questionId?: string;
  /** Propose de relancer l'analyse avec de nouvelles hypothèses (Yes/No) */
  proposeRelaunch?: boolean;
  /** Paramètres à envoyer à l'API pour la nouvelle analyse */
  providedData?: Record<string, string | number>;
}

interface TabsContextType {
  activeTabId: string;
  decisionTabs: DecisionTab[];
  setActiveTab: (tabId: string) => void;
  createDecisionTab: (query: string, activateImmediately?: boolean) => string;
  closeTab: (tabId: string) => void;
  updateTabHypothesis: (tabId: string, hypothesis: HypothesisChip[]) => void;
  addChatMessage: (tabId: string, message: ChatMessage) => void;
  updateTabDynamicAnalysis: (tabId: string, analysis: AnalysisResponse | null) => void;
}

const TabsContext = createContext<TabsContextType | undefined>(undefined);

export function TabsProvider({ children }: { children: ReactNode }) {
  const [activeTabId, setActiveTabId] = useState<string>('dashboard');
  const [decisionTabs, setDecisionTabs] = useState<DecisionTab[]>([]);

  const setActiveTab = (tabId: string) => {
    setActiveTabId(tabId);
  };

  const createDecisionTab = (query: string, activateImmediately: boolean = true): string => {
    // Générer un ID unique et un label court
    const id = `decision-${Date.now()}`;
    const label = extractShortLabel(query);
    
    const newTab: DecisionTab = {
      id,
      label,
      query,
      hypothesis: generateInitialHypothesis(query),
      chartData: generateInitialChartData(query),
      chatHistory: [
        {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          content: `Analyzing your question: "${query}". Let me prepare a financial simulation...`,
          timestamp: new Date(),
        },
      ],
    };

    setDecisionTabs((prev) => [...prev, newTab]);
    if (activateImmediately) {
      setActiveTabId(id);
    }
    return id;
  };

  const closeTab = (tabId: string) => {
    setDecisionTabs((prev) => prev.filter((tab) => tab.id !== tabId));
    if (activeTabId === tabId) {
      setActiveTabId('dashboard');
    }
  };

  const updateTabHypothesis = (tabId: string, hypothesis: HypothesisChip[]) => {
    setDecisionTabs((prev) =>
      prev.map((tab) => (tab.id === tabId ? { ...tab, hypothesis } : tab))
    );
  };

  const addChatMessage = useCallback((tabId: string, message: ChatMessage) => {
    setDecisionTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== tabId) return tab;
        
        // Check if message with same ID already exists to prevent duplicates
        const existingMessage = tab.chatHistory?.find(msg => msg.id === message.id);
        if (existingMessage) {
          return tab; // Don't add duplicate
        }
        
        return {
          ...tab,
          chatHistory: [...(tab.chatHistory || []), message],
        };
      })
    );
  }, []);

  const updateTabDynamicAnalysis = (tabId: string, analysis: AnalysisResponse | null) => {
    setDecisionTabs((prev) =>
      prev.map((tab) =>
        tab.id === tabId
          ? { ...tab, dynamicAnalysis: analysis, reportGeneratedAt: Date.now() }
          : tab
      )
    );
  };

  return (
    <TabsContext.Provider
      value={{
        activeTabId,
        decisionTabs,
        setActiveTab,
        createDecisionTab,
        closeTab,
        updateTabHypothesis,
        addChatMessage,
        updateTabDynamicAnalysis,
      }}
    >
      {children}
    </TabsContext.Provider>
  );
}

export function useTabs() {
  const context = useContext(TabsContext);
  if (context === undefined) {
    throw new Error('useTabs must be used within a TabsProvider');
  }
  return context;
}

// Helper function pour extraire un label court de la question
function extractShortLabel(query: string): string {
  const lowerQuery = query.toLowerCase();
  
  if (lowerQuery.includes('recrut') || lowerQuery.includes('embauch') || lowerQuery.includes('recruit') || lowerQuery.includes('hire')) {
    return 'Recruitment';
  }
  if (lowerQuery.includes('stock') || lowerQuery.includes('inventaire') || lowerQuery.includes('inventory')) {
    return 'Stock';
  }
  if (lowerQuery.includes('invest') || lowerQuery.includes('équipement') || lowerQuery.includes('equipment')) {
    return 'Investment';
  }
  if (lowerQuery.includes('prix') || lowerQuery.includes('tarif') || lowerQuery.includes('price')) {
    return 'Pricing';
  }
  if (lowerQuery.includes('wcr') || lowerQuery.includes('working capital') || lowerQuery.includes('optimised') || lowerQuery.includes('optimized') ||
      lowerQuery.includes('bfr') || lowerQuery.includes('trésorerie') || lowerQuery.includes('cash') || lowerQuery.includes('treasury')) {
    return 'WCR / Cash Flow';
  }
  
  // Par défaut, prendre les premiers mots
  const words = query.split(' ').slice(0, 2);
  return words.join(' ');
}

// Helper function pour générer des hypothèses initiales selon le type de question
function generateInitialHypothesis(query: string): HypothesisChip[] {
  const lowerQuery = query.toLowerCase();
  
  // Recruitment questions
  if (lowerQuery.includes('recruit') || lowerQuery.includes('hire') || 
      lowerQuery.includes('sales director') || lowerQuery.includes('director')) {
    // Extract salary from query (e.g., "60k", "60k€", "60000")
    const salaryMatch = query.match(/(\d+)\s*k/i) || query.match(/(\d{4,})/);
    const salary = salaryMatch ? (salaryMatch[1].includes('k') || salaryMatch[1].length <= 3 
      ? parseInt(salaryMatch[1]) * 1000 
      : parseInt(salaryMatch[1])) : 60000;
    
    // Default start date: next month
    const today = new Date();
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    const startDate = nextMonth.toISOString().split('T')[0];
    
    return [
      { id: 'salary', label: 'Gross salary', value: salary, type: 'number' },
      { id: 'start-date', label: 'Start date', value: startDate, type: 'date' },
      { id: 'charges', label: 'Social charges (%)', value: 42, type: 'number' },
    ];
  }
  
  // Investment questions
  if (lowerQuery.includes('invest') || lowerQuery.includes('equipment') || 
      lowerQuery.includes('machine') || lowerQuery.includes('production equipment')) {
    // Extract investment amount from query (e.g., "80k€", "80k", "80000")
    const amountMatch = query.match(/(\d+)\s*k?\s*€/i) || query.match(/€\s*(\d+)\s*k?/i) || query.match(/(\d+)\s*k/i);
    const amount = amountMatch ? (amountMatch[1].includes('k') || parseInt(amountMatch[1]) < 1000
      ? parseInt(amountMatch[1]) * 1000 
      : parseInt(amountMatch[1])) : 80000;
    
    // Payback period from report: 18 months
    const paybackPeriod = 18;
    
    return [
      { id: 'amount', label: 'Investment amount', value: amount, type: 'number' },
      { id: 'payback-period', label: 'Payback period (months)', value: paybackPeriod, type: 'number' },
      { id: 'capacity-increase', label: 'Capacity increase (%)', value: 15, type: 'number' },
    ];
  }
  
  // Cashflow / WCR questions
  if (/wcr|working capital|optimised|optimized|optimise|optimize|bfr|cash flow/.test(lowerQuery)) {
    return [
      { id: 'clientDelay', label: 'DSO (days)', value: 45, type: 'number' },
      { id: 'supplierDelay', label: 'DPO (days)', value: 30, type: 'number' },
      { id: 'stockRotation', label: 'Stock rotation (days)', value: 60, type: 'number' },
    ];
  }
  
  if (lowerQuery.includes('stock') || lowerQuery.includes('inventaire') || lowerQuery.includes('inventory')) {
    return [
      { id: 'rotation', label: 'Rotation (days)', value: 60, type: 'number' },
      { id: 'stock-value', label: 'Stock value', value: 50000, type: 'number' },
    ];
  }
  if (lowerQuery.includes('prix') || lowerQuery.includes('tarif') || lowerQuery.includes('price')) {
    return [
      { id: 'increase', label: 'Increase (%)', value: 5, type: 'number' },
      { id: 'volume', label: 'Sales volume', value: 1000, type: 'number' },
    ];
  }
  
  return [];
}

// Helper function pour générer des données de graphique initiales
function generateInitialChartData(query: string): ChartData {
  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  
  // Générer des données de base pour la simulation
  const baseData = Array.from({ length: 12 }, (_, i) => 50000 + Math.random() * 20000);
  const scenarioData = Array.from({ length: 12 }, (_, i) => {
    if (i < 3) return baseData[i];
    return baseData[i] - 5000 - Math.random() * 10000;
  });

  return {
    labels: months,
    datasets: [
      {
        label: 'Scénario actuel',
        data: baseData,
        type: 'line',
        color: '#6B7280',
      },
      {
        label: 'Scénario simulé',
        data: scenarioData,
        type: 'line',
        color: '#1A1A1A',
      },
    ],
  };
}

