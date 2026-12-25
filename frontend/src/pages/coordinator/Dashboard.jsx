import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  GraduationCap,
  ListChecks,
  Megaphone,
  Newspaper,
  UserCheck,
  UsersRound,
} from "lucide-react";
import { Button, Card, DataState, EmptyState, PageHeader, ProgressBar, ProgressRing, StatCard } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import { getCoordinatorDashboard } from "../../services/coordinatorService.js";

// OWNER: Noziya
// Route: /coordinator/dashboard
// Data: GET /coordinator/dashboard -> { pending: { students, companies, mentorAssignments, resultsToFinalize }, stats: { verifiedStudents, approvedCompanies, assignedOjts, ongoingOjts, completedOjts, finalizedResults } }

const K = PATHS.COORDINATOR;

// Layout config only (labels, icons, links). Every number on screen comes from the API response.
const QUEUES = [
  { key: "students", label: "Pending students", action: "Verify students", icon: GraduationCap, to: K.STUDENTS },
  { key: "companies", label: "Pending companies", action: "Review companies", icon: Building2, to: K.COMPANIES },
  { key: "mentorAssignments", label: "Pending mentor assignments", action: "Assign mentors", icon: UsersRound, to: K.MENTOR_ASSIGNMENT },
  { key: "resultsToFinalize", label: "Results ready", action: "Finalise results", icon: Award, to: K.TRACKING },
];

// Program overview cards. Each one opens the page that lists exactly those records.
const OVERVIEW = [
  { key: "verifiedStudents", label: "Verified students", icon: UserCheck, to: `${K.STUDENTS}?tab=Verified`, action: "View students" },
  { key: "approvedCompanies", label: "Approved companies", icon: Building2, to: `${K.COMPANIES}?tab=Approved`, action: "View companies" },
  { key: "assignedOjts", label: "Mentor assignments", icon: UsersRound, to: `${K.TRACKING}?status=Assigned`, action: "View placements", hint: "Placements with a mentor, not started" },
  { key: "ongoingOjts", label: "OJT in progress", icon: Briefcase, to: `${K.TRACKING}?status=Ongoing`, action: "View placements" },
];

const SHORTCUTS = [
  { label: "OJT tracking", icon: ListChecks, to: K.TRACKING },
  { label: "Create announcement", icon: Megaphone, to: K.ANNOUNCEMENTS },
  { label: "Publish news", icon: Newspaper, to: K.NEWS },
  { label: "Open reports", icon: BarChart3, to: K.REPORTS },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => getCoordinatorDashboard(), []);

  const pending = data?.pending ?? {};
  const stats = data?.stats ?? {};

  const placements = [
    { label: "Assigned", value: stats.assignedOjts ?? 0 },
    { label: "Ongoing", value: stats.ongoingOjts ?? 0 },
    { label: "Completed", value: stats.completedOjts ?? 0 },
  ];
  const totalPlacements = placements.reduce((sum, item) => sum + item.value, 0);

  return (
    <>
      <PageHeader title="Coordinator Dashboard" subtitle="Overview of OJT program, students, companies, and progress." />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!data}
        emptyTitle="No dashboard data yet"
        emptyText="Numbers appear here as soon as students, companies and placements are added to the portal."
      >
        <section aria-labelledby="dash-queues" className="mb-6">
          <h2 id="dash-queues" className="mb-3 mt-0 text-h3">Needs your attention</h2>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {QUEUES.map(({ key, label, action, icon, to }) => (
              <Link key={key} to={to} className="block rounded-lg" aria-label={`${label}: ${pending[key] ?? 0}. ${action}`}>
                <StatCard
                  className="card-hover h-full"
                  label={label}
                  value={pending[key] ?? 0}
                  icon={icon}
                  hint={
                    <span className="inline-flex items-center gap-1 font-semibold text-link">
                      {action}
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  }
                />
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="dash-overview" className="mb-6">
          <h2 id="dash-overview" className="mb-3 mt-0 text-h3">Program overview</h2>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {OVERVIEW.map(({ key, label, icon, to, action, hint }) => (
              <Link key={key} to={to} className="block rounded-lg" aria-label={`${label}: ${stats[key] ?? 0}. ${action}`}>
                <StatCard
                  className="card-hover h-full"
                  label={label}
                  value={stats[key] ?? 0}
                  icon={icon}
                  hint={
                    <span className="flex flex-col gap-0.5">
                      {hint && <span className="text-muted">{hint}</span>}
                      <span className="inline-flex items-center gap-1 font-semibold text-link">
                        {action}
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </span>
                  }
                />
              </Link>
            ))}
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="OJT progress">
            {totalPlacements === 0 ? (
              <EmptyState title="No placements yet" text="Placements appear here once mentors are assigned to accepted offers." />
            ) : (
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                <div className="flex-none">
                  <ProgressRing value={stats.completedOjts ?? 0} max={totalPlacements} size={140} caption="Completed" />
                </div>
                <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
                  {placements.map((item) => (
                    <ProgressBar key={item.label} label={item.label} value={item.value} max={totalPlacements} />
                  ))}
                  <p className="m-0 text-sm text-muted">
                    Results finalised: <span className="font-semibold text-heading">{stats.finalizedResults ?? 0}</span>
                  </p>
                </div>
              </div>
            )}
          </Card>

          <Card title="Quick actions">
            <div className="grid gap-3 sm:grid-cols-2">
              {SHORTCUTS.map(({ label, icon: Icon, to }) => (
                <Button key={to} variant="secondary" icon={Icon} className="justify-start" onClick={() => navigate(to)}>
                  {label}
                </Button>
              ))}
            </div>
          </Card>
        </div>
      </DataState>
    </>
  );
}
