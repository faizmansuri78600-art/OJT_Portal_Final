import { Outlet } from "react-router-dom";

// Public shell: Navbar + Sidebar + <Outlet /> will be added after the design system arrives.
export default function PublicLayout() {
  return (
    <div>
      <header style={{ padding: 12, borderBottom: "1px solid #ddd" }}>Public layout</header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
