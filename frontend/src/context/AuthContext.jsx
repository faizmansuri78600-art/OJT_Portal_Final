import { createContext, useContext, useMemo, useState } from "react";
import { ROLE_PREFIX } from "../constants/roles.js";
import * as authService from "../services/authService.js";

const AuthContext = createContext(null);

function readUser() {
  try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser());

  // POST /auth/login -> { token, user: { id, name, email, role, mustChangePassword } }
  const signIn = async (email, password) => {
    const data = await authService.login({ email, password });
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const signOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  // After change-password: keep the user but clear the forced-change flag.
  const updateUser = (patch) => {
    const next = { ...user, ...patch };
    localStorage.setItem("user", JSON.stringify(next));
    setUser(next);
  };

  const homePath = user ? `${ROLE_PREFIX[user.role]}/dashboard` : "/login";
  const value = useMemo(() => ({ user, signIn, signOut, updateUser, homePath }), [user, homePath]); // eslint-disable-line react-hooks/exhaustive-deps
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuthContext = () => useContext(AuthContext);
