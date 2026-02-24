'use client';

import { useState } from 'react';
import { HeaderLanding } from '@/components/landing/HeaderLanding';
import { FooterLanding } from '@/components/landing/FooterLanding';
import { LandingScreen } from '@/components/landing/LandingScreen';
import { AnalysisProgressLanding } from '@/components/landing/AnalysisProgressLanding';
import { SaveDashboardModal } from '@/components/dashboard/SaveDashboardModal';
import { DashboardProviderWrapper } from '@/components/DashboardProviderWrapper';
import { DashboardHeader } from '@/components/DashboardHeader';
import { BentoGrid } from '@/components/BentoGrid';
import { DecisionMode } from '@/components/DecisionMode';
import { Sidebar } from '@/components/Sidebar';
import { useTabs } from '@/contexts/TabsContext';
import type { QuantisMapResponse } from '@/types/quantis-api';

function DashboardContent({
  onNewAnalysis,
  saveModalOpen,
  onSaveClick,
  onSaveClose,
}: {
  onNewAnalysis: () => void;
  saveModalOpen: boolean;
  onSaveClick: () => void;
  onSaveClose: () => void;
}) {
  const { activeTabId, decisionTabs, setActiveTab, closeTab } = useTabs();
  const activeTab = decisionTabs.find((tab) => tab.id === activeTabId);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const headerProps = {
    showSaveButton: true,
    onSaveClick,
    showNewAnalysis: true,
    onNewAnalysis,
    tabs: decisionTabs.map((t) => ({ id: t.id, label: t.label })),
    activeTabId,
    onTabSelect: setActiveTab,
    onCloseTab: closeTab,
  };

  const mainPaddingLeft = sidebarCollapsed ? 'pl-16' : 'pl-64';

  // Decision tab active: show DecisionMode with CFO Assistant
  if (activeTabId !== 'dashboard' && activeTab) {
    return (
      <div className="h-screen flex flex-col bg-[#FAFAFA] overflow-hidden">
        <HeaderLanding {...headerProps} />
        <Sidebar onCollapseChange={setSidebarCollapsed} />
        <main className={`flex-1 flex flex-col min-h-0 overflow-hidden pt-14 pb-16 transition-[padding] duration-200 ${mainPaddingLeft}`}>
          <div className="flex-1 min-h-0 flex overflow-hidden">
            <DecisionMode tab={activeTab} />
          </div>
        </main>
        <FooterLanding />
        <SaveDashboardModal isOpen={saveModalOpen} onClose={onSaveClose} />
      </div>
    );
  }

  // Dashboard view: sidebar + barre centrale + KPIs
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA]">
      <HeaderLanding {...headerProps} />
      <Sidebar onCollapseChange={setSidebarCollapsed} />
      <main className={`flex-1 flex flex-col overflow-y-auto pt-14 pb-16 transition-[padding] duration-200 ${mainPaddingLeft}`}>
        <div className="relative flex-1 min-h-0">
          <div className="relative mx-auto w-full max-w-5xl px-4 sm:px-6">
            {/* Hero section — layout horizontal comme la landing */}
            <section className="pt-12 pb-10">
              <div className="flex flex-col items-center gap-0 md:flex-row md:items-center md:gap-12 md:text-left">
                <div className="flex flex-1 flex-col text-center md:max-w-xl md:text-left">
                  <h1
                    className="mb-3 text-4xl font-semibold leading-tight text-[#1A1A1A] md:text-5xl md:leading-[1.15]"
                    style={{ letterSpacing: '-0.03em' }}
                  >
                    Ask your questions
                  </h1>
                  <div className="mx-auto mb-4 h-px w-12 bg-[#D4AF37] md:mx-0" />
                  <p
                    className="mb-2 text-base text-[#737373] md:text-lg"
                    style={{ letterSpacing: '-0.01em' }}
                  >
                    Analyze your data — KPIs · Value creation
                  </p>
                </div>
                <div className="mt-8 w-full flex-shrink-0 md:mt-0 md:flex-1 md:min-w-0">
                  <DashboardHeader variant="hero" />
                </div>
              </div>
            </section>
            {/* KPIs et widgets */}
            <section className="pb-16">
              <DashboardHeader variant="kpis-only" />
              <BentoGrid />
            </section>
          </div>
        </div>
      </main>
      <FooterLanding />
      <SaveDashboardModal isOpen={saveModalOpen} onClose={onSaveClose} />
    </div>
  );
}

export default function Home() {
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [apiResult, setApiResult] = useState<QuantisMapResponse | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  const handleFilesUploaded = (files: File[]) => {
    setUploadedFiles(files);
    setIsAnalyzing(true);
  };

  const handleAnalysisComplete = (result: QuantisMapResponse) => {
    setApiResult((prev) => prev ?? result);
    setIsAnalyzing(false);
    setHasAnalyzed(true);
  };

  const handleAnalysisError = () => {
    setIsAnalyzing(false);
  };

  const handleNewAnalysis = () => {
    setHasAnalyzed(false);
    setApiResult(null);
  };

  // Landing: no analysis yet
  if (!hasAnalyzed && !isAnalyzing) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFAFA]">
        <HeaderLanding />
        <main className="flex min-h-0 flex-1 flex-col pt-14 pb-16">
          <LandingScreen onFilesUploaded={handleFilesUploaded} />
        </main>
        <FooterLanding />
      </div>
    );
  }

  // Analysis in progress
  if (isAnalyzing) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFAFA]">
        <HeaderLanding />
        <main className="flex min-h-0 flex-1 flex-col pt-14 pb-16">
          <LandingScreen onFilesUploaded={handleFilesUploaded} />
        </main>
        <FooterLanding />
        <AnalysisProgressLanding
          files={uploadedFiles}
          onComplete={handleAnalysisComplete}
          onError={handleAnalysisError}
        />
      </div>
    );
  }

  // Dashboard with sidebar, BentoGrid, DecisionMode, CFO Assistant
  return (
    <DashboardProviderWrapper uploadedFiles={uploadedFiles}>
      <DashboardContent
        onNewAnalysis={handleNewAnalysis}
        saveModalOpen={saveModalOpen}
        onSaveClick={() => setSaveModalOpen(true)}
        onSaveClose={() => setSaveModalOpen(false)}
      />
    </DashboardProviderWrapper>
  );
}
