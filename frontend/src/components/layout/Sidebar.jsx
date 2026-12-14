import { NavLink } from "react-router-dom";
import { X } from "lucide-react";
import Logo from "./Logo.jsx";
import { IconButton } from "../common/Button.jsx";
import { cn } from "../../utils/cn.js";

// Same sidebar for every role: width 256px (w-sidebar), logo row 64px (h-topbar, lines up with the topbar).
// Menu items come from routes/navConfig.js, which reads routes/paths.js. Never hard-code a menu link.
export default function Sidebar({ config, open, onClose }) {
  return (
    <>
      {open && <div className="fixed inset-0 z-sidebar bg-[var(--overlay)] lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside
        aria-label="Main navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-sidebar flex w-sidebar flex-col bg-sidebar transition-transform duration-200 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-topbar flex-none items-center justify-between border-b border-white/10 px-5">
          <Logo to={config.home} subtitle={config.portalName} />
          <span className="lg:hidden"><IconButton icon={X} label="Close menu" onClick={onClose} className="text-white hover:bg-white/10" /></span>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-3">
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
      </aside>
    </>
  );
}
