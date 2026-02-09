import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type UserRole = 'Global Admin' | 'Client Hub Lead' | 'Team Lead';

interface AuthContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
}

const STORAGE_KEY = 'client_manager_role';

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const normalizeRole = (role: string | null): UserRole | null => {
  if (role === 'Global Admin' || role === 'Client Hub Lead' || role === 'Team Lead') {
    return role;
  }
  if (role === 'Admin') return 'Global Admin';
  if (role === 'Manager') return 'Client Hub Lead';
  if (role === 'Viewer') return 'Team Lead';
  return null;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [role, setRoleState] = useState<UserRole>('Global Admin');

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const normalized = normalizeRole(stored);
    if (normalized) {
      setRoleState(normalized);
    }
  }, []);

  const setRole = (next: UserRole) => {
    setRoleState(next);
    localStorage.setItem(STORAGE_KEY, next);
  };

  const value = useMemo(() => ({ role, setRole }), [role]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
