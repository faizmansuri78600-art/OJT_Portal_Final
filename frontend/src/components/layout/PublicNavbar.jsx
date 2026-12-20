import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Logo from "./Logo.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import useAuth from "../../hooks/useAuth.js";
import { PUBLIC_NAV } from "../../routes/navConfig.js";
import { PATHS } from "../../routes/paths.js";
import { cn } from "../../utils/cn.js";

// Height 72px (h-navbar), navy-800 in light AND dark. Same on every public and auth page.
export default function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const { user, homePath } = useAuth();
  const link = ({ isActive }) => cn("border-b-2 border-transparent py-1 text-sm font-medium text-white no-underline hover:no-underline", isActive && "border-cyan-300");
  return (
    <header className="sticky top-0 z-topbar bg-navy-800 shadow-card">
      <div className="container-page flex h-navbar items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Public navigation">
          {PUBLIC_NAV.map((n) => <NavLink key={n.path} to={n.path} end={n.path === "/"} className={link}>{n.label}</NavLink>)}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle onDark />
          {user ? (
            <Link to={homePath} className="btn btn-sm btn-accent no-underline hover:no-underline">My Dashboard</Link>
          ) : (
            <>
              <Link to={PATHS.AUTH.LOGIN} className="btn btn-sm btn-primary-dark text-white no-underline hover:no-underline">Login</Link>
              <Link to={PATHS.AUTH.REGISTER} className="btn btn-sm btn-accent hidden text-navy-950 no-underline hover:no-underline sm:inline-flex">Get Started</Link>
            </>
          )}
          <button type="button" className="inline-flex h-control-sm w-control-sm items-center justify-center rounded-pill text-white hover:bg-white/10 lg:hidden" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="absolute inset-x-0 top-full z-topbar border-t border-white/10 bg-navy-800 px-5 py-3 lg:hidden" aria-label="Mobile navigation">
          {PUBLIC_NAV.map((n) => (
            <NavLink key={n.path} to={n.path} end={n.path === "/"} onClick={() => setOpen(false)} className="block py-2.5 text-sm font-medium text-white no-underline hover:no-underline">{n.label}</NavLink>
          ))}
          {!user && <Link to={PATHS.AUTH.REGISTER} onClick={() => setOpen(false)} className="block py-2.5 text-sm font-semibold text-cyan-300 no-underline hover:no-underline">Get Started</Link>}
        </nav>
      )}
    </header>
  );
}
