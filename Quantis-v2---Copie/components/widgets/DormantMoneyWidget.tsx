'use client';

import { useState, useRef, useEffect } from 'react';
import { TrendingUp, X, Sparkles } from 'lucide-react';

export function DormantMoneyWidget() {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  
  const amount = 24000;
  const insight = 'Slow-moving inventory detected';
  const description = 'Your inventory rotation is currently 68 days, which is 23 days above the industry average of 45 days. This represents €24,000 in dormant cash that could be freed up.';
  const source = 'From balance sheet analysis';
  
  // Données pour le sparkline (mini-graphique)
  const sparklineData = [20, 25, 22, 28, 30, 27, 32, 28, 35, 32, 38, 35];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        setIsPopupOpen(false);
      }
    };

    if (isPopupOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isPopupOpen]);

  const handleAnalyze = () => {
    // TODO: Implement analysis action
    console.log('Analyzing dormant cash');
    setIsPopupOpen(false);
  };

  return (
    <div className="bg-white rounded-xl border border-[#E5E5E5] p-6 hover:border-[#D4AF37]/40 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-200 cursor-pointer h-full min-h-[280px] group relative">
      <div 
        onClick={() => setIsPopupOpen(true)}
        className="flex items-center justify-between h-full gap-6"
      >
        {/* Partie gauche : Chiffre et insight */}
        <div className="flex-1 min-w-0">
          <h3 className="text-[11px] font-medium text-[#737373] uppercase tracking-wider mb-5">Dormant Cash</h3>
          <div className="mb-5">
            <span className="text-4xl font-semibold text-[#1A1A1A] block group-hover:text-[#D4AF37] transition-colors duration-200" style={{ letterSpacing: '-0.03em', fontFamily: 'ui-monospace, monospace' }}>
              {amount.toLocaleString('en-US')} €
            </span>
          </div>
          <p className="text-xs font-medium text-[#737373] flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 text-[#D4AF37] flex-shrink-0" strokeWidth={1.5} />
            <span style={{ letterSpacing: '-0.01em' }}>{insight}</span>
          </p>
        </div>
        
        {/* Partie droite : Sparkline - Style Notion ultra-minimaliste */}
        <div className="flex-shrink-0 flex items-center justify-end">
          <svg width="120" height="60" className="text-[#D4AF37]">
            <defs>
              <linearGradient id="sparklineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polyline
              points={sparklineData.map((value, index) => {
                const x = (index / (sparklineData.length - 1)) * 100 + 10;
                const y = 50 - (value / 40) * 40;
                return `${x},${y}`;
              }).join(' ')}
              fill="url(#sparklineGradient)"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-300"
            />
          </svg>
        </div>
      </div>

      {/* Popup */}
      {isPopupOpen && (
        <div 
          ref={popupRef}
          className="absolute inset-0 bg-white rounded-xl border border-[#E0E0E0] shadow-xl z-50 p-5 animate-slide-up"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-[#D4AF37]" strokeWidth={1.5} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#1A1A1A] mb-0.5" style={{ letterSpacing: '-0.01em' }}>
                  Dormant Cash
                </h4>
                <span className="text-2xl font-semibold text-[#1A1A1A]" style={{ letterSpacing: '-0.02em', fontFamily: 'ui-monospace, monospace' }}>
                  {amount.toLocaleString('en-US')} €
                </span>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsPopupOpen(false);
              }}
              className="p-1.5 rounded-md hover:bg-[#F5F5F5] transition-colors text-[#737373] hover:text-[#1A1A1A]"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
          
          <p className="text-xs text-[#737373] mb-4 leading-relaxed pl-13">
            {description}
          </p>
          
          <div className="flex items-center justify-between pt-4 border-t border-[#F5F5F5]">
            <span className="text-[10px] text-[#737373] font-medium uppercase tracking-wider">
              {source}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleAnalyze();
              }}
              className="px-4 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#B8941F] text-white text-xs font-medium transition-all duration-150 flex items-center gap-2 shadow-sm hover:shadow-md"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />
              Analyze
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

