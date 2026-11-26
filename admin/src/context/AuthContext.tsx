import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiClient } from '../lib/api';
import { queryClient } from '../lib/queryClient';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshProfile = useCallback(async () => {
    try {
      // Call protected auth verification endpoint with HTTP-only cookies
      const response = await apiClient.get<any, any>('/auth/me');
      const payload = response.data?.data || response.data;
      if (payload && payload.id) {
        setUser(payload);
      } else {
        queryClient.cancelQueries();
        queryClient.clear();
        setUser(null);
      }
    } catch {
      queryClient.cancelQueries();
      queryClient.clear();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email: string, password: string): Promise<User> => {
    // Purge any lingering queries or in-flight requests from prior session before authenticating new account
    queryClient.cancelQueries();
    queryClient.clear();

    // Post to backend login endpoint - cookies set automatically by browser
    const response = await apiClient.post<any, any>(
      '/auth/login',
      { email, password },
    );
    const payload = response.data?.data || response.data;
    const authenticatedUser = payload?.user || payload;
    if (!authenticatedUser || !authenticatedUser.id) {
      throw new Error('User data not found in response');
    }
    setUser(authenticatedUser);
    return authenticatedUser;
  };

  const logout = async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network errors during logout and clear local state
    } finally {
      queryClient.cancelQueries();
      queryClient.clear();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
