import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { ADMIN_MENU, ADMIN_WEBSITE_MENU, PATHS } from "../routes/paths.js";

const linkClass = ({ isActive }) => (isActive ? "active" : "");

// Admin shell. The sidebar is built from routes/paths.js (M10): ADMIN_MENU plus the "Website" group of nine pages.
export default function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const logout = () => { signOut(); navigate(PATHS.AUTH.LOGIN); };

  return (
    <div className="admin-shell">
      <aside className="admin-side" aria-label="Admin menu">
        <strong>Admin</strong>
        <h4>Portal</h4>
        {ADMIN_MENU.map((m) => <NavLink key={m.path} to={m.path} className={linkClass}>{m.label}</NavLink>)}
        <h4>Website</h4>
        {ADMIN_WEBSITE_MENU.map((m) => <NavLink key={m.path} to={m.path} end={m.end} className={linkClass}>{m.label}</NavLink>)}
      </aside>
      <div className="admin-main">
        <div className="admin-top">
          <Link to={PATHS.PUBLIC.HOME} target="_blank" rel="noopener noreferrer">View public site</Link>
          <div className="row">
            <span className="muted">{user ? user.name || user.email : ""}</span>
            <button type="button" className="btn btn-small" onClick={logout}>Logout</button>
          </div>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
