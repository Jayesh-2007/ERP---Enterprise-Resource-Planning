import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TOKEN_STORAGE_KEY } from '../api/client.js';
import { fetchMeApi, loginApi, signupApi } from '../api/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await fetchMeApi();
      setUser(res.user);
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (credentials) => {
    const res = await loginApi(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    setUser(res.user);
    return res.user;
  };

  const signup = async (payload) => {
    const res = await signupApi(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
  };

  const isSystemAdmin = user?.roleType === 'system_admin';

  const canAccessModule = useCallback(
    (moduleName, action = 'view') => {
      if (!user) return false;
      if (user.roleType === 'system_admin') return true;
      const perm = user.moduleAccess?.[moduleName];
      if (!perm || perm.level === 'None') return false;
      if (perm.level === 'Admin') return true;
      return Boolean(perm.actions?.[action]);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isSystemAdmin,
        canAccessModule,
        login,
        signup,
        logout,
        refreshMe: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
