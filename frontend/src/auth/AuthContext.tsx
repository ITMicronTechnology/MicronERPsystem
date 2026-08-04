import { createContext, useContext, useState, ReactNode } from 'react';
import { LoginResponse } from '../api/types';

interface AuthState {
  user: LoginResponse | null;
  login: (u: LoginResponse) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthState>({ user: null, login: () => {}, logout: () => {} });

function readStored(): LoginResponse | null {
  const token = localStorage.getItem('token');
  const raw = localStorage.getItem('user');
  if (!token || !raw) return null;
  try { return JSON.parse(raw) as LoginResponse; } catch { return null; }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LoginResponse | null>(readStored);

  const login = (u: LoginResponse) => {
    localStorage.setItem('token', u.token);
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
    window.location.href = '/login';
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
