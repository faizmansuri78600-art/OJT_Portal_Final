import { Link } from "react-router-dom";
import { Award, Briefcase, CheckSquare, FileText, PieChart, Users } from "lucide-react";
import { AlertBanner, Avatar, DashboardHero, DataTable, DataState, SectionCard, StatCard, StatusBadge } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import * as companyService from "../../services/companyService.js";
import { getStatusTone } from "../../constants/statusColors.js";
import { asItems } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/dashboard
// Reference: Dashboard.jpeg + student dashboard (design v2.1).
// Real backend shape, GET /company/dashboard:
//   { company{id,name,approvalStatus}, applicants, applicantsByStatus{...}, opportunitiesByStatus{...},
//     placementsByStatus{...}, ongoingStudents, pendingAttendance, certificatesToIssue }
// The mockup's "Applications Overview (last 30 days)" line chart is NOT built: the API has no per-day numbers.
// Three independent useFetch calls: one failing block never blanks the page.

// stroke class per badge tone (written out in full so Tailwind can see every class)
const TONE_STROKE = {
  success: "stroke-success-dot", warning: "stroke-warning-dot", danger: "stroke-danger-dot",
  info: "stroke-info-dot", accent: "stroke-accent-dot", neutral: "stroke-neutral-dot",
};

function StatusDonut({ entries, total }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="relative h-44 w-44 flex-none">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label={`${total} applications by status`}>
        <circle cx="70" cy="70" r={R} strokeWidth="18" className="fill-none stroke-line" />
        {entries.filter((e) => e.count > 0).map((e) => {
          const len = (e.count / total) * C;
          const circle = (
            <circle key={e.status} cx="70" cy="70" r={R} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset}
              className={`fill-none ${TONE_STROKE[getStatusTone(e.status)] || TONE_STROKE.neutral}`} />
          );
          offset += len;
          return circle;
        })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="text-[28px] font-extrabold leading-none text-heading">{total}</span>
        <span className="text-caption text-muted">Applications</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const dash = useFetch(() => companyService.getCompanyDashboard());
  const opps = useFetch(() => companyService.listMyOpportunities({ page: 1, limit: 5 }));
  const apps = useFetch(() => companyService.listApplications({ page: 1, limit: 5 }));

  const d = dash.data;
  const total = d?.applicants ?? 0;
  const entries = Object.entries(d?.applicantsByStatus ?? {}).map(([status, count]) => ({ status, count })); // keys come from the API
  const toIssue = d?.certificatesToIssue ?? 0;

  const oppColumns = [
    { key: "title", header: "Opportunity", render: (r) => <span className="font-semibold text-heading">{r.title}</span> },
    { key: "applicantCount", header: "Applications" },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];
  const appColumns = [
    { key: "student", header: "Student", render: (r) => (
      <span className="flex items-center gap-2.5"><Avatar name={r.student?.name || ""} size={32} /><span className="font-semibold text-heading">{r.student?.name || "-"}</span></span>
    ) },
    { key: "department", header: "Program", render: (r) => r.student?.department || "-" },
    { key: "appliedOn", header: "Applied on", render: (r) => formatDateOnly(r.appliedOn) },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <DashboardHero
        title="Company Dashboard"
        greeting={d?.company?.name ? `Welcome, ${d.company.name}` : "Welcome"}
        subtitle="Overview of your OJT activities, opportunities, applications and students."
      />

      {toIssue > 0 && (
        <AlertBanner tone="info" title="Certificates ready" action={{ label: "Issue certificates", to: PATHS.COMPANY.CERTIFICATES }} className="mb-5">
          {toIssue} {toIssue === 1 ? "certificate is" : "certificates are"} ready to be issued.
        </AlertBanner>
      )}

      <div className="mb-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard tone="blue" icon={FileText} label="Applicants" value={d?.applicants} to={PATHS.COMPANY.APPLICATIONS} />
        <StatCard tone="purple" icon={Briefcase} label="Open opportunities" value={d?.opportunitiesByStatus?.Open} to={PATHS.COMPANY.MANAGE_OPPORTUNITIES} />
        <StatCard tone="green" icon={Users} label="Ongoing students" value={d?.ongoingStudents} to={PATHS.COMPANY.SELECTED_STUDENTS} />
        <StatCard tone="pink" icon={CheckSquare} label="Pending attendance" value={d?.pendingAttendance} to={PATHS.COMPANY.ATTENDANCE_APPROVAL} />
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <SectionCard icon={PieChart} title="Applications by status">
          <DataState loading={dash.loading} error={dash.error} onRetry={dash.reload} empty={total === 0} emptyIcon={FileText} emptyTitle="No applications yet" emptyText="Applications will appear here once students apply to your opportunities.">
            <div className="flex flex-wrap items-center justify-center gap-6">
              <StatusDonut entries={entries} total={total} />
              <ul className="m-0 flex min-w-[200px] flex-1 list-none flex-col gap-2 p-0">
                {entries.map((e) => (
                  <li key={e.status} className="flex items-center justify-between gap-3 text-sm">
                    <StatusBadge status={e.status} />
                    <span className="font-semibold text-heading">{e.count} <span className="font-normal text-muted">({((e.count / total) * 100).toFixed(1)}%)</span></span>
                  </li>
                ))}
              </ul>
            </div>
          </DataState>
        </SectionCard>

        <SectionCard icon={Award} title="Certificates and placements">
          <DataState loading={dash.loading} error={dash.error} onRetry={dash.reload} empty={!d} emptyTitle="No data yet">
            <ul className="m-0 flex list-none flex-col divide-y divide-line p-0">
              {Object.entries(d?.placementsByStatus ?? {}).map(([status, count]) => (
                <li key={status} className="flex items-center justify-between py-2.5 first:pt-0">
                  <StatusBadge status={status} />
                  <span className="text-sm font-semibold text-heading">{count}</span>
                </li>
              ))}
              <li className="flex items-center justify-between py-2.5 pb-0 text-sm text-body">
                <span>Certificates to issue</span>
                <span className="font-semibold text-heading">{toIssue}</span>
              </li>
            </ul>
          </DataState>
        </SectionCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard icon={Briefcase} title="Recent opportunities" actions={<Link to={PATHS.COMPANY.MANAGE_OPPORTUNITIES} className="text-sm font-semibold">View all</Link>}>
          <DataTable columns={oppColumns} rows={asItems(opps.data)} loading={opps.loading} error={opps.error} onRetry={opps.reload} emptyTitle="No opportunities yet" emptyText="Post your first opportunity to start receiving applications." />
        </SectionCard>
        <SectionCard icon={FileText} title="Recent applications" actions={<Link to={PATHS.COMPANY.APPLICATIONS} className="text-sm font-semibold">View all</Link>}>
          <DataTable columns={appColumns} rows={asItems(apps.data)} loading={apps.loading} error={apps.error} onRetry={apps.reload} emptyTitle="No applications yet" emptyText="Student applications will be listed here." />
        </SectionCard>
      </div>
    </div>
  );
}
