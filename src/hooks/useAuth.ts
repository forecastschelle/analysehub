import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY_HASH = 'forecast-hub-pw-hash';
const STORAGE_KEY_SESSION = 'forecast-hub-authenticated';
const DEFAULT_PASSWORD = 'echseausführen';

async function sha256(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isReady, setIsReady] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);

  // Initialize: check session and ensure default password is set
  useEffect(() => {
    async function init() {
      // Ensure a password hash exists (set default on first run)
      let storedHash = localStorage.getItem(STORAGE_KEY_HASH);
      if (!storedHash) {
        storedHash = await sha256(DEFAULT_PASSWORD);
        localStorage.setItem(STORAGE_KEY_HASH, storedHash);
      }
      setHasPassword(true);

      // Check active session
      const session = sessionStorage.getItem(STORAGE_KEY_SESSION);
      if (session === 'true') {
        setIsAuthenticated(true);
      }
      setIsReady(true);
    }
    init();
  }, []);

  const login = useCallback(async (password: string): Promise<boolean> => {
    const inputHash = await sha256(password);
    const storedHash = localStorage.getItem(STORAGE_KEY_HASH);
    if (inputHash === storedHash) {
      setIsAuthenticated(true);
      sessionStorage.setItem(STORAGE_KEY_SESSION, 'true');
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    sessionStorage.removeItem(STORAGE_KEY_SESSION);
  }, []);

  const changePassword = useCallback(async (oldPassword: string, newPassword: string): Promise<boolean> => {
    const oldHash = await sha256(oldPassword);
    const storedHash = localStorage.getItem(STORAGE_KEY_HASH);
    if (oldHash !== storedHash) return false;

    const newHash = await sha256(newPassword);
    localStorage.setItem(STORAGE_KEY_HASH, newHash);
    return true;
  }, []);

  return { isAuthenticated, isReady, hasPassword, login, logout, changePassword };
}
