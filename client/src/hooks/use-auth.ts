/**
 * Authentication Hook for RAH-YAB
 * Manages user authentication state, login, register, and token management
 */

import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { User, AuthTokens, LoginForm, RegisterForm, AuthResult } from '@/types/rahyab';

interface AuthContextType {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginForm) => Promise<AuthResult>;
  logout: () => void;
  refreshTokens: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export function useAuthProvider(): AuthContextType {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user && !!tokens;

  // Save tokens to localStorage
  const saveTokens = useCallback((authTokens: AuthTokens) => {
    setTokens(authTokens);
    setUser(authTokens.user);
    localStorage.setItem('rahyab_access_token', authTokens.accessToken);
    localStorage.setItem('rahyab_refresh_token', authTokens.refreshToken);
    localStorage.setItem('rahyab_user', JSON.stringify(authTokens.user));
  }, []);

  // Clear authentication data
  const clearAuth = useCallback(() => {
    setUser(null);
    setTokens(null);
    localStorage.removeItem('rahyab_access_token');
    localStorage.removeItem('rahyab_refresh_token');
    localStorage.removeItem('rahyab_user');
    queryClient.clear();
  }, [queryClient]);

  // Load tokens from localStorage on init
  useEffect(() => {
    const loadAuthFromStorage = async () => {
      try {
        const accessToken = localStorage.getItem('rahyab_access_token');
        const refreshToken = localStorage.getItem('rahyab_refresh_token');
        const storedUser = localStorage.getItem('rahyab_user');

        if (accessToken && refreshToken && storedUser) {
          const user = JSON.parse(storedUser);
          
          // Validate token with server
          const response = await fetch('/api/auth/validate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ token: accessToken })
          });

          const validation = await response.json();

          if (validation.valid) {
            setTokens({
              accessToken,
              refreshToken,
              expiresIn: 24 * 60 * 60 * 1000, // 24 hours
              user
            });
            setUser(user);
          } else {
            // Try to refresh tokens
            const refreshSuccess = await attemptTokenRefresh(refreshToken);
            if (!refreshSuccess) {
              clearAuth();
            }
          }
        }
      } catch (error) {
        console.error('Error loading auth from storage:', error);
        clearAuth();
      } finally {
        setIsLoading(false);
      }
    };

    loadAuthFromStorage();
  }, [clearAuth]);

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginForm): Promise<AuthResult> => {
      const response = await apiRequest('POST', '/api/auth/login', credentials);
      return await response.json();
    },
    onSuccess: (result) => {
      if (result.success && result.tokens) {
        saveTokens(result.tokens);
      }
    }
  });

  // No register functionality needed - only default user mgr/8679

  // Token refresh helper
  const attemptTokenRefresh = useCallback(async (refreshToken: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken })
      });

      const result = await response.json();

      if (result.success && result.tokens) {
        saveTokens(result.tokens);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  }, [saveTokens]);

  // Refresh tokens function
  const refreshTokens = useCallback(async (): Promise<boolean> => {
    const refreshToken = localStorage.getItem('rahyab_refresh_token');
    if (!refreshToken) return false;

    return await attemptTokenRefresh(refreshToken);
  }, [attemptTokenRefresh]);

  // Login function
  const login = useCallback(async (credentials: LoginForm): Promise<AuthResult> => {
    const result = await loginMutation.mutateAsync(credentials);
    return result;
  }, [loginMutation]);

  // No register function needed

  // Logout function
  const logout = useCallback(async () => {
    try {
      // Inform server about logout
      const accessToken = localStorage.getItem('rahyab_access_token');
      if (accessToken) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        });
      }
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  // Auto-refresh tokens before expiry
  useEffect(() => {
    if (!tokens) return;

    const refreshTime = tokens.expiresIn - (5 * 60 * 1000); // Refresh 5 minutes before expiry
    const timeoutId = setTimeout(() => {
      refreshTokens();
    }, refreshTime);

    return () => clearTimeout(timeoutId);
  }, [tokens, refreshTokens]);

  return {
    user,
    tokens,
    isAuthenticated,
    isLoading,
    login,
    logout,
    refreshTokens
  };
}

export { AuthContext };