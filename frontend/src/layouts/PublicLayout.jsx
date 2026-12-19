import { Outlet } from "react-router-dom";
import PublicTopbar from "../components/layout/PublicTopbar.jsx";
import PublicNavbar from "../components/layout/PublicNavbar.jsx";
import PublicFooter from "../components/layout/PublicFooter.jsx";
import usePublicSite from "../hooks/usePublicSite.js";

// Public shell: topbar 44px + navbar 72px + page + footer. Header and footer always render (scenario S65).
export default function PublicLayout() {
  const site = usePublicSite();
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <PublicTopbar site={site} />
      <PublicNavbar />
      <main className="flex-1"><Outlet /></main>
      <PublicFooter site={site} />
    </div>
  );
}
