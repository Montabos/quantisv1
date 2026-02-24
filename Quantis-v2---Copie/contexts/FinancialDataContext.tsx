'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';

interface FinancialDataContextType {
  hasFinancialData: boolean;
  uploadedFiles: File[];
  setUploadedFiles: (files: File[]) => void;
  markDataAsUploaded: () => void;
  resetData: () => void;
}

const FinancialDataContext = createContext<FinancialDataContextType | undefined>(undefined);

export function FinancialDataProvider({ children }: { children: ReactNode }) {
  const [hasFinancialData, setHasFinancialData] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const { user, isLoading: authLoading } = useAuth();

  // Reset financial data when user logs in (new session)
  useEffect(() => {
    if (!authLoading) {
      if (user) {
        // When user is logged in, check localStorage
        // If login just happened, localStorage should be empty (cleared in AuthContext)
        const stored = localStorage.getItem('quantis_financial_data');
        if (stored === 'true') {
          setHasFinancialData(true);
        } else {
          // No financial data - reset state
          setHasFinancialData(false);
          setUploadedFiles([]);
        }
      } else {
        // No user - reset everything
        setHasFinancialData(false);
        setUploadedFiles([]);
      }
    }
  }, [user, authLoading]);

  const markDataAsUploaded = () => {
    setHasFinancialData(true);
    localStorage.setItem('quantis_financial_data', 'true');
  };

  const resetData = () => {
    setHasFinancialData(false);
    setUploadedFiles([]);
    localStorage.removeItem('quantis_financial_data');
  };

  return (
    <FinancialDataContext.Provider
      value={{
        hasFinancialData,
        uploadedFiles,
        setUploadedFiles,
        markDataAsUploaded,
        resetData,
      }}
    >
      {children}
    </FinancialDataContext.Provider>
  );
}

export function useFinancialData() {
  const context = useContext(FinancialDataContext);
  if (context === undefined) {
    throw new Error('useFinancialData must be used within a FinancialDataProvider');
  }
  return context;
}

/** Standalone provider for dashboard - no Auth dependency. Use when auth is not required. */
export function StandaloneFinancialDataProvider({
  children,
  initialFiles = [],
}: {
  children: ReactNode;
  initialFiles?: File[];
}) {
  const [hasFinancialData, setHasFinancialData] = useState(initialFiles.length > 0);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>(initialFiles);

  const markDataAsUploaded = () => setHasFinancialData(true);
  const resetData = () => {
    setHasFinancialData(false);
    setUploadedFiles([]);
  };

  return (
    <FinancialDataContext.Provider
      value={{
        hasFinancialData,
        uploadedFiles,
        setUploadedFiles,
        markDataAsUploaded,
        resetData,
      }}
    >
      {children}
    </FinancialDataContext.Provider>
  );
}

