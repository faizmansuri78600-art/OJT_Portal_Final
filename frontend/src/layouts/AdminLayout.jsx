
// import { useState } from "react";
// import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
// import {
//   LayoutDashboard,
//   Users,
//   BarChart3,
//   FileText,
//   Download,
//   Settings,
//   ClipboardList,
//   Globe,
//   Newspaper,
//   CircleHelp,
//   Building2,
//   Image,
//   Mail,
//   Search,
//   Sun,
//   Moon,
//   ExternalLink,
//   LogOut,
//   Menu,
//   X,
//   GraduationCap,
//   BookOpen,
//   Award,
//   Bell,
//   ChevronDown,
// } from "lucide-react";

// import useAuth from "../hooks/useAuth.js";
// import { ADMIN_MENU, ADMIN_WEBSITE_MENU, PATHS } from "../routes/paths.js";

// const ICONS = {
//   [PATHS.ADMIN.DASHBOARD]: LayoutDashboard,
//   [PATHS.ADMIN.USERS]: Users,
//   [PATHS.ADMIN.ANALYTICS]: BarChart3,
//   [PATHS.ADMIN.REPORTS]: FileText,
//   [PATHS.ADMIN.EXPORT_DATA]: Download,
//   [PATHS.ADMIN.SETTINGS]: Settings,
//   [PATHS.ADMIN.AUDIT_LOG]: ClipboardList,
//   [PATHS.ADMIN.WEBSITE]: Globe,
//   [PATHS.ADMIN.WEBSITE_PAGES]: BookOpen,
//   [PATHS.ADMIN.WEBSITE_SITE]: Settings,
//   [PATHS.ADMIN.WEBSITE_NEWS]: Newspaper,
//   [PATHS.ADMIN.WEBSITE_FAQS]: CircleHelp,
//   [PATHS.ADMIN.WEBSITE_STORIES]: Award,
//   [PATHS.ADMIN.WEBSITE_PARTNERS]: Building2,
//   [PATHS.ADMIN.WEBSITE_MEDIA]: Image,
//   [PATHS.ADMIN.WEBSITE_MESSAGES]: Mail,
// };

// const MENU_LABELS = {
//   [PATHS.ADMIN.USERS]: "Manage Users",
//   [PATHS.ADMIN.REPORTS]: "System Reports",
//   [PATHS.ADMIN.SETTINGS]: "System Settings",
// };

// export default function AdminLayout() {
//   const { user, signOut } = useAuth();
//   const navigate = useNavigate();

//   const [theme, setTheme] = useState("light");
//   const [mobileOpen, setMobileOpen] = useState(false);
//   const [profileOpen, setProfileOpen] = useState(false);
//   const [globalSearch, setGlobalSearch] = useState("");

//   const displayName =
//     user?.name || user?.email?.split("@")[0] || "Administrator";

//   const initial = displayName.charAt(0).toUpperCase();

//   const renderLinks = (items) =>
//     items.map((item) => {
//       const Icon = ICONS[item.path] || FileText;
//       const label = MENU_LABELS[item.path] || item.label;

//       return (
//         <NavLink
//           key={item.path}
//           to={item.path}
//           end={item.end}
//           className={({ isActive }) =>
//             `admin-nav-link ${isActive ? "active" : ""}`
//           }
//           onClick={() => setMobileOpen(false)}
//         >
//           <Icon size={19} strokeWidth={1.8} />
//           <span>{label}</span>
//         </NavLink>
//       );
//     });

//   const logout = () => {
//     setProfileOpen(false);
//     signOut();
//     navigate(PATHS.AUTH.LOGIN);
//   };

//   return (
//     <div className="admin-shell" data-theme={theme}>
//       {/* SIDEBAR */}
//       <aside className={`admin-side ${mobileOpen ? "mobile-open" : ""}`}>
//         <div className="admin-brand">
//           <div className="admin-brand-icon">
//             <GraduationCap size={29} />
//           </div>

//           <div>
//             <h2>AISC OJT Portal</h2>
//             <span>Admin Panel</span>
//           </div>

//           <button
//             type="button"
//             className="admin-mobile-close"
//             onClick={() => setMobileOpen(false)}
//             aria-label="Close sidebar"
//           >
//             <X size={20} />
//           </button>
//         </div>

//         <nav className="admin-navigation" aria-label="Admin navigation">
//           <div className="admin-nav-group">
//             <p className="admin-nav-heading">MAIN MENU</p>
//             {renderLinks(ADMIN_MENU)}
//           </div>

//           <div className="admin-nav-group">
//             <p className="admin-nav-heading">WEBSITE ADMINISTRATION</p>
//             {renderLinks(ADMIN_WEBSITE_MENU)}
//           </div>
//         </nav>

//         <div className="admin-sidebar-footer">
//           <div className="admin-theme-switch">
//             <button
//               type="button"
//               className={theme === "light" ? "selected" : ""}
//               onClick={() => setTheme("light")}
//             >
//               <Sun size={15} />
//               Light
//             </button>

//             <button
//               type="button"
//               className={theme === "dark" ? "selected" : ""}
//               onClick={() => setTheme("dark")}
//             >
//               <Moon size={15} />
//               Dark
//             </button>
//           </div>

//           <span>AISC OJT Portal</span>
//           <small>Administrator Panel</small>
//         </div>
//       </aside>

//       {/* MOBILE SIDEBAR BACKDROP */}
//       {mobileOpen && (
//         <button
//           type="button"
//           className="admin-mobile-backdrop"
//           onClick={() => setMobileOpen(false)}
//           aria-label="Close navigation"
//         />
//       )}

//       {/* MAIN CONTENT */}
//       <div className="admin-main">
//         {/* TOP HEADER */}
//         <header className="admin-topbar">
//           <div className="admin-topbar-left">
//             <button
//               type="button"
//               className="admin-menu-toggle"
//               onClick={() => setMobileOpen(true)}
//               aria-label="Open navigation"
//             >
//               <Menu size={22} />
//             </button>

//             <div>
//               <h1>Admin Dashboard</h1>
//               <p>Overview of OJT portal activities, users, and placements.</p>
//             </div>
//           </div>

//           <div className="admin-topbar-actions">
//             <label className="admin-top-search">
//               <Search size={18} />

//               <input
//                 type="search"
//                 placeholder="Search users, students, companies..."
//                 value={globalSearch}
//                 onChange={(e) => setGlobalSearch(e.target.value)}
//                 aria-label="Search users, students and companies"
//               />
//             </label>

//             <button
//               type="button"
//               className="admin-icon-button admin-notification-button"
//               aria-label="Notifications"
//               title="Notifications"
//             >
//               <Bell size={20} />
//               <span className="admin-notification-dot" />
//             </button>

//             <button
//               type="button"
//               className="admin-icon-button admin-top-theme"
//               onClick={() =>
//                 setTheme((old) => (old === "light" ? "dark" : "light"))
//               }
//               title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
//               aria-label="Toggle theme"
//             >
//               {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
//             </button>

//             <div className="admin-profile-wrapper">
//               <button
//                 type="button"
//                 className="admin-user-profile"
//                 onClick={() => setProfileOpen((old) => !old)}
//                 aria-expanded={profileOpen}
//                 aria-label="Administrator profile menu"
//               >
//                 <div className="admin-avatar">{initial}</div>

//                 <div className="admin-user-info">
//                   <strong>{displayName}</strong>
//                   <span>Administrator</span>
//                 </div>

//                 <ChevronDown size={16} />
//               </button>

//               {profileOpen && (
//                 <div className="admin-profile-dropdown">
//                   <div className="admin-dropdown-user">
//                     <strong>{displayName}</strong>
//                     <span>{user?.email || "Administrator"}</span>
//                   </div>

//                   <Link
//                     to={PATHS.PUBLIC.HOME}
//                     target="_blank"
//                     rel="noopener noreferrer"
//                     onClick={() => setProfileOpen(false)}
//                   >
//                     <ExternalLink size={16} />
//                     View Website
//                   </Link>

//                   <button type="button" onClick={logout}>
//                     <LogOut size={16} />
//                     Logout
//                   </button>
//                 </div>
//               )}
//             </div>
//           </div>
//         </header>

//         {/* PAGE CONTENT */}
//         <main className="admin-content">
//           <Outlet />
//         </main>
//       </div>
//     </div>
//   );
// }



import { useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  BarChart3,
  FileText,
  Download,
  Settings,
  ClipboardList,
  Globe,
  Newspaper,
  CircleHelp,
  Building2,
  Image,
  Mail,
  Search,
  Sun,
  Moon,
  ExternalLink,
  LogOut,
  Menu,
  X,
  GraduationCap,
  BookOpen,
  Award,
  Bell,
  ChevronDown,
} from "lucide-react";

import useAuth from "../hooks/useAuth.js";
import { ADMIN_MENU, ADMIN_WEBSITE_MENU, PATHS } from "../routes/paths.js";

const ICONS = {
  [PATHS.ADMIN.DASHBOARD]: LayoutDashboard,
  [PATHS.ADMIN.USERS]: Users,
  [PATHS.ADMIN.ANALYTICS]: BarChart3,
  [PATHS.ADMIN.REPORTS]: FileText,
  [PATHS.ADMIN.EXPORT_DATA]: Download,
  [PATHS.ADMIN.SETTINGS]: Settings,
  [PATHS.ADMIN.AUDIT_LOG]: ClipboardList,
  [PATHS.ADMIN.WEBSITE]: Globe,
  [PATHS.ADMIN.WEBSITE_PAGES]: BookOpen,
  [PATHS.ADMIN.WEBSITE_SITE]: Settings,
  [PATHS.ADMIN.WEBSITE_NEWS]: Newspaper,
  [PATHS.ADMIN.WEBSITE_FAQS]: CircleHelp,
  [PATHS.ADMIN.WEBSITE_STORIES]: Award,
  [PATHS.ADMIN.WEBSITE_PARTNERS]: Building2,
  [PATHS.ADMIN.WEBSITE_MEDIA]: Image,
  [PATHS.ADMIN.WEBSITE_MESSAGES]: Mail,
};

const MENU_LABELS = {
  [PATHS.ADMIN.USERS]: "Manage Users",
  [PATHS.ADMIN.REPORTS]: "System Reports",
  [PATHS.ADMIN.SETTINGS]: "System Settings",
};

export default function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const previewMode =
    import.meta.env.DEV &&
    location.pathname.startsWith("/admin-preview");

  const [theme, setTheme] = useState("light");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

  const displayName =
    user?.name || user?.email?.split("@")[0] || "Administrator";

  const initial = displayName.charAt(0).toUpperCase();

  const renderLinks = (items) =>
    items.map((item) => {
      const Icon = ICONS[item.path] || FileText;
      const label = MENU_LABELS[item.path] || item.label;

      let targetPath = item.path;

      if (previewMode && item.path === PATHS.ADMIN.DASHBOARD) {
        targetPath = "/admin-preview";
      }

      if (previewMode && item.path === PATHS.ADMIN.USERS) {
        targetPath = "/admin-preview/users";
      }

      return (
        <NavLink
          key={item.path}
          to={targetPath}
          end={
            previewMode && item.path === PATHS.ADMIN.DASHBOARD
              ? true
              : item.end
          }
          className={({ isActive }) =>
            `admin-nav-link ${isActive ? "active" : ""}`
          }
          onClick={() => setMobileOpen(false)}
        >
          <Icon size={19} strokeWidth={1.8} />
          <span>{label}</span>
        </NavLink>
      );
    });

  const logout = () => {
    setProfileOpen(false);
    signOut();
    navigate(PATHS.AUTH.LOGIN);
  };

  return (
    <div className="admin-shell" data-theme={theme}>

      {/* SIDEBAR */}
      <aside className={`admin-side ${mobileOpen ? "mobile-open" : ""}`}>

        <div className="admin-brand">
          <div className="admin-brand-icon">
            <GraduationCap size={29} />
          </div>

          <div>
            <h2>AISC OJT Portal</h2>
            <span>Admin Panel</span>
          </div>

          <button
            type="button"
            className="admin-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="admin-navigation" aria-label="Admin navigation">

          <div className="admin-nav-group">
            <p className="admin-nav-heading">MAIN MENU</p>
            {renderLinks(ADMIN_MENU)}
          </div>

          <div className="admin-nav-group">
            <p className="admin-nav-heading">
              WEBSITE ADMINISTRATION
            </p>
            {renderLinks(ADMIN_WEBSITE_MENU)}
          </div>

        </nav>

        {/* LIGHT AND DARK CONTROLS */}
        <div className="admin-sidebar-footer">

          <div className="admin-theme-switch">

            <button
              type="button"
              className={theme === "light" ? "selected" : ""}
              onClick={() => setTheme("light")}
            >
              <Sun size={15} />
              Light
            </button>

            <button
              type="button"
              className={theme === "dark" ? "selected" : ""}
              onClick={() => setTheme("dark")}
            >
              <Moon size={15} />
              Dark
            </button>

          </div>

          <span>AISC OJT Portal</span>
          <small>Administrator Panel</small>

        </div>

      </aside>

      {/* MOBILE BACKDROP */}
      {mobileOpen && (
        <button
          type="button"
          className="admin-mobile-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      )}

      {/* MAIN CONTENT */}
      <div className="admin-main">

        {/* HEADER */}
        <header className="admin-topbar">

          <div className="admin-topbar-left">

            <button
              type="button"
              className="admin-menu-toggle"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>

            {/* <div>
              <h1>Admin Dashboard</h1>
              <p>Overview of OJT portal activities, users, and placements.</p>
            </div> */}

          </div>

          <div className="admin-topbar-actions">

            <label className="admin-top-search">
              <Search size={18} />

              <input
                type="search"
                placeholder="Search users, email, or role..."
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                aria-label="Search users"
              />
            </label>

            <button
              type="button"
              className="admin-icon-button admin-notification-button"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={20} />
              <span className="admin-notification-dot" />
            </button>

            <button
              type="button"
              className="admin-icon-button admin-top-theme"
              onClick={() =>
                setTheme((old) =>
                  old === "light" ? "dark" : "light"
                )
              }
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              aria-label="Toggle theme"
            >
              {theme === "light"
                ? <Moon size={19} />
                : <Sun size={19} />
              }
            </button>

            {/* PROFILE DROPDOWN */}
            <div className="admin-profile-wrapper">

              <button
                type="button"
                className="admin-user-profile"
                onClick={() => setProfileOpen((old) => !old)}
                aria-expanded={profileOpen}
                aria-label="Administrator profile menu"
              >
                <div className="admin-avatar">
                  {initial}
                </div>

                <div className="admin-user-info">
                  <strong>{displayName}</strong>
                  <span>Administrator</span>
                </div>

                <ChevronDown size={16} />

              </button>

              {profileOpen && (
                <div className="admin-profile-dropdown">

                  <div className="admin-dropdown-user">
                    <strong>{displayName}</strong>
                    <span>
                      {user?.email || "Administrator"}
                    </span>
                  </div>

                  <Link
                    to={PATHS.PUBLIC.HOME}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setProfileOpen(false)}
                  >
                    <ExternalLink size={16} />
                    View Website
                  </Link>

                  <button type="button" onClick={logout}>
                    <LogOut size={16} />
                    Logout
                  </button>

                </div>
              )}

            </div>

          </div>

        </header>

        {/* PAGE CONTENT */}
        <main className="admin-content">
          <Outlet />
        </main>

      </div>

    </div>
  );
}
