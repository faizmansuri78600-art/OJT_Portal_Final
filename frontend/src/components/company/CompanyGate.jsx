import { createContext, useContext, useMemo } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ErrorState, Loader } from "../common";
import useFetch from "../../hooks/useFetch.js";
import * as companyService from "../../services/companyService.js";
import { PATHS } from "../../routes/paths.js";

// OWNER: Hafsa
// Approval gate for every /company route. Sits INSIDE CompanyLayout so the shell (sidebar, topbar) stays visible:
//   <Route element={<CompanyLayout />}><Route element={<CompanyGate />}> ...company pages... </Route></Route>
//
// getMyCompany() is called ONCE when the company area opens and cached here (not on every route change).
// Real backend shape: GET /companies/me -> { company: {...companies doc}, coordinator: {...} }.
//
// Rule: approvalStatus !== "Approved" -> only /company/pending opens.
// One deliberate exception: a Rejected company may also open /company/profile, because the backend only lets a
// Rejected company edit and resubmit its details there (status then goes back to Pending).
const CompanyContext = createContext(null);

// { company, coordinator, status, refresh }  refresh() reloads the cached company (call it after a profile save).
// eslint-disable-next-line react-refresh/only-export-components
export const useCompany = () => useContext(CompanyContext);

export default function CompanyGate() {
  const { pathname } = useLocation();
  const { data, loading, error, reload } = useFetch(() => companyService.getMyCompany(), []);

  const value = useMemo(
    () => ({ company: data?.company ?? null, coordinator: data?.coordinator ?? null, status: data?.company?.approvalStatus ?? null, refresh: reload }),
    [data, reload]
  );

  if (!data && loading) return <Loader text="Loading your company..." />;
  if (!data && error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const path = pathname.replace(/\/+$/, "") || "/";
  const status = value.status;
  const approved = status === "Approved";
  const allowed = [PATHS.COMPANY.APPROVAL_PENDING];
  if (status === "Rejected") allowed.push(PATHS.COMPANY.COMPANY_PROFILE);

  if (!approved && !allowed.includes(path)) return <Navigate to={PATHS.COMPANY.APPROVAL_PENDING} replace />;
  if (approved && path === PATHS.COMPANY.APPROVAL_PENDING) return <Navigate to={PATHS.COMPANY.DASHBOARD} replace />;

  return (
    <CompanyContext.Provider value={value}>
      <Outlet />
    </CompanyContext.Provider>
  );
}
