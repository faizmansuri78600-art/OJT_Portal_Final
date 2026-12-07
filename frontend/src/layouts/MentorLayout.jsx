import { Outlet } from "react-router-dom";

// Mentor shell: Navbar + Sidebar + <Outlet /> will be added after the design system arrives.
export default function MentorLayout() {
  return (
    <div>
      <header style={{ padding: 12, borderBottom: "1px solid #ddd" }}>Mentor layout</header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
