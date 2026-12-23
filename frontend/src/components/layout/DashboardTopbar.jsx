import { Menu } from "lucide-react";
import Logo from "./Logo.jsx";
import NotificationBell from "./NotificationBell.jsx";
import UserMenu from "./UserMenu.jsx";
import { COLLEGE_NAME, DEPARTMENT } from "../../constants/brand.js";

// Fixed navy bar over the full width, height 64px (h-topbar), identical in every role (design v2.1).
// Left: menu button (mobile) | logo "AISC OJT Portal" | divider | college + department. Right: bell, user menu.
// The theme switch lives at the bottom of the sidebar.
export default function DashboardTopbar({ config, onMenu }) {
  return (
    <header className="fixed inset-x-0 top-0 z-topbar flex h-topbar items-center justify-between gap-3 border-b border-cyan-300/60 bg-topbar px-5">
      <div className="flex min-w-0 items-center gap-4">
        <button type="button" onClick={onMenu} aria-label="Open menu" title="Open menu" className="chrome-btn lg:hidden"><Menu size={20} aria-hidden="true" /></button>
        <Logo inline to={config.home} />
        <span className="hidden h-9 w-px bg-white/30 md:block" aria-hidden="true" />
        <p className="m-0 hidden min-w-0 leading-tight md:block">
          <span className="block truncate text-lg font-bold text-white">{COLLEGE_NAME}</span>
          <span className="block truncate text-sm font-medium text-sidebar-muted">{DEPARTMENT}</span>
        </p>
      </div>
      <div className="flex flex-none items-center gap-3">
        <NotificationBell to={config.notificationsPath} onDark />
        <UserMenu onDark />
      </div>
    </header>
  );
}
