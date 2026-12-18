// import { createContext, useContext, useState } from "react";
// import { ROLE_PREFIX } from "../constants/roles.js";
// import * as authService from "../services/authService.js";

// const AuthContext = createContext(null);

// function readUser() {
//   try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
// }

// export function AuthProvider({ children }) {
//   const [user, setUser] = useState(readUser());

//   // data = response of POST /auth/login  -> { token, user: { id, name, email, role, mustChangePassword } }
//   const signIn = async (email, password) => {
//     const data = await authService.login(email, password);
//     localStorage.setItem("token", data.token);
//     localStorage.setItem("user", JSON.stringify(data.user));
//     setUser(data.user);
//     return data.user;
//   };
//   const signOut = () => {
//     localStorage.removeItem("token");
//     localStorage.removeItem("user");
//     setUser(null);
//   };
//   const homePath = user ? ROLE_PREFIX[user.role] + "/dashboard" : "/login";

//   return <AuthContext.Provider value={{ user, signIn, signOut, homePath }}>{children}</AuthContext.Provider>;
// }

// export const useAuthContext = () => useContext(AuthContext);



import { createContext, useContext, useEffect, useState } from "react";
import { ROLE_PREFIX } from "../constants/roles.js";
import * as authService from "../services/authService.js";

const AuthContext = createContext(null);

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);
  const [loading, setLoading] = useState(
    () => Boolean(localStorage.getItem("token"))
  );

  // Verify the saved login session with the backend.
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;

    const verifySession = async () => {
      try {
        const data = await authService.me();
        const currentUser = data.user ?? data;

        if (!currentUser?.role) {
          throw new Error("Invalid user response");
        }

        if (active) {
          setUser(currentUser);
          localStorage.setItem("user", JSON.stringify(currentUser));
        }
      } catch {
        if (active) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    verifySession();

    return () => {
      active = false;
    };
  }, []);

  const signIn = async (email, password) => {
    const data = await authService.login(email, password);

    if (!data?.token || !data?.user) {
      throw new Error("Invalid login response from server");
    }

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

  const homePath = user
    ? ROLE_PREFIX[user.role] + "/dashboard"
    : "/login";

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signOut, homePath }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuthContext = () => useContext(AuthContext);
