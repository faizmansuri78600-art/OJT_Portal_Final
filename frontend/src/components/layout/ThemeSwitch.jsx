import { Moon, Sun } from "lucide-react";
import useTheme from "../../hooks/useTheme.js";
import { cn } from "../../utils/cn.js";

// Light | Dark pill at the bottom of the dashboard sidebar (design v2.1). The public navbar keeps the round ThemeToggle.
export default function ThemeSwitch() {
  const { isDark, setTheme } = useTheme();
  return (
    <div className="theme-switch" role="group" aria-label="Colour theme">
      <button type="button" onClick={() => setTheme("light")} aria-pressed={!isDark} className={cn("theme-switch-btn", !isDark && "theme-switch-btn-active")}>
        <Sun size={16} aria-hidden="true" /> Light
      </button>
      <button type="button" onClick={() => setTheme("dark")} aria-pressed={isDark} className={cn("theme-switch-btn", isDark && "theme-switch-btn-active")}>
        <Moon size={16} aria-hidden="true" /> Dark
      </button>
    </div>
  );
}
