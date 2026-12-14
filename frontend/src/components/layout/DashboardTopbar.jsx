import { Menu } from "lucide-react";
import { IconButton } from "../common/Button.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import NotificationBell from "./NotificationBell.jsx";
import UserMenu from "./UserMenu.jsx";

// Height 64px (h-topbar) in every role. Left: menu button (mobile) + portal name. Right: theme, bell, user.
export default function DashboardTopbar({ config, onMenu }) {
  return (
    <header className="sticky top-0 z-topbar flex h-topbar flex-none items-center justify-between gap-3 border-b border-line bg-surface px-5">
      <div className="flex items-center gap-3">
        <span className="lg:hidden"><IconButton icon={Menu} label="Open menu" onClick={onMenu} /></span>
        <p className="m-0 text-base font-bold text-heading">{config.portalName}</p>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <NotificationBell to={config.notificationsPath} />
        <UserMenu />
      </div>
    </header>
  );
}
