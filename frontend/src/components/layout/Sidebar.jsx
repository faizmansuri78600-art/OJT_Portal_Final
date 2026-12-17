import { Link, NavLink } from "react-router-dom";
import { GraduationCap, HelpCircle, X } from "lucide-react";
import ThemeSwitch from "./ThemeSwitch.jsx";
import { PATHS } from "../../routes/paths.js";
import { PORTAL_TAGLINE } from "../../constants/brand.js";
import { cn } from "../../utils/cn.js";

// Same sidebar for every role (design v2.1): width 256px (w-sidebar), starts under the 64px topbar.
// Header block (portal name) | menu from routes/navConfig.js | divider | Light/Dark switch | Help & Support.
// Menu items come from routes/navConfig.js, which reads routes/paths.js. Never hard-code a menu link.
export default function Sidebar({ config, open, onClose }) {
  return (
    <>
      {open && <div className="fixed inset-x-0 bottom-0 top-topbar z-sidebar bg-[var(--overlay)] lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside
        aria-label="Main navigation"
        className={cn(
          "fixed bottom-0 left-0 top-topbar z-sidebar flex w-sidebar flex-col overflow-hidden bg-sidebar transition-transform duration-200 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* decorative cyan wave (fixed brand colour, same in every role) */}
        <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full" viewBox="0 0 256 176" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 176V96C60 120 110 70 170 62C210 56 238 40 256 24V176Z" className="fill-brand-600" opacity="0.35" />
          <path d="M0 176V132C70 150 120 100 180 92C214 87 240 76 256 62V176Z" className="fill-cyan-300" opacity="0.28" />
        </svg>

        <div className="relative flex flex-none items-center justify-between gap-3 px-5 pb-3 pt-5">
          <div className="flex min-w-0 items-center gap-3 text-white">
            <GraduationCap size={36} className="flex-none" aria-hidden="true" />
            <p className="m-0 min-w-0 leading-tight">
              <span className="block truncate text-lg font-extrabold">{config.portalName}</span>
              <span className="block truncate text-sm font-medium text-sidebar-muted">{PORTAL_TAGLINE}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close menu" title="Close menu" className="chrome-btn lg:hidden"><X size={20} aria-hidden="true" /></button>
        </div>

        <nav className="relative flex-1 overflow-y-auto px-3 py-2">
          {config.groups.map((group) => (
            <div key={group.title || "main"}>
              {group.title && <p className="nav-group-title m-0">{group.title}</p>}
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {group.items.map(({ label, path, icon: Icon, end }) => (
                  <li key={path}>
                    <NavLink to={path} end={end} onClick={onClose} className={({ isActive }) => cn("nav-item no-underline hover:no-underline", isActive && "nav-item-active")}>
                      <Icon size={20} aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="relative flex-none border-t border-white/15 px-4 pb-4 pt-4">
          <ThemeSwitch />
          <Link to={PATHS.PUBLIC.FAQ} onClick={onClose} className="nav-item mt-3 no-underline hover:no-underline">
            <HelpCircle size={20} aria-hidden="true" />
            <span className="truncate">Help &amp; Support</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
