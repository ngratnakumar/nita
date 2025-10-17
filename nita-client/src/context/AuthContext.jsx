import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient, { setAccessToken, setUnauthorizedHandler } from '../services/apiClient.js';

const AuthContext = createContext(null);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessTokenState] = useState(() => localStorage.getItem('accessToken'));
  const [refreshToken, setRefreshTokenState] = useState(() => localStorage.getItem('refreshToken'));
  const [onboardingStatus, setOnboardingStatus] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const persistTokens = useCallback((nextAccessToken, nextRefreshToken) => {
    setAccessTokenState(nextAccessToken);
    setRefreshTokenState(nextRefreshToken);
    if (nextAccessToken) {
      localStorage.setItem('accessToken', nextAccessToken);
      setAccessToken(nextAccessToken);
    } else {
      localStorage.removeItem('accessToken');
      setAccessToken(null);
    }
    if (nextRefreshToken) {
      localStorage.setItem('refreshToken', nextRefreshToken);
    } else {
      localStorage.removeItem('refreshToken');
    }
  }, []);

  const clearSession = useCallback(() => {
    persistTokens(null, null);
    setUser(null);
    setOnboardingStatus(null);
  }, [persistTokens]);

  const bootstrapSession = useCallback(async () => {
    try {
      const { data } = await apiClient.get('/auth/session');
      setUser(data.user);
      setOnboardingStatus(data.onboardingStatus);
    } catch (error) {
      clearSession();
    }
  }, [clearSession]);

  useEffect(() => {
    const initialise = async () => {
      if (!accessToken) {
        setIsAuthReady(true);
        return;
      }
      setAccessToken(accessToken);
      try {
        await bootstrapSession();
      } finally {
        setIsAuthReady(true);
      }
    };
    initialise();
  }, [accessToken, bootstrapSession]);

  const login = useCallback(async (payload) => {
    const { data } = await apiClient.post('/user/login', payload);
    persistTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    setOnboardingStatus(data.onboardingStatus ?? null);
    return data.user;
  }, [persistTokens]);

  const register = useCallback(async (payload) => {
    await apiClient.post('/user/register', payload);
  }, []);

  const verifyEmail = useCallback(async (payload) => {
    await apiClient.post('/user/verify-email', payload);
  }, []);

  const refresh = useCallback(async () => {
    if (!refreshToken) {
      clearSession();
      return null;
    }
    try {
      const { data } = await apiClient.post('/auth/token', { refreshToken });
      persistTokens(data.accessToken, data.refreshToken ?? refreshToken);
      return data.accessToken;
    } catch (error) {
      clearSession();
      return null;
    }
  }, [refreshToken, clearSession, persistTokens]);

  const fetchProfile = useCallback(async () => {
    const { data } = await apiClient.get('/user/profile');
    setUser(data.user);
    setOnboardingStatus(data.onboardingStatus ?? null);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      // ignore network errors when logging out
    }
    clearSession();
  }, [clearSession]);

  useEffect(() => {
    setUnauthorizedHandler(async (error) => {
      const originalRequest = error.config || {};
      if (!refreshToken) {
        clearSession();
        return Promise.reject(error);
      }
      if (originalRequest._retry) {
        clearSession();
        return Promise.reject(error);
      }
      const nextToken = await refresh();
      if (!nextToken) {
        return Promise.reject(error);
      }
      originalRequest._retry = true;
      originalRequest.headers = {
        ...originalRequest.headers,
        Authorization: `Bearer ${nextToken}`,
      };
      return apiClient(originalRequest);
    });
    return () => setUnauthorizedHandler(null);
  }, [refreshToken, refresh, clearSession]);

  const value = useMemo(
    () => ({
      user,
      setUser,
      accessToken,
      refreshToken,
      isAuthenticated: Boolean(accessToken && user),
      isAuthReady,
      login,
      logout,
      register,
      verifyEmail,
      refresh,
      fetchProfile,
      onboardingStatus,
      isOnboardingPending:
        onboardingStatus === 'pending' ||
        onboardingStatus === 'awaiting_approval' ||
        onboardingStatus === 'awaiting_authority' ||
        onboardingStatus === 'verified',
      setOnboardingStatus,
    }),
    [
      user,
      accessToken,
      refreshToken,
      onboardingStatus,
      isAuthReady,
      login,
      logout,
      register,
      verifyEmail,
      refresh,
      fetchProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export { AuthProvider, useAuth };
