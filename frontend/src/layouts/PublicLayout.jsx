import { Link, NavLink, Outlet } from "react-router-dom";
import usePublicContent from "../hooks/usePublicContent.js";
import useAuth from "../hooks/useAuth.js";
import { getSite } from "../services/publicService.js";
import { assetUrl } from "../services/api.js";
import { PATHS, PUBLIC_MENU } from "../routes/paths.js";

// Navbar and footer read the college name, logo, address and footer text from Site Settings (S50).
// If the backend is down the shell still shows, with a Login link (S65). No sample text is invented.
export default function PublicLayout() {
  const { data: site } = usePublicContent(() => getSite(), []);
  const { user, homePath } = useAuth();
  const logo = site && assetUrl(site.logoUrl);
  const social = site ? Object.entries(site.socialLinks || {}).filter(([, url]) => url) : [];

  return (
    <div>
      <header className="pub-header">
        <div className="container pub-header-inner">
          <Link to={PATHS.PUBLIC.HOME} className="brand">
            {logo && <img src={logo} alt="" />}
            <span>{site ? site.collegeName : "OJT Portal"}</span>
          </Link>
          <nav className="pub-nav" aria-label="Main">
            {PUBLIC_MENU.map((m) => (
              <NavLink key={m.path} to={m.path} end={m.end} className={({ isActive }) => (isActive ? "active" : "")}>{m.label}</NavLink>
            ))}
            {user ? <Link className="btn btn-primary btn-small" to={homePath}>Dashboard</Link> : <Link className="btn btn-primary btn-small" to={PATHS.AUTH.LOGIN}>Login</Link>}
          </nav>
        </div>
      </header>

      <main className="pub-main">
        <div className="container"><Outlet /></div>
      </main>

      <footer className="pub-footer">
        <div className="container stack">
          {site && (
            <div className="cols">
              <div>
                <strong>{site.collegeName}</strong>
                {site.tagline && <div className="muted">{site.tagline}</div>}
              </div>
              <div>
                {site.address && <div>{site.address}</div>}
                {site.phone && <div>{site.phone}</div>}
                {site.email && <div><a href={`mailto:${site.email}`}>{site.email}</a></div>}
                {site.mapUrl && <div><a href={site.mapUrl} target="_blank" rel="noopener noreferrer">View on map</a></div>}
              </div>
              {social.length > 0 && (
                <div>
                  {social.map(([name, url]) => (
                    <div key={name}><a href={url} target="_blank" rel="noopener noreferrer">{name[0].toUpperCase() + name.slice(1)}</a></div>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="row-between">
            <span className="muted">{site ? site.footerText : ""}</span>
            {!user && <Link to={PATHS.AUTH.LOGIN}>Login</Link>}
          </div>
        </div>
      </footer>
    </div>
  );
}
