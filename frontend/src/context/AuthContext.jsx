import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'medislot-auth';
const VALID_ROLES = ['patient', 'doctor'];

function readStoredAuth() {
  if (typeof window === 'undefined') return null;

  const storedAuth = window.localStorage.getItem(STORAGE_KEY);
  if (!storedAuth) return null;

  let parsedAuth;
  try {
    parsedAuth = JSON.parse(storedAuth);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    console.warn('Discarding invalid MediSlot authentication data.');
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }

  if (
    typeof parsedAuth?.token === 'string'
    && parsedAuth.token.length > 0
    && parsedAuth.user
    && VALID_ROLES.includes(parsedAuth.role)
  ) {
    return parsedAuth;
  }

  console.warn('Discarding incomplete MediSlot authentication data.');
  window.localStorage.removeItem(STORAGE_KEY);
  return null;
}

function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  useEffect(() => {
    if (auth) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, [auth]);

  const login = useCallback(({ email, role = 'patient' }) => {
    if (!VALID_ROLES.includes(role)) {
      throw new Error('Choose a valid MediSlot account role.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const localName = normalizedEmail.split('@')[0].replace(/[._-]/g, ' ');
    const name = localName.replace(/\b\w/g, (letter) => letter.toUpperCase());
    const token = window.crypto?.randomUUID?.() ?? `medislot-demo-${Date.now()}`;

    setAuth({
      user: { name, email: normalizedEmail },
      token,
      role,
    });
  }, []);

  const logout = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setAuth(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: auth?.user ?? null,
        token: auth?.token ?? null,
        role: auth?.role ?? null,
        login,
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
