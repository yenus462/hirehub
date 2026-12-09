import { useState, useEffect, useCallback, useMemo } from "react";
import { AuthContext } from "./authContext";
import { loginRequest, registerRequest, meRequest } from "../services/auth";
import { setUnauthorizedHandler } from "../services/api";
import { getToken, setToken, clearToken } from "../utils/tokenStorage";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // If a token is stored, we must check it before knowing who the user is
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  // If any later request gets a 401, end the session
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearToken();
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // On first load: restore the session from the stored token
  useEffect(() => {
    if (!getToken()) return undefined;

    let cancelled = false;
    meRequest()
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch((error) => {
        // Only a rejected token ends the session. If the server is just unreachable, keep the token.
        const status = error.response && error.response.status;
        if (!cancelled && (status === 401 || status === 403)) clearToken();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await loginRequest(email, password);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (details) => {
    const data = await registerRequest(details);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: Boolean(user), login, register, logout }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}