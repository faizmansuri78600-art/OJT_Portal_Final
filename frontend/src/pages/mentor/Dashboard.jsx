import { Link } from "react-router-dom";
import { ArrowRight, Bell, CalendarDays, ClipboardCheck, ClipboardList, FileText, UserPen, Users } from "lucide-react";
import { DataState, EmptyState } from "../../components/common";
import useAuth from "../../hooks/useAuth.js";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import * as mentorService from "../../services/mentorService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateIST } from "../../utils/formatDate.js";
import { cn } from "../../utils/cn.js";

// OWNER: Ayesha | Route: /mentor/dashboard
// Data (nothing on screen is hard-coded, every number comes from the API):
//   GET /mentor/dashboard -> { assignedStudents, pendingDiaries, pendingReports, upcomingVivas, notifications[] }
//   GET /mentor/students  -> [{ ojtId, name, approvedHours, requiredHours, status, ... }]   (used for the OJT Progress donut)
// Two independent fetches: if the students call fails, the cards and activities still show.

const M = PATHS.MENTOR;

// Icon chip colours come from the theme tokens, so light and dark mode both work.
const TONES = {
  blue: "bg-tint-blue-chip text-tint-blue-icon",
  purple: "bg-tint-purple-chip text-tint-purple-icon",
  green: "bg-tint-green-chip text-tint-green-icon",
  orange: "bg-warning-bg text-warning-dot",
};

// Layout config only (labels, icons, links). `key` is the field name in the API response.
const STATS = [
  { key: "assignedStudents", label: "Assigned Students", icon: Users, tone: "blue", to: M.ASSIGNED_STUDENTS },
  { key: "pendingDiaries", label: "Diary Submissions", icon: ClipboardList, tone: "purple", to: M.DIARY_REVIEW },
  { key: "pendingReports", label: "Report Submissions", icon: FileText, tone: "green", to: M.REPORT_REVIEW },
  { key: "upcomingVivas", label: "Evaluations Pending", icon: ClipboardCheck, tone: "orange", to: M.EVALUATION },
];

// Donut colours: fixed brand colours / theme tokens only (stroke for the ring, bg for the legend dot).
const RING = {
  completed: { stroke: "stroke-brand-500", dot: "bg-brand-500" },
  inProgress: { stroke: "stroke-cyan-400", dot: "bg-cyan-400" },
  notStarted: { stroke: "stroke-neutral-dot/40", dot: "bg-neutral-dot/40" },
};

const surface = "rounded-lg border border-line bg-surface shadow-card";

// "Tue, Dec 14, 2026" in IST
const todayLabel = () =>
  new Date().toLocaleDateString("en-US", { timeZone: "Asia/Kolkata", weekday: "short", month: "short", day: "numeric", year: "numeric" });

// "2 hours ago". Accepts an ISO string or Mongo extended JSON ({ $date }).
function timeAgo(value) {
  const raw = value && typeof value === "object" && value.$date ? value.$date : value;
  const time = raw ? new Date(raw).getTime() : NaN;
  if (Number.isNaN(time)) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
  const unit = (n, word) => `${n} ${word}${n === 1 ? "" : "s"} ago`;
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return unit(Math.floor(seconds / 60), "minute");
  if (seconds < 86400) return unit(Math.floor(seconds / 3600), "hour");
  if (seconds < 7 * 86400) return unit(Math.floor(seconds / 86400), "day");
  return formatDateIST(raw);
}

// Notification type (set by the backend) -> icon and colour of the activity row.
function activityMeta(type = "") {
  const t = String(type).toLowerCase();
  if (t.includes("report")) return { icon: FileText, tone: "green" };
  if (t.includes("diary")) return { icon: ClipboardList, tone: "blue" };
  if (t.includes("result") || t.includes("evaluation") || t.includes("viva")) return { icon: UserPen, tone: "orange" };
  if (t.includes("mentor")) return { icon: Users, tone: "purple" };
  return { icon: Bell, tone: "blue" };
}

// Placements -> donut numbers. Completed = all required hours approved, Not started = no approved hours yet.
function summarize(students) {
  const total = students.length;
  let completed = 0;
  let inProgress = 0;
  let approved = 0;
  let required = 0;
  students.forEach((s) => {
    const done = Number(s.approvedHours) || 0;
    const need = Number(s.requiredHours) || 0;
    approved += done;
    required += need;
    if (need > 0 && done >= need) completed += 1;
    else if (done > 0) inProgress += 1;
  });
  const notStarted = total - completed - inProgress;
  const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
  const completedPct = pct(completed);
  const inProgressPct = pct(inProgress);
  return {
    total,
    counts: { completed, inProgress, notStarted },
    pcts: { completed: completedPct, inProgress: inProgressPct, notStarted: total ? Math.max(0, 100 - completedPct - inProgressPct) : 0 },
    overall: required > 0 ? Math.min(100, Math.round((approved / required) * 100)) : 0,
  };
}

function StatBox({ label, value, icon: Icon, tone, to }) {
  return (
    <Link to={to} className="block rounded-lg no-underline transition duration-200 hover:-translate-y-0.5 hover:no-underline hover:shadow-card-hover" aria-label={`${label}: ${value ?? "loading"}`}>
      <div className={cn(surface, "h-full p-5")}>
        <span className={cn("flex h-14 w-14 items-center justify-center rounded-lg", TONES[tone])}>
          <Icon size={28} aria-hidden="true" />
        </span>
        <p className="m-0 mt-3 text-[32px] font-extrabold leading-tight text-heading">{value ?? "\u2014"}</p>
        <p className="m-0 text-[17px] font-medium text-heading">{label}</p>
      </div>
    </Link>
  );
}

// SVG donut. Segments start at 12 o'clock and run clockwise: Completed, In Progress, Not Started.
function Donut({ summary }) {
  const size = 200;
  const stroke = 38;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const { total, counts, overall } = summary;
  const segments = [
    { key: "completed", value: counts.completed },
    { key: "inProgress", value: counts.inProgress },
    { key: "notStarted", value: counts.notStarted },
  ];
  let offset = 0;
  return (
    <div className="relative flex flex-none items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="-rotate-90" role="img" aria-label={`Overall progress ${overall} percent`}>
        {total === 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={RING.notStarted.stroke} />}
        {total > 0 && segments.map(({ key, value }) => {
          const length = (value / total) * c;
          const el = value > 0 && (
            <circle key={key} cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={RING[key].stroke}
              strokeDasharray={`${length} ${c - length}`} strokeDashoffset={-offset} />
          );
          offset += length;
          return el;
        })}
      </svg>
      <div className="absolute text-center leading-tight">
        <p className="m-0 text-[32px] font-extrabold text-heading">{total ? `${overall}%` : "\u2014"}</p>
        <p className="m-0 text-base font-medium text-heading">Overall<br />Progress</p>
      </div>
    </div>
  );
}

function ProgressCard({ students }) {
  const list = asItems(students.data);
  const summary = summarize(list);
  const legend = [
    { key: "completed", label: "Completed" },
    { key: "inProgress", label: "In Progress" },
    { key: "notStarted", label: "Not Started" },
  ];
  return (
    <section className={cn(surface, "p-6")} aria-labelledby="mentor-progress">
      <h3 id="mentor-progress" className="m-0 mb-4 text-h2">OJT Progress</h3>
      <DataState loading={students.loading} error={students.error} onRetry={students.reload} empty={!list.length}
        emptyIcon={Users} emptyTitle="No assigned students yet" emptyText="Progress appears here once students are assigned to you.">
        <div className="flex flex-wrap items-center justify-center gap-8 py-2 sm:justify-start sm:gap-10">
          <Donut summary={summary} />
          <ul className="m-0 flex list-none flex-col gap-5 p-0">
            {legend.map(({ key, label }) => (
              <li key={key} className="flex items-center gap-3 text-lg font-medium text-heading">
                <span className={cn("h-3.5 w-3.5 flex-none rounded-full", RING[key].dot)} aria-hidden="true" />
                {label} ({summary.pcts[key]}%)
              </li>
            ))}
          </ul>
        </div>
      </DataState>
    </section>
  );
}

function ActivityCard({ notifications }) {
  const items = asItems(notifications).slice(0, 3);
  return (
    <section className={cn(surface, "flex flex-col p-6")} aria-labelledby="mentor-activities">
      <h3 id="mentor-activities" className="m-0 mb-2 text-h2">Recent Activities</h3>
      {items.length === 0 ? (
        <EmptyState icon={Bell} title="No recent activity" text="Diary and report submissions from your students will show up here." />
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-line p-0">
          {items.map((n) => {
            const { icon: Icon, tone } = activityMeta(n.type);
            const body = (
              <>
                <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-lg", TONES[tone])}>
                  <Icon size={24} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-[17px] leading-snug text-heading", n.isRead ? "font-medium" : "font-bold")}>{n.message}</span>
                  <span className="block text-sm text-muted">{timeAgo(n.sentOn)}</span>
                </span>
              </>
            );
            const row = "flex items-center gap-4 py-3.5";
            return (
              <li key={idOf(n)}>
                {typeof n.link === "string" && n.link.startsWith("/")
                  ? <Link to={n.link} className={cn(row, "no-underline hover:no-underline")}>{body}</Link>
                  : <div className={row}>{body}</div>}
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-auto flex justify-end pt-3">
        <Link to={M.NOTIFICATIONS} className="inline-flex items-center gap-1.5 text-base font-bold text-link no-underline hover:underline">
          View All <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const dash = useFetch(() => mentorService.getMentorDashboard());
  const students = useFetch(() => mentorService.listAssignedStudents());
  const d = dash.data;

  return (
    <div>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 text-[38px] font-extrabold leading-tight">Mentor Dashboard</h1>
          <h2 className="m-0 mt-1 text-xl font-medium">{user?.name ? `Welcome back, ${user.name}!` : "Welcome back!"}</h2>
          <p className="m-0 mt-1 text-lg text-body">Here&apos;s an overview of your assigned students and their OJT progress.</p>
        </div>
        <div className="inline-flex h-11 flex-none items-center gap-2.5 rounded-md border border-line bg-surface px-4 text-[17px] font-semibold text-heading shadow-card">
          <CalendarDays size={20} aria-hidden="true" />
          {todayLabel()}
        </div>
      </header>

      {dash.error ? (
        <DataState error={dash.error} onRetry={dash.reload} />
      ) : (
        <>
          <div className="mb-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {STATS.map(({ key, ...stat }) => (
              <StatBox key={key} {...stat} value={d ? d[key] ?? 0 : undefined} />
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <ProgressCard students={students} />
            <ActivityCard notifications={d?.notifications} />
          </div>
        </>
      )}
    </div>
  );
}
