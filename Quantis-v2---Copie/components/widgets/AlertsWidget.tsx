'use client';

import { useState, useRef, useEffect } from 'react';
import { AlertCircle, TrendingDown, DollarSign, FileText, AlertTriangle, X, Sparkles } from 'lucide-react';

const alerts = [
  {
    id: '1',
    type: 'critical',
    icon: AlertTriangle,
    title: 'Low liquidity ratio',
    description: 'Current ratio: 0.78 (target: >1.0)',
    amount: '0.78',
    source: 'From balance sheet',
    severity: 'critical',
  },
  {
    id: '2',
    type: 'warning',
    icon: TrendingDown,
    title: 'Gross margin declining',
    description: 'Down 3.2% vs Q3 2023',
    amount: '28.5%',
    source: 'Income statement',
    severity: 'warning',
  },
  {
    id: '3',
    type: 'warning',
    icon: DollarSign,
    title: 'High receivables aging',
    description: '68 days average (industry: 45 days)',
    amount: '145,230 €',
    source: 'Balance sheet',
    severity: 'warning',
  },
];

export function AlertsWidget() {
  const [openAlertId, setOpenAlertId] = useState<string | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        setOpenAlertId(null);
      }
    };

    if (openAlertId) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openAlertId]);

  const getIconColor = (type: string) => {
    switch (type) {
      case 'critical':
        return 'text-red-500';
      case 'warning':
        return 'text-[#D4AF37]';
      case 'info':
        return 'text-blue-500';
      default:
        return 'text-[#737373]';
    }
  };

  const handleAnalyze = (alertId: string) => {
    // TODO: Implement analysis action
    console.log('Analyzing alert:', alertId);
    setOpenAlertId(null);
  };

  return (
    <div className="bg-white rounded-xl border border-[#E5E5E5] p-6 hover:border-[#D4AF37]/40 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-200 h-full min-h-[280px] relative">
      <h3 className="text-[11px] font-medium text-[#737373] uppercase tracking-wider mb-6">Flow & Alerts</h3>
      
      <div className="space-y-2.5">
        {alerts.map((alert, index) => {
          const Icon = alert.icon;
          const isOpen = openAlertId === alert.id;
          return (
            <div key={alert.id} className="relative">
              <div 
                onClick={() => setOpenAlertId(isOpen ? null : alert.id)}
                className={`group relative flex items-center gap-2.5 py-2 px-3 rounded-lg border transition-all duration-200 cursor-pointer ${
                  isOpen 
                    ? 'bg-[#FAFAFA] border-[#D4AF37]/30 shadow-sm' 
                    : 'bg-white border-[#E5E5E5] hover:border-[#D4AF37]/20 hover:bg-[#FAFAFA]/50 hover:shadow-sm'
                }`}
              >
                {/* Icon with background */}
                <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
                  alert.severity === 'critical' 
                    ? 'bg-red-50' 
                    : alert.severity === 'warning'
                    ? 'bg-[#D4AF37]/10'
                    : 'bg-blue-50'
                }`}>
                  <Icon className={`w-4 h-4 ${getIconColor(alert.type)}`} strokeWidth={1.5} />
                </div>
                
                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-[#1A1A1A]" style={{ letterSpacing: '-0.01em' }}>
                    {alert.title}
                  </p>
                  <span className={`text-xs font-semibold ${alert.severity === 'critical' ? 'text-red-600' : 'text-[#1A1A1A]'}`} style={{ letterSpacing: '-0.02em', fontFamily: 'ui-monospace, monospace' }}>
                    {alert.amount}
                  </span>
                </div>

                {/* Indicator dot */}
                {!isOpen && (
                  <div className={`w-1.5 h-1.5 rounded-full ${
                    alert.severity === 'critical' 
                      ? 'bg-red-500' 
                      : alert.severity === 'warning'
                      ? 'bg-[#D4AF37]'
                      : 'bg-blue-500'
                  } opacity-60 group-hover:opacity-100 transition-opacity`} />
                )}
              </div>

              {/* Popup */}
              {isOpen && (
                <div 
                  ref={popupRef}
                  className="absolute left-0 right-0 mt-2 bg-white rounded-xl border border-[#E0E0E0] shadow-xl z-50 p-5 animate-slide-up"
                  style={{ top: '100%' }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        alert.severity === 'critical' 
                          ? 'bg-red-50' 
                          : alert.severity === 'warning'
                          ? 'bg-[#D4AF37]/10'
                          : 'bg-blue-50'
                      }`}>
                        <Icon className={`w-5 h-5 ${getIconColor(alert.type)}`} strokeWidth={1.5} />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-[#1A1A1A] mb-0.5" style={{ letterSpacing: '-0.01em' }}>
                          {alert.title}
                        </h4>
                        <span className={`text-base font-semibold ${alert.severity === 'critical' ? 'text-red-600' : 'text-[#1A1A1A]'}`} style={{ letterSpacing: '-0.02em', fontFamily: 'ui-monospace, monospace' }}>
                          {alert.amount}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenAlertId(null);
                      }}
                      className="p-1.5 rounded-md hover:bg-[#F5F5F5] transition-colors text-[#737373] hover:text-[#1A1A1A]"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                  
                  <p className="text-xs text-[#737373] mb-4 leading-relaxed pl-13">
                    {alert.description}
                  </p>
                  
                  <div className="flex items-center justify-between pt-4 border-t border-[#F5F5F5]">
                    <span className="text-[10px] text-[#737373] font-medium uppercase tracking-wider">
                      {alert.source}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAnalyze(alert.id);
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
        })}
      </div>
    </div>
  );
}

