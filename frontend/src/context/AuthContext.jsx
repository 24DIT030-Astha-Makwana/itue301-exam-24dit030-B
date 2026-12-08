import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const AuthContext = createContext(null);
const STORAGE_KEY = 'medislot-auth';
const VALID_ROLES = ['patient', 'doctor'];

function decodeJwtPayload(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = window.atob(padded);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isValidActiveJwt(token) {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.id !== 'string' || !VALID_ROLES.includes(payload.role)) {
    return false;
  }
  if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
    return false;
  }
  return true;
}

function clearAllAuthStorage() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
  window.sessionStorage.removeItem(STORAGE_KEY);
}

function persistStoredAuth(authRecord, rememberMe) {
  if (typeof window === 'undefined') return;
  clearAllAuthStorage();
  if (!authRecord) return;
  const targetStorage = rememberMe ? window.localStorage : window.sessionStorage;
  targetStorage.setItem(STORAGE_KEY, JSON.stringify(authRecord));
}

function readStoredAuth() {
  if (typeof window === 'undefined') return null;

  const localRaw = window.localStorage.getItem(STORAGE_KEY);
  const sessionRaw = window.sessionStorage.getItem(STORAGE_KEY);
  const rawValue = localRaw || sessionRaw;
  if (!rawValue) return null;

  let parsedAuth;
  try {
    parsedAuth = JSON.parse(rawValue);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    clearAllAuthStorage();
    return null;
  }

  if (
    isValidActiveJwt(parsedAuth?.token)
    && parsedAuth.user
    && typeof parsedAuth.user === 'object'
    && VALID_ROLES.includes(parsedAuth.role)
  ) {
    return {
      ...parsedAuth,
      rememberMe: Boolean(localRaw || parsedAuth.rememberMe),
    };
  }

  clearAllAuthStorage();
  return null;
}

export function getDefaultRouteForRole(role) {
  if (role === 'doctor') return '/doctor';
  if (role === 'patient') return '/my-appointments';
  return '/';
}

function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  useEffect(() => {
    if (auth) {
      persistStoredAuth(auth, auth.rememberMe !== false);
    } else {
      clearAllAuthStorage();
    }
  }, [auth]);

  const applySession = useCallback((payload, rememberMe) => {
    const data = payload?.data ?? payload;
    const token = data?.token;
    const user = data?.user;
    const role = user?.role;

    if (!isValidActiveJwt(token) || !user || !VALID_ROLES.includes(role)) {
      throw new Error('The server returned an invalid authentication session.');
    }

    const nextAuth = {
      user,
      token,
      role,
      rememberMe: Boolean(rememberMe),
    };
    persistStoredAuth(nextAuth, nextAuth.rememberMe);
    setAuth(nextAuth);
    return nextAuth;
  }, []);

  const login = useCallback(async ({ email, password, rememberMe = true }) => {
    const payload = await apiRequest('auth/login', {
      method: 'POST',
      body: {
        email: String(email || '').trim().toLowerCase(),
        password: String(password || ''),
      },
    });
    return applySession(payload, rememberMe);
  }, [applySession]);

  const register = useCallback(async ({ name, email, phone, password, rememberMe = true }) => {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const payload = await apiRequest('auth/register', {
      method: 'POST',
      body: {
        name: String(name || '').trim(),
        email: normalizedEmail,
        phone: String(phone || '').trim(),
        password: String(password || ''),
      },
    });

    const data = payload?.data ?? payload;
    if (data?.token) {
      return applySession(payload, rememberMe);
    }

    return login({ email: normalizedEmail, password, rememberMe });
  }, [applySession, login]);

  const logout = useCallback(() => {
    clearAllAuthStorage();
    setAuth(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: auth?.user ?? null,
        token: auth?.token ?? null,
        role: auth?.role ?? null,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}

export { AuthProvider, useAuth };
