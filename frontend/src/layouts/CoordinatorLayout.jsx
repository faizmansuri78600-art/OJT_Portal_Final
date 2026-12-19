import DashboardShell from "../components/layout/DashboardShell.jsx";
import { ROLES } from "../constants/roles.js";

// Same shell as every other role. Do not add role-specific colours or sizes here.
export default function CoordinatorLayout() {
  return <DashboardShell role={ROLES.COORDINATOR} />;
}
