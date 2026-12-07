import { Outlet } from "react-router-dom";

// Admin shell: Navbar + Sidebar + <Outlet /> will be added after the design system arrives.
export default function AdminLayout() {
  return (
    <div>
      <header style={{ padding: 12, borderBottom: "1px solid #ddd" }}>Admin layout</header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
