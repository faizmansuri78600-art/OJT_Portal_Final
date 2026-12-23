import { Moon, Sun } from "lucide-react";
import useTheme from "../../hooks/useTheme.js";

// Light / dark switch. Same button in the dashboard topbar and the public navbar.
export default function ThemeToggle({ onDark = false }) {
  const { isDark, toggleTheme } = useTheme();
  const Icon = isDark ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Light mode" : "Dark mode"}
      className={onDark ? "inline-flex h-control-sm w-control-sm items-center justify-center rounded-pill text-white hover:bg-white/10" : "btn-icon"}
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}
