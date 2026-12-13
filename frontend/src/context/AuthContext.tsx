import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { User } from '../api/userApi';
import { fetchMeApi, logoutApi } from '../api/authApi';
import { AUTH_TOKEN_KEY, AUTH_UNAUTHORIZED_EVENT } from '../api/httpClient';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  activeUser: User | null;
  setActiveUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function isTokenExpired(jwt: string): boolean {
  try {
    const parts = jwt.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return true;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => {
    const stored = localStorage.getItem(AUTH_TOKEN_KEY);
    if (stored && isTokenExpired(stored)) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      return null;
    }
    return stored;
  });
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    let cancelled = false;
    async function initAuth() {
      if (token) {
        if (isTokenExpired(token)) {
          clearSession();
          if (!cancelled) setIsLoading(false);
          return;
        }
        try {
          const profile = await fetchMeApi(token);
          if (!cancelled) setUser(profile);
        } catch {
          if (!cancelled) clearSession();
        }
      } else {
        setUser(null);
      }
      if (!cancelled) setIsLoading(false);
    }
    initAuth();
    return () => {
      cancelled = true;
    };
  }, [token, clearSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [clearSession]);

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem(AUTH_TOKEN_KEY, newToken);
    queryClient.clear();
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    if (token) {
      void logoutApi(token);
    }
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        login,
        logout,
        activeUser: user,
        setActiveUser: setUser,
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
