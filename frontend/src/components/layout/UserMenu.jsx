import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, KeyRound, LogOut } from "lucide-react";
import useAuth from "../../hooks/useAuth.js";
import Avatar from "../common/Avatar.jsx";
import { ROLE_LABEL } from "../../routes/navConfig.js";

export default function UserMenu({ onDark = false }) {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (!user) return null;
  const logout = () => { signOut(); navigate("/login", { replace: true }); };

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}
        className={`flex h-control-sm items-center gap-2 rounded-pill pl-1 pr-2 ${onDark ? "hover:bg-white/10" : "hover:bg-surface-alt"}`}>
        <Avatar name={user.name} size={30} />
        <span className="hidden text-left leading-tight sm:block">
          <span className={`block max-w-[140px] truncate text-sm font-semibold ${onDark ? "text-white" : "text-heading"}`}>{user.name}</span>
          <span className={`block text-caption font-medium ${onDark ? "text-sidebar-muted" : "text-muted"}`}>{ROLE_LABEL[user.role]}</span>
        </span>
        <ChevronDown size={16} className={onDark ? "text-white" : "text-muted"} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-topbar mt-2 w-56 rounded-md border border-line bg-surface p-1.5 shadow-card-hover">
          <Link role="menuitem" to="/change-password" onClick={() => setOpen(false)} className="flex h-10 items-center gap-2.5 rounded-sm px-3 text-sm font-semibold text-body no-underline hover:bg-surface-alt hover:no-underline">
            <KeyRound size={16} aria-hidden="true" /> Change password
          </Link>
          <button role="menuitem" type="button" onClick={logout} className="flex h-10 w-full items-center gap-2.5 rounded-sm px-3 text-sm font-semibold text-danger-text hover:bg-surface-alt">
            <LogOut size={16} aria-hidden="true" /> Logout
          </button>
        </div>
      )}
    </div>
  );
}
