// import { Navigate, Outlet } from "react-router-dom";
// import useAuth from "../hooks/useAuth.js";

// // <ProtectedRoute allowedRole={ROLES.STUDENT} /> wraps every protected group.
// // Not logged in -> /login. Wrong role -> own dashboard. The SERVER still checks everything again.
// export default function ProtectedRoute({ allowedRole }) {
//   const { user, homePath } = useAuth();
//   if (!user) return <Navigate to="/login" replace />;
//   if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
//   if (user.role !== allowedRole) return <Navigate to={homePath} replace />;
//   return <Outlet />;
// }



import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import Loader from "../components/common/Loader.jsx";

// Protect routes based on authentication and user role.
export default function ProtectedRoute({ allowedRole }) {
  const { user, homePath, loading } = useAuth();

  // Wait until the saved session is verified by the backend.
  if (loading) {
    return <Loader text="Verifying your session..." />;
  }

  // User is not logged in.
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // User must change password before accessing other pages.
  if (user.mustChangePassword) {
    return <Navigate to="/change-password" replace />;
  }

  // User does not have permission for this role.
  if (user.role !== allowedRole) {
    return <Navigate to={homePath} replace />;
  }

  return <Outlet />;
}
