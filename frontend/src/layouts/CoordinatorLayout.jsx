import { Outlet } from "react-router-dom";

// Coordinator shell: Navbar + Sidebar + <Outlet /> will be added after the design system arrives.
export default function CoordinatorLayout() {
  return (
    <div>
      <header style={{ padding: 12, borderBottom: "1px solid #ddd" }}>Coordinator layout</header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
