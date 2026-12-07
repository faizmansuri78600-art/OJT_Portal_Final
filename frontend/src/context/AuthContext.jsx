import { createContext, useContext, useState } from "react";
import { ROLE_PREFIX } from "../constants/roles.js";
import * as authService from "../services/authService.js";

const AuthContext = createContext(null);

function readUser() {
  try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser());

  // data = response of POST /auth/login  -> { token, user: { id, name, email, role, mustChangePassword } }
  const signIn = async (email, password) => {
    const data = await authService.login(email, password);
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
  const homePath = user ? ROLE_PREFIX[user.role] + "/dashboard" : "/login";

  return <AuthContext.Provider value={{ user, signIn, signOut, homePath }}>{children}</AuthContext.Provider>;
}

export const useAuthContext = () => useContext(AuthContext);
