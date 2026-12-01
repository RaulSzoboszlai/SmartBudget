import { createContext, useContext, useState } from 'react';
import { auth as authApi } from '../api';
import {
  clearAuthStorage,
  getStoredUser,
  getToken,
  setAuthStorage,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getToken());
  const [user, setUser] = useState(() => getStoredUser());

  async function login(email, password) {
    const data = await authApi.login({ email, password });
    setAuthStorage(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function verify(email, code) {
    const data = await authApi.verify({ email, code });
    setAuthStorage(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    clearAuthStorage();
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        login,
        verify,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
