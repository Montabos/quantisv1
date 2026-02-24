'use client';

import Link from 'next/link';
import { X } from 'lucide-react';

interface TabItem {
  id: string;
  label: string;
}

interface HeaderLandingProps {
  showSaveButton?: boolean;
  onSaveClick?: () => void;
  showNewAnalysis?: boolean;
  onNewAnalysis?: () => void;
  /** Onglets de décision (Dashboard + analyses) */
  tabs?: TabItem[];
  activeTabId?: string;
  onTabSelect?: (id: string) => void;
  onCloseTab?: (id: string) => void;
}

export function HeaderLanding({
  showSaveButton,
  onSaveClick,
  showNewAnalysis,
  onNewAnalysis,
  tabs,
  activeTabId,
  onTabSelect,
  onCloseTab,
}: HeaderLandingProps) {
  const isDashboard = showSaveButton || showNewAnalysis || (tabs && tabs.length > 0);
  const hasTabs = tabs && tabs.length > 0 && onTabSelect;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-[#E5E5E5] bg-white/90 shadow-[0_1px_0_0_rgba(0,0,0,0.03)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo + tagline */}
        <Link
          href="/"
          className="flex items-center gap-3 outline-none ring-[#D4AF37] focus-visible:ring-2 focus-visible:ring-offset-2 rounded-md"
          aria-label="Quantis — Home"
        >
          <span
            className="text-[#1A1A1A]"
            style={{ fontSize: '18px', fontWeight: 600, letterSpacing: '-0.04em' }}
          >
            Quantis
          </span>
          <span className="hidden h-4 w-px bg-[#E5E5E5] sm:block" aria-hidden />
          <span
            className="hidden text-[#737373] sm:inline"
            style={{ fontSize: '13px', fontWeight: 400, letterSpacing: '-0.01em' }}
          >
            Financial dashboard
          </span>
        </Link>

        {/* Tabs (Dashboard + décisions) */}
        {hasTabs && (
          <nav className="flex items-center gap-0.5">
            <button
              onClick={() => onTabSelect!('dashboard')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTabId === 'dashboard'
                  ? 'bg-[#F5F5F5] text-[#1A1A1A]'
                  : 'text-[#737373] hover:bg-[#FAFAFA] hover:text-[#1A1A1A]'
              }`}
            >
              Dashboard
            </button>
            {tabs!.map((tab) => (
              <div key={tab.id} className="flex items-center group">
                <button
                  onClick={() => onTabSelect!(tab.id)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    activeTabId === tab.id
                      ? 'bg-[#F5F5F5] text-[#1A1A1A]'
                      : 'text-[#737373] hover:bg-[#FAFAFA] hover:text-[#1A1A1A]'
                  }`}
                >
                  {tab.label}
                </button>
                {onCloseTab && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onCloseTab(tab.id); }}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-[#E5E5E5] transition-opacity"
                    aria-label={`Close ${tab.label}`}
                  >
                    <X className="w-3 h-3 text-[#737373]" strokeWidth={2} />
                  </button>
                )}
              </div>
            ))}
          </nav>
        )}

        {/* Actions dashboard — masqué si pas de boutons */}
        {isDashboard && (showSaveButton || showNewAnalysis) && (
          <div className="flex items-center gap-3">
            {showNewAnalysis && onNewAnalysis && (
              <button
                type="button"
                onClick={onNewAnalysis}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#737373] transition-colors hover:bg-[#F5F5F5] hover:text-[#1A1A1A]"
                style={{ letterSpacing: '-0.01em' }}
              >
                New analysis
              </button>
            )}
            {showSaveButton && onSaveClick && (
              <button
                type="button"
                onClick={onSaveClick}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#737373] transition-colors hover:bg-[#F5F5F5] hover:text-[#1A1A1A]"
                style={{ letterSpacing: '-0.01em' }}
              >
                Save
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
