import { Outlet } from "react-router-dom";

// Auth shell: Navbar + Sidebar + <Outlet /> will be added after the design system arrives.
export default function AuthLayout() {
  return (
    <div>
      <header style={{ padding: 12, borderBottom: "1px solid #ddd" }}>Auth layout</header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
