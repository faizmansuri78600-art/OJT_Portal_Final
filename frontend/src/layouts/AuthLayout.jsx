import { Link, Outlet } from "react-router-dom";
import { PATHS } from "../routes/paths.js";

// Simple centred shell for login / register / password pages. The full design arrives with the design system.
export default function AuthLayout() {
  return (
    <div>
      <header className="pub-header">
        <div className="container pub-header-inner">
          <Link to={PATHS.PUBLIC.HOME} className="brand">OJT Portal</Link>
          <Link to={PATHS.PUBLIC.HOME}>Back to website</Link>
        </div>
      </header>
      <main className="container" style={{ maxWidth: 440, padding: "32px 16px" }}>
        <Outlet />
      </main>
    </div>
  );
}
