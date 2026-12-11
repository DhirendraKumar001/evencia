import { useCallback, useEffect, useMemo, useState } from "react";
import { authService } from "../services/auth.service";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() =>
    localStorage.getItem("evencia_token"),
  );
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));

  const acceptSession = useCallback((session) => {
    localStorage.setItem("evencia_token", session.token);
    setToken(session.token);
    setUser(session.user);
  }, []);

  useEffect(() => {
    if (!token) return;

    authService
      .me(token)
      .then(setUser)
      .catch(() => {
        localStorage.removeItem("evencia_token");
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const login = useCallback(
    async (credentials) => {
      acceptSession(await authService.login(credentials));
    },
    [acceptSession],
  );
  const register = useCallback(
    async (details) => {
      acceptSession(await authService.register(details));
    },
    [acceptSession],
  );
  const logout = useCallback(() => {
    localStorage.removeItem("evencia_token");
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout }),
    [user, token, loading, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
