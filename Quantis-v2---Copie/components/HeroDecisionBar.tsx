'use client';

import { Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useTabs } from '@/contexts/TabsContext';
import { AnalysisProgress } from './analysis/AnalysisProgress';
import { AnalysisResponse } from '@/types/ui-schema';

export function HeroDecisionBar() {
  const [isFocused, setIsFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [currentTabId, setCurrentTabId] = useState<string | null>(null);
  const [analyzingQuery, setAnalyzingQuery] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { createDecisionTab, updateTabDynamicAnalysis, setActiveTab } = useTabs();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAnalyzing) {
      const currentQuery = query.trim() || 'Analyze my data';
      setIsAnalyzing(true);
      setIsFocused(false);
      setAnalyzingQuery(currentQuery);
      
      // Créer l'onglet sans l'activer immédiatement (pour laisser le modal s'afficher)
      const tabId = createDecisionTab(currentQuery, false);
      setCurrentTabId(tabId);
      
      // Réinitialiser le champ
      setQuery('');
      
      // Afficher le composant de progression
      setShowProgress(true);
    }
  };

  const handleAnalysisComplete = async (response: AnalysisResponse) => {
    if (currentTabId) {
      // Fermer le modal d'abord
      setShowProgress(false);
      // Attendre que le modal soit complètement fermé avant de mettre à jour l'onglet
      setTimeout(() => {
        // Mettre à jour l'onglet avec l'analyse reçue (cela définit le timestamp)
        updateTabDynamicAnalysis(currentTabId, response);
        // Maintenant activer l'onglet pour afficher l'analyse
        setActiveTab(currentTabId);
      }, 400);
    } else {
      setShowProgress(false);
    }
    setCurrentTabId(null);
    setAnalyzingQuery('');
    setIsAnalyzing(false);
  };

  const handleMissingData = (missingData: any) => {
    // Gérer la demande de données manquantes
    console.log('Missing data:', missingData);
  };


  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="relative">
        {/* Hero Decision Bar - Style doré élégant et compact */}
        <div
          className={`relative bg-white rounded-xl border transition-all duration-200 ${
            isFocused
              ? 'border-[#D4AF37] shadow-lg shadow-[#D4AF37]/20 scale-[1.01]'
              : 'border-[#E5E5E5] hover:border-[#D4AF37]/40 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)]'
          }`}
        >
          <div className="flex items-center px-4 py-3 gap-3">
            {/* Icône gauche - Sparkles dorée */}
            <div className="flex-shrink-0">
              <Sparkles 
                className={`w-4 h-4 transition-colors duration-200 ${
                  isFocused ? 'text-[#D4AF37]' : 'text-[#D4AF37]/70'
                }`} 
                strokeWidth={2} 
              />
            </div>

            {/* Input - Style compact */}
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                setTimeout(() => setIsFocused(false), 200);
              }}
              placeholder="e.g. Should I hire a sales director at 60k€?"
              className="flex-1 bg-transparent border-none outline-none text-[#1A1A1A] placeholder-[#737373] font-normal"
              style={{ fontSize: '15px', letterSpacing: '-0.01em' }}
            />

            {/* Bouton submit - Accent doré Quantis - toujours visible */}
            <button
                type="submit"
                disabled={isAnalyzing}
                className="flex-shrink-0 w-8 h-8 rounded-md bg-[#D4AF37] hover:bg-[#B8941F] text-white flex items-center justify-center transition-all duration-200 shadow-sm hover:shadow-md hover:scale-105 disabled:opacity-70 disabled:cursor-wait"
                aria-label="Ask question"
              >
                {isAnalyzing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2.5} />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                )}
              </button>
          </div>
        </div>
      </form>

      {/* Analysis Progress Modal */}
      {showProgress && (
        <AnalysisProgress
          query={analyzingQuery}
          onComplete={handleAnalysisComplete}
          onMissingData={handleMissingData}
        />
      )}
    </div>
  );
}

