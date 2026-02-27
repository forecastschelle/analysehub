import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

export type UserRole = 'Global Admin' | 'Team Lead';

interface AuthContextType {
  isReady: boolean;
  role: UserRole;
  setRole: (role: UserRole) => void;
  userName: string;
  setUserName: (name: string) => void;
}

const STORAGE_KEY_NAME = 'forecast-hub-user-name';
const STORAGE_KEY_ROLE = 'forecast-hub-user-role';

const VALID_ROLES: UserRole[] = ['Global Admin', 'Team Lead'];

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [role, setRoleState] = useState<UserRole>('Global Admin');
  const [userName, setUserNameState] = useState('');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const storedName = localStorage.getItem(STORAGE_KEY_NAME) ?? '';
    const storedRole = localStorage.getItem(STORAGE_KEY_ROLE) as UserRole | null;
    setUserNameState(storedName.trim());
    if (storedRole && VALID_ROLES.includes(storedRole)) {
      setRoleState(storedRole);
    }
    setIsReady(true);
  }, []);

  const setRole = useCallback((next: UserRole) => {
    setRoleState(next);
    localStorage.setItem(STORAGE_KEY_ROLE, next);
  }, []);

  const setUserName = useCallback((name: string) => {
    const normalized = name.trim();
    setUserNameState(normalized);
    if (normalized) {
      localStorage.setItem(STORAGE_KEY_NAME, normalized);
      return;
    }
    localStorage.removeItem(STORAGE_KEY_NAME);
  }, []);

  const value = useMemo(
    () => ({ isReady, role, setRole, userName, setUserName }),
    [isReady, role, setRole, userName, setUserName],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
