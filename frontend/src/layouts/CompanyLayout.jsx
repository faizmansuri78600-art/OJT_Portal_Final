import { Outlet } from "react-router-dom";

// Company shell: Navbar + Sidebar + <Outlet /> will be added after the design system arrives.
export default function CompanyLayout() {
  return (
    <div>
      <header style={{ padding: 12, borderBottom: "1px solid #ddd" }}>Company layout</header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
