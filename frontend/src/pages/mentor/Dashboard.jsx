import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, Bell, CalendarDays, ClipboardCheck, ClipboardList, FileText, RefreshCw, UserPen, Users } from "lucide-react";
import { Avatar, DashboardHero, DataState, EmptyState, StatusBadge } from "../../components/common";
import useAuth from "../../hooks/useAuth.js";
import { PATHS, buildPath } from "../../routes/paths.js";
import * as mentorService from "../../services/mentorService.js";
import { getErrorMessage } from "../../services/api.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateIST } from "../../utils/formatDate.js";
import { cn } from "../../utils/cn.js";

// OWNER: Ayesha | Route: /mentor/dashboard
// Live dashboard. Every number comes from the API (no mock data):
//   GET /mentor/dashboard -> { assignedStudents, pendingDiaries, pendingReports, upcomingVivas, notifications[] }
//   GET /mentor/students  -> [{ ojtId, name, rollNumber, companyName, status, approvedHours, requiredHours }]
//   GET /mentor/diary     -> submitted diaries waiting for review  [{ _id, studentName, weekNumber, isLate, submittedOn }]
//   GET /mentor/reports   -> final reports (only status "Submitted" are shown here)
// Dynamic behaviour: refreshes every minute and when the tab gets focus (old data stays on screen while it refreshes),
// numbers count up, the donut draws itself and its legend is interactive, one failing block never blanks the page.

const M = PATHS.MENTOR;
const REFRESH_MS = 60000;

// Icon chip colours come from the theme tokens, so light and dark mode both work.
const TONES = {
  blue: "bg-tint-blue-chip text-tint-blue-icon",
  purple: "bg-tint-purple-chip text-tint-purple-icon",
  green: "bg-tint-green-chip text-tint-green-icon",
  orange: "bg-warning-bg text-warning-dot",
};

// Coloured top edge of a stat card (theme tokens, so light and dark both work).
const ACCENTS = {
  blue: "border-t-tint-blue-icon",
  purple: "border-t-tint-purple-icon",
  green: "border-t-tint-green-icon",
  orange: "border-t-warning-dot",
};

// Layout config only. `attention` = show a pulsing dot while there is something to review.
const STATS = [
  { key: "assignedStudents", label: "Assigned Students", icon: Users, tone: "blue", to: M.ASSIGNED_STUDENTS, hint: "Active placements" },
  { key: "pendingDiaries", label: "Diary Submissions", icon: ClipboardList, tone: "purple", to: M.DIARY_REVIEW, attention: true, hint: "Waiting for review" },
  { key: "pendingReports", label: "Report Submissions", icon: FileText, tone: "green", to: M.REPORT_REVIEW, attention: true, hint: "Waiting for review" },
  { key: "upcomingVivas", label: "Evaluations Pending", icon: ClipboardCheck, tone: "orange", to: M.EVALUATION, attention: true, hint: "Vivas and marks due" },
];

// Donut colours: fixed brand colours / theme tokens only (stroke for the ring, bg for the legend dot).
const RING = {
  completed: { stroke: "stroke-brand-500", dot: "bg-brand-500", label: "Completed" },
  inProgress: { stroke: "stroke-cyan-400", dot: "bg-cyan-400", label: "In Progress" },
  notStarted: { stroke: "stroke-neutral-dot/40", dot: "bg-neutral-dot/40", label: "Not Started" },
};

const surface = "rounded-lg border border-line bg-surface shadow-card";

/* ---------- helpers ---------- */

// "Tue, Dec 14, 2026" in IST
const todayLabel = () =>
  new Date().toLocaleDateString("en-US", { timeZone: "Asia/Kolkata", weekday: "short", month: "short", day: "numeric", year: "numeric" });

// "2 hours ago". Accepts an ISO string, a number, or Mongo extended JSON ({ $date }).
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

const progressOf = (s) => {
  const need = Number(s.requiredHours) || 0;
  const done = Number(s.approvedHours) || 0;
  return need > 0 ? Math.min(100, Math.round((done / need) * 100)) : 0;
};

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

/* ---------- hooks (local to this page) ---------- */

// Like useFetch, but refreshes by itself and keeps the old data on screen while it does.
// A failed background refresh keeps the last good data; an error only shows when there is no data yet.
function useLive(fetcher, intervalMs = REFRESH_MS) {
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const alive = useRef(true);
  const [state, setState] = useState({ data: null, error: null, loading: true, refreshing: false, updatedAt: null });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, refreshing: true }));
    try {
      const data = await fetcherRef.current();
      if (alive.current) setState({ data, error: null, loading: false, refreshing: false, updatedAt: Date.now() });
    } catch (err) {
      if (alive.current) setState((s) => ({ ...s, error: s.data ? null : getErrorMessage(err), loading: false, refreshing: false }));
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    load();
    const timer = setInterval(() => { if (document.visibilityState === "visible") load(); }, intervalMs);
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, intervalMs]);

  return { ...state, reload: load };
}

// Animates a number from its previous value to the new one (skipped when the user prefers reduced motion).
function useCountUp(target, duration = 800) {
  const [value, setValue] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (typeof target !== "number") return undefined;
    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || from.current === target) {
      from.current = target;
      setValue(target);
      return undefined;
    }
    const start = performance.now();
    const origin = from.current;
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(origin + (target - origin) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return typeof target === "number" ? value : undefined;
}

// Re-render every `ms` so "Updated 2 minutes ago" stays true.
function useTick(ms = 30000) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}

/* ---------- blocks ---------- */

// Fades and slides a block in once, one after the other (index * 70 ms). No animation when the user prefers reduced motion.
function Reveal({ index = 0, className, children }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className={cn("transition duration-500 ease-out motion-reduce:transition-none", shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0", className)}
      style={{ transitionDelay: `${index * 70}ms` }}>
      {children}
    </div>
  );
}

// Card heading with a small icon chip.
function SectionTitle({ id, icon: Icon, tone = "blue", children }) {
  return (
    <h3 id={id} className="m-0 flex items-center gap-3 text-h2">
      <span className={cn("flex h-9 w-9 flex-none items-center justify-center rounded-md", TONES[tone])}><Icon size={20} aria-hidden="true" /></span>
      {children}
    </h3>
  );
}

function StatBox({ label, value, icon: Icon, tone, to, attention, hint }) {
  const shown = useCountUp(value);
  const needsAttention = attention && typeof value === "number" && value > 0;
  return (
    <Link to={to} className="block rounded-lg no-underline transition duration-200 hover:-translate-y-0.5 hover:no-underline hover:shadow-card-hover" aria-label={`${label}: ${value ?? "loading"}`}>
      <div className={cn(surface, "group h-full border-t-4 p-5", ACCENTS[tone])}>
        <div className="flex items-start justify-between gap-3">
          <span className={cn("relative flex h-14 w-14 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110", TONES[tone])}>
            <Icon size={28} aria-hidden="true" />
            {needsAttention && <span className="absolute -right-1 -top-1 h-3 w-3 animate-pulse rounded-full border-2 border-surface bg-danger-dot" aria-hidden="true" />}
          </span>
          <ArrowRight size={18} className="mt-1 text-muted opacity-0 transition-opacity duration-200 group-hover:opacity-100" aria-hidden="true" />
        </div>
        <p className="m-0 mt-3 text-[32px] font-extrabold leading-tight text-heading">{shown ?? "\u2014"}</p>
        <p className="m-0 text-[17px] font-medium text-heading">{label}</p>
        {hint && (
          <p className={cn("m-0 mt-1 text-sm", needsAttention ? "font-semibold text-warning-text" : "text-muted")}>
            {attention && typeof value === "number" && value === 0 ? "All caught up" : hint}
          </p>
        )}
      </div>
    </Link>
  );
}

// SVG donut. Segments start at 12 o'clock and run clockwise. They draw themselves on load; the legend highlights a segment.
function Donut({ summary, active }) {
  const size = 200;
  const stroke = 38;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const { total, counts, pcts, overall } = summary;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);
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
          const length = ready ? (value / total) * c : 0;
          const start = (offset / total) * c;
          offset += value;
          if (value === 0) return null;
          return (
            <circle key={key} cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke}
              className={cn(RING[key].stroke, "transition-all duration-700 ease-out", active && active !== key && "opacity-30")}
              strokeDasharray={`${length} ${c - length}`} strokeDashoffset={-start} />
          );
        })}
      </svg>
      <div className="absolute text-center leading-tight">
        <p className="m-0 text-[32px] font-extrabold text-heading">{total ? `${active ? pcts[active] : overall}%` : "\u2014"}</p>
        <p className="m-0 text-base font-medium text-heading">
          {active ? <>{RING[active].label}</> : <>Overall<br />Progress</>}
        </p>
      </div>
    </div>
  );
}

function ProgressCard({ students }) {
  const [active, setActive] = useState(null);
  const list = asItems(students.data);
  const summary = summarize(list);
  return (
    <section className={cn(surface, "h-full p-6")} aria-labelledby="mentor-progress">
      <div className="mb-4"><SectionTitle id="mentor-progress" icon={Users} tone="blue">OJT Progress</SectionTitle></div>
      <DataState loading={students.loading} error={students.error} onRetry={students.reload} empty={!list.length}
        emptyIcon={Users} emptyTitle="No assigned students yet" emptyText="Progress appears here once students are assigned to you.">
        <div className="flex flex-wrap items-center justify-center gap-6 py-2 sm:flex-nowrap sm:justify-start sm:gap-8">
          <Donut summary={summary} active={active} />
          <ul className="m-0 flex min-w-0 list-none flex-col gap-2 p-0">
            {Object.keys(RING).map((key) => (
              <li key={key}>
                <button type="button" onMouseEnter={() => setActive(key)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(key)} onBlur={() => setActive(null)}
                  title={`${summary.counts[key]} ${summary.counts[key] === 1 ? "student" : "students"}`}
                  className={cn("flex items-center gap-3 whitespace-nowrap rounded-md px-2 py-1.5 text-left text-lg font-medium text-heading hover:bg-surface-alt", active === key && "bg-surface-alt")}>
                  <span className={cn("h-3.5 w-3.5 flex-none rounded-full", RING[key].dot)} aria-hidden="true" />
                  {RING[key].label} ({summary.pcts[key]}%)
                </button>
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
    <section className={cn(surface, "flex h-full flex-col p-6")} aria-labelledby="mentor-activities">
      <div className="mb-2"><SectionTitle id="mentor-activities" icon={Bell} tone="purple">Recent Activities</SectionTitle></div>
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
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[17px] leading-snug text-heading", n.isRead ? "font-medium" : "font-bold")}>{n.message}</span>
                  <span className="block text-sm text-muted">{timeAgo(n.sentOn)}</span>
                </span>
                {!n.isRead && <span className="h-2.5 w-2.5 flex-none rounded-full bg-primary" aria-label="Unread" />}
              </>
            );
            const row = "-mx-2 flex items-center gap-4 rounded-md px-2 py-3.5 transition-colors hover:bg-surface-alt";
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

// Oldest submissions first: these are the ones that have waited longest.
function ReviewQueue({ diaries, reports }) {
  const [tab, setTab] = useState("diaries");
  const diaryList = asItems(diaries.data);
  const reportList = asItems(reports.data).filter((r) => r.status === "Submitted");
  const current = tab === "diaries" ? diaries : reports;
  const rows = (tab === "diaries" ? diaryList : reportList).slice(0, 4);
  const tabs = [
    { key: "diaries", label: "Diaries", count: diaryList.length },
    { key: "reports", label: "Final reports", count: reportList.length },
  ];
  return (
    <section className={cn(surface, "flex h-full flex-col p-6")} aria-labelledby="mentor-queue">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <SectionTitle id="mentor-queue" icon={ClipboardCheck} tone="orange">Needs Your Review</SectionTitle>
        <div className="flex gap-2" role="tablist">
          {tabs.map(({ key, label, count }) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
              className={cn("rounded-pill px-3.5 py-1.5 text-sm font-semibold transition-colors", tab === key ? "bg-primary text-primary-fg" : "bg-surface-alt text-body hover:text-heading")}>
              {label} ({count})
            </button>
          ))}
        </div>
      </div>
      <DataState loading={current.loading} error={current.error} onRetry={current.reload} empty={!rows.length}
        emptyIcon={ClipboardCheck} emptyTitle="All caught up" emptyText={tab === "diaries" ? "No diaries are waiting for your review." : "No final reports are waiting for your review."}>
        <ul className="m-0 flex list-none flex-col divide-y divide-line p-0">
          {rows.map((r) => (
            <li key={idOf(r)} className="-mx-2 flex flex-wrap items-center justify-between gap-3 rounded-md px-2 py-3 transition-colors hover:bg-surface-alt">
              <div className="min-w-0">
                <p className="m-0 truncate text-base font-bold text-heading">
                  {r.studentName || "Student"}{tab === "diaries" && r.weekNumber ? ` \u00b7 Week ${r.weekNumber}` : ""}
                </p>
                <p className="m-0 text-sm text-muted">{tab === "diaries" ? "Diary" : "Final report"} submitted {timeAgo(r.submittedOn) || "recently"}</p>
              </div>
              <div className="flex items-center gap-3">
                {r.isLate && <StatusBadge status="Late" />}
                <Link to={tab === "diaries" ? M.DIARY_REVIEW : M.REPORT_REVIEW} className="text-sm font-bold text-link no-underline hover:underline">Review</Link>
              </div>
            </li>
          ))}
        </ul>
      </DataState>
      <div className="mt-auto flex justify-end pt-3">
        <Link to={tab === "diaries" ? M.DIARY_REVIEW : M.REPORT_REVIEW} className="inline-flex items-center gap-1.5 text-base font-bold text-link no-underline hover:underline">
          Open {tab === "diaries" ? "Diary Review" : "Report Review"} <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

// Lowest progress first, so students who need a nudge are at the top.
function StudentProgress({ students }) {
  const rows = asItems(students.data)
    .map((s) => ({ ...s, pct: progressOf(s) }))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 5);
  return (
    <section className={cn(surface, "flex h-full flex-col p-6")} aria-labelledby="mentor-students">
      <SectionTitle id="mentor-students" icon={ClipboardList} tone="green">Student Progress</SectionTitle>
      <p className="m-0 mb-3 ml-12 text-sm text-muted">Lowest progress first</p>
      <DataState loading={students.loading} error={students.error} onRetry={students.reload} empty={!rows.length}
        emptyIcon={Users} emptyTitle="No assigned students yet" emptyText="Your students and their approved hours will be listed here.">
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {rows.map((s) => (
            <li key={s.ojtId}>
              <Link to={buildPath(M.STUDENT_DETAIL, { id: s.ojtId })} className="-mx-2 block rounded-md px-2 py-1.5 no-underline transition-colors hover:bg-surface-alt hover:no-underline" aria-label={`${s.name}, ${s.pct} percent`}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-3 text-base font-bold text-heading">
                    <Avatar name={s.name} size={32} />
                    <span className="min-w-0 truncate">
                      {s.name}
                      {s.companyName && <span className="ml-2 text-sm font-normal text-muted">{s.companyName}</span>}
                    </span>
                  </span>
                  <span className="flex flex-none items-center gap-2">
                    <StatusBadge status={s.status} />
                    <span className="w-10 text-right text-sm font-bold text-heading">{s.pct}%</span>
                  </span>
                </div>
                <div className="progress-track" role="progressbar" aria-valuenow={s.pct} aria-valuemin={0} aria-valuemax={100}>
                  <div className="progress-fill duration-700" style={{ width: `${s.pct}%` }} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </DataState>
      <div className="mt-auto flex justify-end pt-3">
        <Link to={M.ASSIGNED_STUDENTS} className="inline-flex items-center gap-1.5 text-base font-bold text-link no-underline hover:underline">
          All students <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const dash = useLive(() => mentorService.getMentorDashboard());
  const students = useLive(() => mentorService.listAssignedStudents());
  const diaries = useLive(() => mentorService.listSubmittedDiaries());
  const reports = useLive(() => mentorService.listFinalReports());
  useTick();

  const d = dash.data;
  const refreshing = dash.refreshing || students.refreshing || diaries.refreshing || reports.refreshing;
  const refreshAll = () => { dash.reload(); students.reload(); diaries.reload(); reports.reload(); };
  const lateDiaries = asItems(diaries.data).filter((x) => x.isLate).length;
  const needsReview = d ? (Number(d.pendingDiaries) || 0) + (Number(d.pendingReports) || 0) : 0;

  return (
    <div>
      <DashboardHero
        title="Mentor Dashboard"
        greeting={user?.name ? `Welcome back, ${user.name}!` : "Welcome back!"}
        subtitle="Here's an overview of your assigned students and their OJT progress."
        className="mb-4"
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-base font-semibold text-heading">
          {d ? (needsReview > 0 ? `${needsReview} ${needsReview === 1 ? "item needs" : "items need"} your review today.` : "You are all caught up. Nothing is waiting for review.") : "Loading your overview..."}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={refreshAll} disabled={refreshing} className="inline-flex items-center gap-1.5 rounded-md px-1 text-sm font-semibold text-link hover:underline disabled:opacity-70">
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
            {refreshing ? "Refreshing..." : dash.updatedAt ? `Updated ${timeAgo(dash.updatedAt).toLowerCase()}` : "Refresh"}
          </button>
          <div className="inline-flex h-11 flex-none items-center gap-2.5 rounded-md border border-line bg-surface px-4 text-[17px] font-semibold text-heading shadow-card">
            <CalendarDays size={20} aria-hidden="true" />
            {todayLabel()}
          </div>
        </div>
      </div>
          <button type="button" onClick={refreshAll} disabled={refreshing} className="inline-flex items-center gap-1.5 rounded-md px-1 text-sm font-semibold text-link hover:underline disabled:opacity-70">
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
            {refreshing ? "Refreshing..." : dash.updatedAt ? `Updated ${timeAgo(dash.updatedAt).toLowerCase()}` : "Refresh"}
          </button>
        </div>
      </header>

      {lateDiaries > 0 && (
        <div role="alert" className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-warning-dot/40 bg-warning-bg px-4 py-3 text-sm text-warning-text">
          <AlertTriangle size={18} className="flex-none" aria-hidden="true" />
          <span className="font-semibold">{lateDiaries} late {lateDiaries === 1 ? "diary is" : "diaries are"} waiting for your review.</span>
          <Link to={M.DIARY_REVIEW} className="font-bold text-warning-text underline">Review now</Link>
        </div>
      )}

      {dash.error ? (
        <DataState error={dash.error} onRetry={dash.reload} />
      ) : (
        <>
          <div className="mb-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {STATS.map(({ key, ...stat }, i) => (
              <Reveal key={key} index={i} className="h-full"><StatBox {...stat} value={d ? d[key] ?? 0 : undefined} /></Reveal>
            ))}
          </div>
          <div className="mb-5 grid gap-5 lg:grid-cols-2">
            <Reveal index={4} className="h-full"><ProgressCard students={students} /></Reveal>
            <Reveal index={5} className="h-full"><ActivityCard notifications={d?.notifications} /></Reveal>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Reveal index={6} className="h-full"><ReviewQueue diaries={diaries} reports={reports} /></Reveal>
            <Reveal index={7} className="h-full"><StudentProgress students={students} /></Reveal>
          </div>
        </>
      )}
    </div>
  );
}
