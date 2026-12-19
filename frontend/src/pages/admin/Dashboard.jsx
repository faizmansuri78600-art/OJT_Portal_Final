
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  Settings,
  ShieldCheck,
} from "lucide-react";

import {
  Card,
  DataState,
  EmptyState,
  PageHeader,
  StatCard,
} from "../../components/common/index.js";

import useFetch from "../../hooks/useFetch.js";
import { getAdminDashboard } from "../../services/adminService.js";
import { PATHS } from "../../routes/paths.js";
import { ROLES } from "../../constants/roles.js";
import { idOf } from "../../utils/data.js";
import { formatTimestampIST } from "../../utils/formatDate.js";

export default function Dashboard() {

  // Fetch dashboard data from existing backend API
  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() => getAdminDashboard());

  // API response data
  const users = data?.users;
  const placements = data?.placements;
  const activities = data?.recentActivity ?? [];

  // Calculate pending approvals
  const pendingApprovals = data
    ? (data.pendingStudents ?? 0) +
      (data.pendingCompanies ?? 0)
    : null;

  return (
    <div className="space-y-5">

      {/* Page Header */}
      <PageHeader
        title="Admin Dashboard"
        subtitle="Monitor and manage your OJT portal activities."
      />

      {/* Main Dashboard */}
      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!data}
        emptyTitle="No dashboard data"
        emptyText="Dashboard information is currently unavailable."
      >
        <>

          {/* First Row - Statistics */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
              label="Total Students"
              value={users?.byRole?.[ROLES.STUDENT]}
              icon={GraduationCap}
              tone="blue"
              to={PATHS.ADMIN.USERS}
            />

            <StatCard
              label="Company Coordinators"
              value={users?.byRole?.[ROLES.COMPANY]}
              icon={Building2}
              tone="blue"
              to={PATHS.ADMIN.USERS}
            />

            <StatCard
              label="Open Opportunities"
              value={data?.openOpportunities}
              icon={BriefcaseBusiness}
              tone="purple"
              to={PATHS.ADMIN.ANALYTICS}
            />

            <StatCard
              label="Ongoing OJTs"
              value={placements?.Ongoing}
              icon={Activity}
              tone="purple"
              to={PATHS.ADMIN.ANALYTICS}
            />

          </div>

          {/* Second Row - Statistics */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

            <StatCard
              label="Total Applications"
              value={data?.applications}
              icon={FileText}
              tone="blue"
              to={PATHS.ADMIN.ANALYTICS}
            />

            <StatCard
              label="Completed OJTs"
              value={placements?.Completed}
              icon={CheckCircle2}
              tone="green"
              to={PATHS.ADMIN.ANALYTICS}
            />

            <StatCard
              label="Pending Approvals"
              value={pendingApprovals}
              icon={ShieldCheck}
              tone="pink"
              hint={
                data
                  ? `${data.pendingStudents ?? 0} students · ${data.pendingCompanies ?? 0} companies`
                  : undefined
              }
              to={PATHS.ADMIN.ANALYTICS}
            />

          </div>

          {/* Recent Activity + Quick Actions */}
          <div className="grid gap-5 lg:grid-cols-3">

            {/* Recent Activity */}
            <Card
              className="lg:col-span-2"
              title="Recent Activity"
              actions={
                <Link
                  to={PATHS.ADMIN.AUDIT_LOG}
                  className="text-sm font-semibold text-link hover:underline"
                >
                  View All
                  <ArrowRight
                    size={15}
                    className="ml-1 inline"
                  />
                </Link>
              }
            >

              <DataState
                loading={false}
                error={null}
                empty={activities.length === 0}
                emptyIcon={Activity}
                emptyTitle="No recent activity"
                emptyText="New administrative activities will appear here."
              >

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[550px] text-left">

                    <thead>
                      <tr className="border-b border-line text-sm text-muted">
                        <th className="px-3 py-3 font-semibold">
                          Activity
                        </th>

                        <th className="px-3 py-3 font-semibold">
                          Entity
                        </th>

                        <th className="px-3 py-3 font-semibold">
                          Performed By
                        </th>

                        <th className="px-3 py-3 font-semibold">
                          Date & Time
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {activities.map((item, index) => (
                        <tr
                          key={idOf(item) ?? `${item.entityId}-${index}`}
                          className="border-b border-line last:border-0"
                        >

                          <td className="px-3 py-4">
                            <div className="flex items-center gap-2">
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-alt text-link">
                                <Activity size={17} />
                              </span>

                              <span className="text-sm font-semibold text-heading">
                                {item.action ?? "-"}
                              </span>
                            </div>
                          </td>

                          <td className="px-3 py-4">
                            <p className="m-0 text-sm text-body">
                              {item.entity ?? "-"}
                            </p>

                            <p className="m-0 mt-1 text-xs text-muted">
                              {item.entityId ?? "-"}
                            </p>
                          </td>

                          <td className="px-3 py-4">
                            <span className="text-sm text-body">
                              {item.actorUserId ?? "-"}
                            </span>
                          </td>

                          <td className="px-3 py-4">
                            <span className="whitespace-nowrap text-xs text-muted">
                              {formatTimestampIST(item.at)}
                            </span>
                          </td>

                        </tr>
                      ))}
                    </tbody>

                  </table>
                </div>

              </DataState>

            </Card>

            {/* Quick Actions */}
            <Card title="Quick Actions">

              <div className="space-y-3">

                {/* Manage Users */}
                <Link
                  to={PATHS.ADMIN.USERS}
                  className="flex min-h-control items-center justify-between gap-3 rounded-md border border-line bg-surface-alt p-3 no-underline hover:border-primary hover:no-underline"
                >
                  <div className="flex items-center gap-3">

                    <span className="grid h-10 w-10 place-items-center rounded-md bg-tint-blue-chip text-tint-blue-icon">
                      <ShieldCheck size={20} />
                    </span>

                    <span className="text-sm font-semibold text-heading">
                      Manage Users
                    </span>

                  </div>

                  <ArrowRight size={18} className="text-muted" />
                </Link>

                {/* System Settings */}
                <Link
                  to={PATHS.ADMIN.SETTINGS}
                  className="flex min-h-control items-center justify-between gap-3 rounded-md border border-line bg-surface-alt p-3 no-underline hover:border-primary hover:no-underline"
                >
                  <div className="flex items-center gap-3">

                    <span className="grid h-10 w-10 place-items-center rounded-md bg-tint-purple-chip text-tint-purple-icon">
                      <Settings size={20} />
                    </span>

                    <span className="text-sm font-semibold text-heading">
                      System Settings
                    </span>

                  </div>

                  <ArrowRight size={18} className="text-muted" />
                </Link>

                {/* Audit Log */}
                <Link
                  to={PATHS.ADMIN.AUDIT_LOG}
                  className="flex min-h-control items-center justify-between gap-3 rounded-md border border-line bg-surface-alt p-3 no-underline hover:border-primary hover:no-underline"
                >
                  <div className="flex items-center gap-3">

                    <span className="grid h-10 w-10 place-items-center rounded-md bg-tint-green-chip text-tint-green-icon">
                      <ClipboardList size={20} />
                    </span>

                    <span className="text-sm font-semibold text-heading">
                      Audit Log
                    </span>

                  </div>

                  <ArrowRight size={18} className="text-muted" />
                </Link>

              </div>

            </Card>

          </div>

        </>
      </DataState>

    </div>
  );
}
