'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  company?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check if user is already authenticated on load
  useEffect(() => {
    const storedUser = localStorage.getItem('quantis_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('quantis_user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    
    // Reset financial data FIRST before login to ensure clean state
    localStorage.removeItem('quantis_financial_data');
    
    // Simulate realistic login delay
    await new Promise(resolve => setTimeout(resolve, 600));
    
    // Create user session
    const user: User = {
      id: `user-${Date.now()}`,
      email: email,
      name: email.split('@')[0]?.split('.').map((n) => n.charAt(0).toUpperCase() + n.slice(1)).join(' ') || 'User',
      company: email.split('@')[1]?.split('.')[0]?.charAt(0).toUpperCase() + email.split('@')[1]?.split('.')[0]?.slice(1) || 'Company',
    };
    
    setUser(user);
    localStorage.setItem('quantis_user', JSON.stringify(user));
    setIsLoading(false);
    
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('quantis_user');
    // Reset financial data state on logout
    localStorage.removeItem('quantis_financial_data');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        logout,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

