
import { Outlet } from "react-router-dom";
import PublicNavbar from "../components/layout/PublicNavbar.jsx";
import PublicFooter from "../components/layout/PublicFooter.jsx";
import usePublicSite from "../hooks/usePublicSite.js";

export default function AuthLayout() {
  const site = usePublicSite();

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <PublicNavbar />

      <main className="auth-scene flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full">
          <Outlet />
        </div>
      </main>

      <PublicFooter site={site} />
    </div>
  );
}
