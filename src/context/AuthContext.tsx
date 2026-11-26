import React, { createContext, useContext, useState, useCallback } from 'react';
import type { User } from '../types';
import { useApp } from './AppContext';
import { loadAuthUserId, saveAuthUserId } from '../store/storage';

interface AuthContextValue {
  currentUser: User | null;
  login: (email: string, password: string) => { ok: boolean; error?: string; user?: User };
  loginAsUserId: (userId: string) => User | null;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { state } = useApp();
  const [userId, setUserId] = useState<string | null>(() => loadAuthUserId());

  const currentUser = userId ? state.users.find((u) => u.id === userId) ?? null : null;

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const found = state.users.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password,
      );
      if (!found) {
        return { ok: false, error: 'Invalid email or password. Try one of the demo accounts below.' };
      }
      setUserId(found.id);
      saveAuthUserId(found.id);
      return { ok: true, user: found };
    },
    [state.users],
  );

  const loginAsUserId = useCallback(
    (targetId: string) => {
      const found = state.users.find((u) => u.id === targetId) ?? null;
      if (found) {
        setUserId(found.id);
        saveAuthUserId(found.id);
      }
      return found;
    },
    [state.users],
  );

  const logout = useCallback(() => {
    setUserId(null);
    saveAuthUserId(null);
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, login, loginAsUserId, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
