import { useEffect, useState } from "react";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { Link } from "react-router-dom";
import { Card, DataState, DataTable, PageHeader, StatCard } from "../../components/common";
import { getAdminDashboard } from "../../services/adminService.js";
import { formatTimestampIST } from "../../utils/formatDate.js";
import { PATHS } from "../../routes/paths.js";

export default function Dashboard() {
  const { data: d, loading, error, reload } = useFetch(() => getAdminDashboard(), []);
  const stats = d ? [["Students", d.users.byRole.Student], ["Company users", d.users.byRole.CompanyCoordinator], ["Open opportunities", d.openOpportunities],
    ["Ongoing OJTs", d.placements.Ongoing], ["Applications", d.applications], ["Completed OJTs", d.placements.Completed],
    ["Pending students", d.pendingStudents], ["Pending companies", d.pendingCompanies]] : [];
  return (<>
    <PageHeader title="Dashboard" subtitle="System overview" />
    <DataState loading={loading} error={error} onRetry={reload} empty={!d}>
      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([l, v]) => <StatCard key={l} label={l} value={v} />)}</div>
      <div className="mb-4 flex gap-4 text-link"><Link to={PATHS.ADMIN.USERS}>Manage users</Link><Link to={PATHS.ADMIN.SETTINGS}>Settings</Link><Link to={PATHS.ADMIN.AUDIT_LOG}>Audit log</Link></div>
      <Card title="Recent activity"><DataTable rows={d?.recentActivity || []} rowKey="id" columns={[
        { key: "at", header: "When", render: (r) => formatTimestampIST(r.at) }, { key: "action", header: "Action" },
        { key: "entity", header: "Entity" }, { key: "entityId", header: "ID" }]} /></Card>
    </DataState>
  </>);
}
