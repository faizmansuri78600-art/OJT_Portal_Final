import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck, Eye, Search, AlarmClock, Users, BookOpen } from "lucide-react";
import { Avatar, DataState } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { PATHS, buildPath } from "../../routes/paths.js";
import { listSubmittedDiaries } from "../../services/mentorService.js";
import { asItems, idOf } from "../../utils/data.js";
import { cn } from "../../utils/cn.js";

// OWNER: Ayesha | Route: /mentor/diary   (inner page: /mentor/diary/:id -> DiaryDetail.jsx)
// Data: GET /mentor/diary -> diaries waiting for your review (status "Submitted"):
//   [{ _id, weekNumber, studentName, rollNumber, isLate, submittedOn, ... }]
// The API returns only diaries that are still waiting, so every row here is Pending. A diary leaves this list once you
// approve it or request changes. Search, filters and paging run in the browser.

const PAGE_SIZE = 4;
const STATUS_FILTERS = ["Pending", "Late"];
const pageBtn = "page-btn h-10 min-w-10 rounded-md";

// IST calendar day "2026-09-07" (used for the date filter) and display "Sep 07, 2026"
const istDay = (value) => {
  const d = new Date(value);
  return value && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "";
};
const shown = (value) => {
  const d = new Date(value);
  return value && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString("en-US", { timeZone: "Asia/Kolkata", month: "short", day: "2-digit", year: "numeric" })
    : "-";
};

// 1 2 3 ... 7 style page list
function pageItems(current, pages) {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, 2, 3, pages, current - 1, current, current + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) out.push("gap" + n);
    out.push(n);
  });
  return out;
}

/* ---------- look and feel helpers (local to this page) ---------- */
const CHIP = {
  blue: "bg-tint-blue-chip text-tint-blue-icon",
  purple: "bg-tint-purple-chip text-tint-purple-icon",
  green: "bg-tint-green-chip text-tint-green-icon",
  orange: "bg-warning-bg text-warning-dot",
};
const EDGE = {
  blue: "border-t-tint-blue-icon",
  purple: "border-t-tint-purple-icon",
  green: "border-t-tint-green-icon",
  orange: "border-t-warning-dot",
};

// Fades and slides a block in once (index * 70 ms apart). No animation for people who prefer reduced motion.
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

// Page title card: icon, title, subtitle and optional actions on the right.
function PageIntro({ icon: Icon, title, subtitle, actions }) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-gradient-to-r from-tint-blue-bg via-surface to-surface p-5 shadow-card">
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex h-14 w-14 flex-none items-center justify-center rounded-lg bg-primary text-primary-fg shadow-card"><Icon size={28} aria-hidden="true" /></span>
        <div className="min-w-0">
          <h1 className="m-0 text-[30px] font-extrabold leading-tight">{title}</h1>
          <p className="m-0 mt-0.5 text-base text-body">{subtitle}</p>
        </div>
      </div>
      {actions}
    </header>
  );
}

// Small number card. With onClick it works as a filter button (active = currently applied).
function MiniStat({ icon: Icon, tone = "blue", label, value, hint, active, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick} aria-pressed={onClick ? Boolean(active) : undefined}
      className={cn("group flex h-full w-full items-center gap-4 rounded-lg border border-t-4 border-line bg-surface p-4 text-left shadow-card transition duration-200", EDGE[tone],
        onClick && "cursor-pointer hover:-translate-y-0.5 hover:shadow-card-hover", active && "ring-2 ring-primary")}>
      <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110", CHIP[tone])}>
        <Icon size={24} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-[28px] font-extrabold leading-none text-heading">{value ?? "\u2014"}</span>
        <span className="mt-1 block text-[15px] font-medium text-heading">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </Tag>
  );
}

export default function DiaryReview() {
  const { data, loading, error, reload } = useFetch(() => listSubmittedDiaries());
  const [query, setQuery] = useState("");
  const [week, setWeek] = useState("");
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);

  const diaries = useMemo(() => asItems(data), [data]);
  const lateCount = diaries.filter((d) => d.isLate).length;
  const studentCount = new Set(diaries.map((d) => d.rollNumber || d.studentName)).size;
  const weeks = useMemo(() => [...new Set(diaries.map((d) => d.weekNumber).filter(Boolean))].sort((a, b) => a - b), [diaries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return diaries.filter((d) =>
      (!q || String(d.studentName || "").toLowerCase().includes(q)) &&
      (!week || String(d.weekNumber) === week) &&
      (!status || (status === "Late" ? d.isLate : true)) &&
      (!date || istDay(d.submittedOn) === date));
  }, [diaries, query, week, status, date]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);
  const change = (setter) => (e) => { setter(e.target.value); setPage(1); };
  const control = "h-12 rounded-md text-base font-medium text-heading shadow-card";

  return (
    <div>
      <PageIntro icon={BookOpen} title="Diary Review" subtitle="Review and provide feedback on students' weekly diaries." />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Awaiting Review", icon: ClipboardCheck, tone: "purple", value: diaries.length, filter: "" },
          { label: "Late Submissions", icon: AlarmClock, tone: "orange", value: lateCount, filter: "Late" },
          { label: "Students Waiting", icon: Users, tone: "blue", value: studentCount, filter: null },
        ].map((x, i) => (
          <Reveal key={x.label} index={i} className="h-full">
            <MiniStat icon={x.icon} tone={x.tone} label={x.label} value={data ? x.value : undefined}
              active={x.filter !== null && status === x.filter} onClick={x.filter === null ? undefined : () => { setStatus(x.filter); setPage(1); }} />
          </Reveal>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <div className="relative min-w-[220px] flex-1">
          <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-heading" aria-hidden="true" />
          <input type="search" aria-label="Search by student name" placeholder="Search by student name..." value={query} onChange={change(setQuery)} className={cn("input pl-12", control)} />
        </div>
        <select aria-label="Filter by week" value={week} onChange={change(setWeek)} className={cn("select w-full sm:w-[180px]", control)}>
          <option value="">All Weeks</option>
          {weeks.map((w) => <option key={w} value={String(w)}>Week {w}</option>)}
        </select>
        <select aria-label="Filter by status" value={status} onChange={change(setStatus)} className={cn("select w-full sm:w-[190px]", control)}>
          <option value="">All Status</option>
          {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="relative w-full sm:w-[220px]">
          <CalendarDays size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-heading" aria-hidden="true" />
          <input type="date" aria-label="Filter by submitted date" value={date} onChange={change(setDate)} className={cn("input pl-12", control)} />
        </div>
      </div>

      <DataState loading={loading} error={error} onRetry={reload} empty={!diaries.length}
        emptyIcon={ClipboardCheck} emptyTitle="No diaries to review" emptyText="Diaries your students submit will appear here for review.">
        <Reveal index={3}>
        <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="bg-section-head text-lg font-bold text-heading">
                  <th scope="col" className="w-16 px-5 py-3.5">#</th>
                  <th scope="col" className="px-3 py-3.5">Student Name</th>
                  <th scope="col" className="px-3 py-3.5">Week</th>
                  <th scope="col" className="px-3 py-3.5">Submitted On</th>
                  <th scope="col" className="px-3 py-3.5">Status</th>
                  <th scope="col" className="px-5 py-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d, i) => (
                  <tr key={idOf(d)} className="border-t border-line text-[17px] text-heading transition-colors hover:bg-surface-alt">
                    <td className="px-5 py-3">{start + i + 1}</td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-3 font-medium"><Avatar name={d.studentName} size={40} />{d.studentName || "Student"}</span>
                    </td>
                    <td className="px-3 py-3">Week {d.weekNumber}</td>
                    <td className="px-3 py-3">{shown(d.submittedOn)}</td>
                    <td className="px-3 py-3">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="badge badge-warning justify-center px-4 py-1.5 text-[15px] font-semibold before:hidden">Pending</span>
                        {d.isLate && <span className="badge badge-danger px-2.5 py-1 text-xs font-semibold before:hidden">Late</span>}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <Link to={buildPath(PATHS.MENTOR.DIARY_DETAIL, { id: idOf(d) })} aria-label={`Review ${d.studentName || "student"} week ${d.weekNumber} diary`} title="Review diary"
                        className="inline-flex h-10 w-14 items-center justify-center rounded-pill bg-tint-blue-chip text-tint-blue-icon transition-colors hover:bg-tint-blue-bg hover:no-underline">
                        <Eye size={22} aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
                {!rows.length && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No diaries match your search or filters.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        </Reveal>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-[17px] font-medium text-heading" aria-live="polite">
            {filtered.length ? `Showing ${start + 1}\u2013${start + rows.length} of ${filtered.length} ${filtered.length === 1 ? "entry" : "entries"}` : "Showing 0 entries"}
          </p>
          {pages > 1 && (
            <nav className="flex items-center gap-2" aria-label="Pagination">
              <button type="button" className={pageBtn} disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
              {pageItems(current, pages).map((n) => typeof n === "string"
                ? <span key={n} className="px-1 text-muted" aria-hidden="true">...</span>
                : <button key={n} type="button" className={cn(pageBtn, "text-base font-semibold", n === current && "page-btn-active")} aria-current={n === current ? "page" : undefined} onClick={() => setPage(n)}>{n}</button>)}
              <button type="button" className={pageBtn} disabled={current >= pages} onClick={() => setPage(current + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
            </nav>
          )}
        </div>
      </DataState>
    </div>
  );
}
