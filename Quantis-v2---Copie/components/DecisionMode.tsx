'use client';

import { useTabs, DecisionTab } from '@/contexts/TabsContext';
import { StrategicAnalysis } from './decision/StrategicAnalysis';
import { DynamicRenderer } from './dynamic/DynamicRenderer';
import { CFOAssistant } from './decision/CFOAssistant';
import { AnalysisResponse } from '@/types/ui-schema';
import { useState, useRef, useEffect } from 'react';
import { GripVertical, ChevronRight, ChevronLeft, FileDown, Loader2 } from 'lucide-react';

export function DecisionMode({ tab }: { tab: DecisionTab }) {
  const [chatWidth, setChatWidth] = useState(30); // Pourcentage
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isResizing, setIsResizing] = useState(false);
  const [showScrollbar, setShowScrollbar] = useState(true); // Visible par défaut pour test
  const [isReportAnimating, setIsReportAnimating] = useState(true); // Commencer avec true pour déclencher l'animation
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const analysisRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const animationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastAnimatedTabIdRef = useRef<string | null>(null); // ID du dernier onglet animé
  
  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      
      e.preventDefault();
      e.stopPropagation();
      
      const containerRect = containerRef.current.getBoundingClientRect();
      const containerWidth = containerRect.width;
      const mouseX = e.clientX - containerRect.left;
      
      // Calculer la largeur du chat depuis la droite
      const newWidth = ((containerWidth - mouseX) / containerWidth) * 100;
      
      // Limiter entre 20% et 50%
      const clampedWidth = Math.max(20, Math.min(50, newWidth));
      setChatWidth(clampedWidth);
    };

    const handleMouseUp = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsResizing(false);
    };

    // Ajouter les listeners avec capture pour s'assurer qu'ils sont appelés
    document.addEventListener('mousemove', handleMouseMove, { passive: false });
    document.addEventListener('mouseup', handleMouseUp, { passive: false });
    
    // Gérer aussi le cas où la souris sort de la fenêtre
    document.addEventListener('mouseleave', handleMouseUp, { passive: false });

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseUp);
    };
  }, [isResizing]);

  // Animation de révélation du rapport à chaque fois qu'on ouvre un onglet rapport
  useEffect(() => {
    // Nettoyer le timeout précédent
    if (animationTimeoutRef.current) {
      clearTimeout(animationTimeoutRef.current);
      animationTimeoutRef.current = null;
    }

    // Détecter si le rapport existe
    const hasDynamicAnalysis = tab.dynamicAnalysis && tab.dynamicAnalysis.analysis && tab.dynamicAnalysis.analysis.layout && tab.dynamicAnalysis.analysis.layout.length > 0;
    const hasStrategicAnalysis = !hasDynamicAnalysis && tab.query;
    const hasReport = hasDynamicAnalysis || hasStrategicAnalysis;
    
    // Vérifier si c'est un nouvel onglet (basé sur l'ID de l'onglet)
    const isNewTab = tab.id !== lastAnimatedTabIdRef.current;
    
    if (isNewTab && hasReport) {
      // Nouvel onglet avec rapport : commencer invisible et animer
      setIsReportAnimating(true);
      lastAnimatedTabIdRef.current = tab.id;
      
      // Utiliser requestAnimationFrame pour s'assurer que le DOM est prêt
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          // Attendre que le DOM soit prêt
          animationTimeoutRef.current = setTimeout(() => {
            // Démarrer l'animation de révélation
            setIsReportAnimating(false);
            animationTimeoutRef.current = null;
          }, 150); // Délai court pour démarrer l'animation rapidement
        });
      });
      
    } else if (!hasReport) {
      // Pas encore de rapport, rester invisible
      setIsReportAnimating(true);
    } else if (!isNewTab && hasReport) {
      // Même onglet, pas d'animation
      setIsReportAnimating(false);
    }

    return () => {
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current);
        animationTimeoutRef.current = null;
      }
    };
  }, [tab.id, tab.dynamicAnalysis, tab.query]);

  // Gestion de l'affichage de la scrollbar
  useEffect(() => {
    const analysisElement = analysisRef.current;
    if (!analysisElement) return;

    const handleScroll = () => {
      setShowScrollbar(true);
      
      // Réinitialiser le timeout
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      
      // Cacher après 1.5 secondes d'inactivité
      scrollTimeoutRef.current = setTimeout(() => {
        setShowScrollbar(false);
      }, 1500);
    };

    const handleMouseEnter = () => {
      setShowScrollbar(true);
      // Annuler le timeout si la souris entre
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };

    const handleMouseLeave = () => {
      // Cacher après un court délai quand la souris quitte
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      scrollTimeoutRef.current = setTimeout(() => {
        setShowScrollbar(false);
      }, 500);
    };

    // Vérifier si le contenu est scrollable au montage
    const checkScrollable = () => {
      if (analysisElement.scrollHeight > analysisElement.clientHeight) {
        // Afficher brièvement puis masquer
        setShowScrollbar(true);
        setTimeout(() => {
          // Ne masquer que si la souris n'est pas sur l'élément
          if (!analysisElement.matches(':hover')) {
            setShowScrollbar(false);
          }
        }, 2000);
      } else {
        setShowScrollbar(false);
      }
    };

    // Attendre que le contenu soit chargé
    setTimeout(checkScrollable, 100);
    analysisElement.addEventListener('scroll', handleScroll);
    analysisElement.addEventListener('mouseenter', handleMouseEnter);
    analysisElement.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      analysisElement.removeEventListener('scroll', handleScroll);
      analysisElement.removeEventListener('mouseenter', handleMouseEnter);
      analysisElement.removeEventListener('mouseleave', handleMouseLeave);
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className="flex flex-1 min-h-0 bg-white overflow-hidden relative">
      {/* Zone GAUCHE : Analyse Stratégique Scrollable */}
      <div 
        ref={analysisRef}
        className={`overflow-y-auto bg-white transition-all duration-200 scrollbar-subtle relative ${
          showScrollbar ? 'scrollbar-visible' : 'scrollbar-hidden'
        }`}
        style={{ 
          width: isChatOpen ? `${100 - chatWidth}%` : '100%',
          scrollbarGutter: 'stable'
        }}
      >
        {/* Utiliser DynamicRenderer si une analyse dynamique est disponible avec un layout valide, sinon StrategicAnalysis */}
        <div 
          key={`report-${tab.id}`} // Force re-render quand on change d'onglet
          style={{
            opacity: isReportAnimating ? 0 : 1,
            transform: isReportAnimating ? 'translateY(40px)' : 'translateY(0)',
            clipPath: isReportAnimating ? 'inset(0 0 100% 0)' : 'inset(0 0 0 0)',
            transition: 'opacity 2.5s cubic-bezier(0.25, 0.46, 0.45, 0.94), transform 2.5s cubic-bezier(0.25, 0.46, 0.45, 0.94), clip-path 2.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            willChange: isReportAnimating ? 'opacity, transform, clip-path' : 'auto',
            pointerEvents: isReportAnimating ? 'none' : 'auto', // Empêcher les interactions pendant l'animation
          }}
        >
          {tab.dynamicAnalysis && tab.dynamicAnalysis.analysis && tab.dynamicAnalysis.analysis.layout && tab.dynamicAnalysis.analysis.layout.length > 0 ? (
            <DynamicRenderer config={tab.dynamicAnalysis} />
          ) : (
            <StrategicAnalysis tab={tab} />
          )}
          {/* Bouton PDF discret à la fin de l'analyse - style Quantis */}
          {!isReportAnimating && (tab.dynamicAnalysis?.analysis?.layout?.length || tab.query) && (
            <div className="max-w-6xl mx-auto px-8 pt-12 pb-16 mt-8 border-t border-[#E5E5E5]">
              <div className="flex justify-center">
                <button
                  onClick={async () => {
                    setIsPdfGenerating(true);
                    try {
                      const { captureReportToPdf } = await import('@/lib/pdf/captureReportToPdf');
                      await captureReportToPdf(tab);
                    } finally {
                      setIsPdfGenerating(false);
                    }
                  }}
                  disabled={isPdfGenerating}
                  className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#737373] bg-white border border-[#E5E5E5] rounded-lg hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 hover:text-[#1A1A1A] disabled:opacity-70 disabled:cursor-wait transition-all duration-200"
                  title="Download report as PDF"
                >
                  {isPdfGenerating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2} />
                      Generating...
                    </>
                  ) : (
                    <>
                      <FileDown className="w-3.5 h-3.5" strokeWidth={2} />
                      Download PDF
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Poignée de redimensionnement - Style épuré avec zone de capture élargie */}
      {isChatOpen && (
        <div
          className={`absolute top-0 bottom-0 cursor-col-resize z-20 group ${
            isResizing ? 'bg-[#D4AF37]/20' : ''
          }`}
          style={{ 
            right: `${chatWidth}%`,
            width: '4px',
            marginRight: '-2px' // Pour centrer la zone de capture
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsResizing(true);
          }}
          onDragStart={(e) => {
            e.preventDefault();
          }}
        >
          {/* Ligne visible */}
          <div className={`absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-[#E5E5E5] group-hover:bg-[#D4AF37] transition-colors ${
            isResizing ? 'bg-[#D4AF37]' : ''
          }`} />
          
          {/* Indicateur visuel au hover */}
          <div className={`absolute top-1/2 -translate-y-1/2 -left-2 w-6 h-10 bg-white border border-[#E5E5E5] rounded-md flex items-center justify-center transition-opacity shadow-sm ${
            isResizing ? 'opacity-100 border-[#D4AF37]' : 'opacity-0 group-hover:opacity-100'
          }`}>
            <GripVertical className="w-3 h-3 text-[#737373]" strokeWidth={1.5} />
          </div>
        </div>
      )}

      {/* Zone DROITE : Le CFO Assistant - structure fixe, input toujours visible */}
      {isChatOpen && (
        <div 
          className="bg-white flex flex-col min-h-0 flex-shrink-0 overflow-hidden transition-all duration-200 relative border-l border-[#E5E5E5]"
          style={{ width: `${chatWidth}%` }}
        >
          {/* Barre de navigation verticale pour fermer */}
          <button
            onClick={() => setIsChatOpen(false)}
            className="absolute left-0 top-0 bottom-0 w-4 bg-transparent hover:bg-[#F5F5F5] transition-colors flex items-center justify-center group z-10"
            aria-label="Close chat"
          >
            <ChevronRight className="w-3 h-3 text-[#737373] group-hover:text-[#1A1A1A] transition-colors" strokeWidth={2} />
          </button>
          <div className="pl-4 flex-1 min-h-0 flex flex-col overflow-hidden">
            <CFOAssistant tab={tab} />
          </div>
        </div>
      )}

      {/* Barre pour rouvrir le chat (quand fermé) */}
      {!isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="absolute right-0 top-0 bottom-0 w-4 bg-transparent hover:bg-[#F5F5F5] transition-colors flex items-center justify-center group z-10"
          aria-label="Open chat"
        >
          <ChevronLeft className="w-3 h-3 text-[#737373] group-hover:text-[#1A1A1A] transition-colors" strokeWidth={2} />
        </button>
      )}
    </div>
  );
}
