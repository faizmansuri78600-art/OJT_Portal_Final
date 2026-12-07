import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";

// <ProtectedRoute allowedRole={ROLES.STUDENT} /> wraps every protected group.
// Not logged in -> /login. Wrong role -> own dashboard. The SERVER still checks everything again.
export default function ProtectedRoute({ allowedRole }) {
  const { user, homePath } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (user.role !== allowedRole) return <Navigate to={homePath} replace />;
  return <Outlet />;
}
