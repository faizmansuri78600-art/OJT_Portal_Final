import { Outlet } from "react-router-dom";

// Student shell: Navbar + Sidebar + <Outlet /> will be added after the design system arrives.
export default function StudentLayout() {
  return (
    <div>
      <header style={{ padding: 12, borderBottom: "1px solid #ddd" }}>Student layout</header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
