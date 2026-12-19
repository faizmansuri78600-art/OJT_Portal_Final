import { Outlet } from "react-router-dom";
import PublicNavbar from "../components/layout/PublicNavbar.jsx";
import PublicFooter from "../components/layout/PublicFooter.jsx";
import usePublicSite from "../hooks/usePublicSite.js";

// Login / register / password pages: same navbar and footer as public pages, form card centred between them.
export default function AuthLayout() {
  const site = usePublicSite();
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <PublicNavbar />
      <main className="flex flex-1 items-center justify-center px-5 py-8">
        <div className="w-full max-w-md"><Outlet /></div>
      </main>
      <PublicFooter site={site} />
    </div>
  );
}
