'use client';

import { AuthProvider } from '@/contexts/AuthContext';
import { TabsProvider } from '@/contexts/TabsContext';
import { FinancialDataProvider } from '@/contexts/FinancialDataContext';

export function AuthProviderWrapper({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <FinancialDataProvider>
        <TabsProvider>{children}</TabsProvider>
      </FinancialDataProvider>
    </AuthProvider>
  );
}



