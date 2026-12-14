import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/auth';
import { getToken, setToken, onSessionExpired } from '../api/session';
import { useToast } from '../design';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const toast = useToast();
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(() => !getToken());

  const applySession = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setTokenState(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    applySession(null, null);
  }, [applySession]);

  // Validate a persisted token once on load.
  useEffect(() => {
    let active = true;
    const stored = getToken();
    if (!stored) {
      setReady(true);
      return undefined;
    }
    authApi
      .me()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch(() => {
        if (active) applySession(null, null);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [applySession]);

  // 401 from any authenticated call: log out and tell the user.
  useEffect(
    () =>
      onSessionExpired(() => {
        applySession(null, null);
        toast.info('Session expired — please log in again');
      }),
    [applySession, toast]
  );

  const login = useCallback(
    async (email, password) => {
      const res = await authApi.login(email, password);
      applySession(res.token, res.user);
      return res.user;
    },
    [applySession]
  );

  const register = useCallback(
    async ({ email, password, displayName }) => {
      const res = await authApi.register({ email, password, displayName });
      applySession(res.token, res.user);
      return res.user;
    },
    [applySession]
  );

  const isRole = useCallback((...roles) => !!user && roles.includes(user.role), [user]);

  const value = useMemo(
    () => ({ user, token, ready, login, register, logout, isRole }),
    [user, token, ready, login, register, logout, isRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
