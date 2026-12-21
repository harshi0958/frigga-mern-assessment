import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, tokenKey } from "../../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(tokenKey);
    if (!token) {
      setIsLoading(false);
      return;
    }

    apiRequest("/auth/me")
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch(() => {
        localStorage.removeItem(tokenKey);
      })
      .finally(() => setIsLoading(false));
  }, []);

  async function authenticate(path, credentials) {
    const result = await apiRequest(path, { method: "POST", body: credentials });
    localStorage.setItem(tokenKey, result.token);
    setUser(result.user);
  }

  async function login(credentials) {
    await authenticate("/auth/login", credentials);
  }

  async function register(credentials) {
    await authenticate("/auth/register", credentials);
  }

  function logout() {
    localStorage.removeItem(tokenKey);
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
