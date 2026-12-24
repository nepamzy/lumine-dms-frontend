import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api, { setUnauthorizedHandler } from "../api/client";
import * as authApi from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));

    // On load, try to silently refresh using the httpOnly cookie, then
    // fetch the current user. If there's no valid session, this fails
    // quietly and the visitor is simply logged out.
    (async () => {
      try {
        await authApi.refreshSession();
        const { data } = await api.get("/auth/me");
        setUser(data.data);
      } catch {
        // not logged in — that's fine
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Google Analytics (index.html) counts shoppers. The team's own pages, and the
  // messages they send customers, aren't for it.
  useEffect(() => {
    window["ga-disable-G-K439MM1R9Q"] = Boolean(user && user.role !== "customer");
  }, [user]);

  const login = useCallback(async (email, password) => {
    await authApi.login(email, password);
    // authApi.login's user row doesn't include joined fields like
    // distributor_type — fetch the full profile so role-based UI (e.g.
    // sales rep vs distributor dashboard) is correct from the first render.
    const { data } = await api.get("/auth/me");
    setUser(data.data);
    return data.data;
  }, []);

  const register = useCallback(async (payload) => {
    return authApi.register(payload);
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);
const refreshUser = useCallback(async () => {
    const { data } = await api.get("/auth/me");
    setUser(data.data);
  }, []);

  // Finishes the forgot-password flow: sets the new password and signs the
  // user straight in with it, same as login() does after a normal sign-in.
  const completePasswordReset = useCallback(async (resetToken, newPassword) => {
    await authApi.resetPassword(resetToken, newPassword);
    const { data } = await api.get("/auth/me");
    setUser(data.data);
    return data.data;
  }, []);

  return (
   <AuthContext.Provider
      value={{ user, loading, login, register, logout, setUser, refreshUser, completePasswordReset }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
