import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { api, ApiError } from '../lib/api';
import { LoginResponse, Tokens, User } from '../types';

interface AuthContextValue {
  user: User | null;
  tokens: Tokens | null;
  loading: boolean;
  login: (emailOrUsername: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = 'wf-admin-auth';

const persistState = (value: { user: User; tokens: Tokens }) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
};

const readState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as { user: User; tokens: Tokens };
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokens] = useState<Tokens | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshPromise, setRefreshPromise] = useState<Promise<void> | null>(null);

  useEffect(() => {
    const stored = readState();
    if (stored) {
      setUser(stored.user);
      setTokens(stored.tokens);
    }
    setLoading(false);
  }, []);

  const handleAuthSuccess = useCallback((payload: LoginResponse) => {
    setUser(payload.user);
    setTokens(payload.tokens);
    persistState({ user: payload.user, tokens: payload.tokens });
  }, []);

  const login = useCallback(async (emailOrUsername: string, password: string) => {
    const result = await api.login(emailOrUsername, password);
    handleAuthSuccess(result.data);
  }, [handleAuthSuccess]);

  const logout = useCallback(() => {
    setUser(null);
    setTokens(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const refresh = useCallback(async () => {
    if (!tokens?.refreshToken) {
      logout();
      return;
    }

    if (refreshPromise) {
      return refreshPromise;
    }

    const promise = (async () => {
      try {
        const data = await api.refresh(tokens.refreshToken);
        const nextTokens = data.data;
        setTokens(nextTokens);
        if (user) {
          persistState({ user, tokens: nextTokens });
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          logout();
        }
        throw error;
      } finally {
        setRefreshPromise(null);
      }
    })();

    setRefreshPromise(promise);
    return promise;
  }, [tokens, user, logout, refreshPromise]);

  const value = useMemo(
    () => ({
      user,
      tokens,
      loading,
      login,
      logout,
      refresh,
    }),
    [user, tokens, loading, login, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

