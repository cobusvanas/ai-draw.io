import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authService, User } from './authService';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      setLoading(false);
      return;
    }
    authService
      .getMe()
      .then(setUser)
      .catch(() => localStorage.removeItem('authToken'))
      .finally(() => setLoading(false));
  }, []);

  const handleAuthResponse = (token: string, user: User) => {
    localStorage.setItem('authToken', token);
    setUser(user);
  };

  const login = async (email: string, password: string) => {
    const { token, user } = await authService.login(email, password);
    handleAuthResponse(token, user);
  };

  const register = async (email: string, password: string, name: string) => {
    const { token, user } = await authService.register(email, password, name);
    handleAuthResponse(token, user);
  };

  const loginWithGoogle = async (credential: string) => {
    const { token, user } = await authService.loginWithGoogle(credential);
    handleAuthResponse(token, user);
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
