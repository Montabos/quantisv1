'use client';

import { TabsProvider } from '@/contexts/TabsContext';

export function TabsProviderWrapper({ children }: { children: React.ReactNode }) {
  return <TabsProvider>{children}</TabsProvider>;
}

