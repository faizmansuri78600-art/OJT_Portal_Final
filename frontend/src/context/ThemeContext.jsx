import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// Light / dark theme. Saved in localStorage("theme"). index.html sets the first value before React starts.
// Pages never read this: colours flip by themselves because every colour class uses a CSS variable.
const ThemeContext = createContext(null);

const readTheme = () => (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readTheme);

  const setTheme = useCallback((next) => {
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch { /* private mode: ignore */ }
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme, toggleTheme, isDark: theme === "dark" }), [theme, setTheme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useThemeContext = () => useContext(ThemeContext);
