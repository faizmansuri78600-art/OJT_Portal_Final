import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import DashboardTopbar from "./DashboardTopbar.jsx";
import DashboardFooter from "./DashboardFooter.jsx";
import { NAV } from "../../routes/navConfig.js";

// THE dashboard shell for all five roles (design v2.1). Topbar 64px over the full width | sidebar 256px below it |
// content on the page colour | footer 48px. Role layouts only pass the role: <DashboardShell role={ROLES.STUDENT} />.
// Nothing else may differ between roles.
export default function DashboardShell({ role }) {
  const [open, setOpen] = useState(false);
  const config = NAV[role];
  return (
    <div className="min-h-screen bg-page">
      <DashboardTopbar config={config} onMenu={() => setOpen(true)} />
      <Sidebar config={config} open={open} onClose={() => setOpen(false)} />
      <div className="flex min-h-screen flex-col pt-topbar lg:pl-sidebar">
        <main className="flex-1 p-5">
          <Outlet />
        </main>
        <DashboardFooter />
      </div>
    </div>
  );
}
