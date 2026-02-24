'use client';

import { AuthProvider } from '@/contexts/AuthContext';
import { TabsProvider } from '@/contexts/TabsContext';
import { StandaloneFinancialDataProvider } from '@/contexts/FinancialDataContext';

interface DashboardProviderWrapperProps {
  children: React.ReactNode;
  uploadedFiles: File[];
}

/** Wraps dashboard with providers (no login required). */
export function DashboardProviderWrapper({ children, uploadedFiles }: DashboardProviderWrapperProps) {
  return (
    <AuthProvider>
      <StandaloneFinancialDataProvider initialFiles={uploadedFiles}>
        <TabsProvider>{children}</TabsProvider>
      </StandaloneFinancialDataProvider>
    </AuthProvider>
  );
}
