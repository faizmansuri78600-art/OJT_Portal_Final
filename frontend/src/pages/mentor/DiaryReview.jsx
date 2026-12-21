import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlarmClock, BookOpen, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck, Eye, RefreshCw, Search, Sparkles, Users, X } from "lucide-react";
import { Avatar, DataState } from "../../components/common";
import { PATHS, buildPath } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import { listSubmittedDiaries } from "../../services/mentorService.js";
import { asItems, idOf } from "../../utils/data.js";
import { cn } from "../../utils/cn.js";

// OWNER: Ayesha | Route: /mentor/diary   (inner page: /mentor/diary/:id -> DiaryDetail.jsx)
// Data: GET /mentor/diary -> diaries waiting for your review (status "Submitted"):
//   [{ _id, weekNumber, studentName, rollNumber, isLate, submittedOn, taskAssigned, workCompleted, learnings, ... }]
// The API returns only diaries that are still waiting, so every row here is Pending. A diary leaves this list once you
// approve it or request changes.
// Dynamic behaviour: the list refreshes by itself every minute and when you come back to the tab (old rows stay on screen
// while it refreshes), diaries that arrive meanwhile get a "New" badge and a banner, rows show how long they have been
// waiting, the numbers count up, and every row can be expanded for a quick preview. Search, filters, sorting and paging
// run in the browser. Press "/" to jump to the search box.

const REFRESH_MS = 60000;
const PAGE_SIZES = [4, 8, 12];
const STATUS_FILTERS = ["Pending", "Late"];
const SORTS = [
  { value: "oldest", label: "Oldest first" },
  { value: "newest", label: "Newest first" },
  { value: "name", label: "Student A-Z" },
  { value: "week", label: "Week number" },
];
const pageBtn = "page-btn h-10 min-w-10 rounded-md";

/* ---------- helpers ---------- */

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
const timeOf = (value) => {
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? 0 : t;
};

// How long a diary has been waiting: the longer, the louder the badge.
function waitInfo(value) {
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return null;
  const hours = Math.max(0, Math.floor((Date.now() - t) / 3600000));
  if (hours < 1) return { text: "Just now", tone: "badge-neutral" };
  if (hours < 24) return { text: `${hours}h waiting`, tone: "badge-info" };
  const days = Math.floor(hours / 24);
  return { text: `${days}d waiting`, tone: days >= 3 ? "badge-danger" : "badge-warning" };
}

// "2 minutes ago" for the Updated label
function agoLabel(ms) {
  if (!ms) return "";
  const s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (s < 10) return "just now";
  if (s < 60) return `${s} seconds ago`;
  const m = Math.floor(s / 60);
  return `${m} ${m === 1 ? "minute" : "minutes"} ago`;
}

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
function useCountUp(target, duration = 700) {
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

// Re-render every `ms` so "Updated 2 minutes ago" and the waiting badges stay true.
function useTick(ms = 30000) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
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
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className={cn("transition duration-500 ease-out motion-reduce:transition-none", on ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0", className)}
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

// Small number card with a counting number. With onClick it works as a filter button (active = currently applied).
function MiniStat({ icon: Icon, tone = "blue", label, value, hint, active, onClick }) {
  const counted = useCountUp(value);
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick} aria-pressed={onClick ? Boolean(active) : undefined}
      className={cn("group flex h-full w-full items-center gap-4 rounded-lg border border-t-4 border-line bg-surface p-4 text-left shadow-card transition duration-200", EDGE[tone],
        onClick && "cursor-pointer hover:-translate-y-0.5 hover:shadow-card-hover", active && "ring-2 ring-primary")}>
      <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110", CHIP[tone])}>
        <Icon size={24} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-[28px] font-extrabold leading-none text-heading">{counted ?? "\u2014"}</span>
        <span className="mt-1 block text-[15px] font-medium text-heading">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </Tag>
  );
}

// One labelled piece of the diary in the expanded preview (plain text only).
function Snippet({ label, text }) {
  return (
    <div className="min-w-0">
      <p className="m-0 mb-1 text-xs font-bold uppercase tracking-wide text-muted">{label}</p>
      <p className="m-0 line-clamp-4 whitespace-pre-wrap text-[15px] text-body">{text ? String(text) : "Not provided."}</p>
    </div>
  );
}

export default function DiaryReview() {
  const live = useLive(() => listSubmittedDiaries());
  const { data, loading, error, reload, refreshing, updatedAt } = live;
  const [query, setQuery] = useState("");
  const [week, setWeek] = useState("");
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [sort, setSort] = useState("oldest");
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(() => new Set());
  const [newIds, setNewIds] = useState(() => new Set());   // diaries that arrived after this page was opened
  const [banner, setBanner] = useState(0);
  const seen = useRef(null);
  const searchRef = useRef(null);
  useTick();

  const diaries = useMemo(() => asItems(data), [data]);

  // Spot diaries that arrive during a background refresh.
  useEffect(() => {
    if (!data) return;
    const ids = diaries.map(idOf);
    if (seen.current === null) { seen.current = new Set(ids); return; }
    const fresh = ids.filter((id) => !seen.current.has(id));
    if (fresh.length) {
      fresh.forEach((id) => seen.current.add(id));
      setNewIds((prev) => new Set([...prev, ...fresh]));
      setBanner((n) => n + fresh.length);
    }
  }, [data, diaries]);

  // "/" jumps to the search box (unless you are already typing somewhere).
  useEffect(() => {
    const onKey = (e) => {
      const tag = String(e.target?.tagName || "").toLowerCase();
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && tag !== "input" && tag !== "textarea" && tag !== "select") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const lateCount = diaries.filter((d) => d.isLate).length;
  const studentCount = new Set(diaries.map((d) => d.rollNumber || d.studentName)).size;
  const weeks = useMemo(() => [...new Set(diaries.map((d) => d.weekNumber).filter(Boolean))].sort((a, b) => a - b), [diaries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = diaries.filter((d) =>
      (!q || String(d.studentName || "").toLowerCase().includes(q) || String(d.rollNumber || "").toLowerCase().includes(q)) &&
      (!week || String(d.weekNumber) === week) &&
      (!status || (status === "Late" ? d.isLate : true)) &&
      (!date || istDay(d.submittedOn) === date));
    const by = {
      oldest: (a, b) => timeOf(a.submittedOn) - timeOf(b.submittedOn),
      newest: (a, b) => timeOf(b.submittedOn) - timeOf(a.submittedOn),
      name: (a, b) => String(a.studentName || "").localeCompare(String(b.studentName || "")),
      week: (a, b) => (Number(a.weekNumber) || 0) - (Number(b.weekNumber) || 0),
    }[sort];
    return [...list].sort(by);
  }, [diaries, query, week, status, date, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const rows = filtered.slice(start, start + pageSize);
  const change = (setter) => (e) => { setter(e.target.value); setPage(1); };
  const control = "h-12 rounded-md text-base font-medium text-heading shadow-card";

  const hasFilters = Boolean(query || week || status || date);
  const clearFilters = () => { setQuery(""); setWeek(""); setStatus(""); setDate(""); setPage(1); };
  const toggle = (id) => setOpen((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const dismissNew = () => { setBanner(0); setNewIds(new Set()); };
  const showNew = () => { clearFilters(); setSort("newest"); setBanner(0); };

  const chips = [
    query && { key: "q", label: `"${query}"`, clear: () => setQuery("") },
    week && { key: "w", label: `Week ${week}`, clear: () => setWeek("") },
    status && { key: "s", label: status, clear: () => setStatus("") },
    date && { key: "d", label: shown(date), clear: () => setDate("") },
  ].filter(Boolean);

  return (
    <div>
      <PageIntro icon={BookOpen} title="Diary Review" subtitle="Review and provide feedback on students' weekly diaries."
        actions={(
          <button type="button" onClick={reload} disabled={refreshing}
            className="inline-flex h-11 items-center gap-2 rounded-md border border-line bg-surface px-4 text-sm font-semibold text-link shadow-card hover:bg-surface-alt disabled:opacity-70">
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
            {refreshing ? "Refreshing..." : updatedAt ? `Updated ${agoLabel(updatedAt)}` : "Refresh"}
          </button>
        )} />

      {banner > 0 && (
        <div role="status" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-line bg-tint-blue-bg px-4 py-3 text-sm text-heading">
          <Sparkles size={18} className="flex-none text-link" aria-hidden="true" />
          <span className="font-semibold">{banner} new {banner === 1 ? "diary has" : "diaries have"} arrived.</span>
          <button type="button" onClick={showNew} className="font-bold text-link underline">Show newest first</button>
          <button type="button" onClick={dismissNew} className="ml-auto inline-flex items-center gap-1 font-semibold text-body hover:text-heading"><X size={14} aria-hidden="true" />Dismiss</button>
        </div>
      )}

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

      <div className="mb-3 flex flex-wrap items-center gap-4">
        <div className="relative min-w-[220px] flex-1">
          <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-heading" aria-hidden="true" />
          <input ref={searchRef} type="search" aria-label="Search by student name or roll number" placeholder='Search name or roll no. (press "/")' value={query} onChange={change(setQuery)} className={cn("input pl-12", control)} />
        </div>
        <select aria-label="Filter by week" value={week} onChange={change(setWeek)} className={cn("select w-full sm:w-[160px]", control)}>
          <option value="">All Weeks</option>
          {weeks.map((w) => <option key={w} value={String(w)}>Week {w}</option>)}
        </select>
        <select aria-label="Filter by status" value={status} onChange={change(setStatus)} className={cn("select w-full sm:w-[160px]", control)}>
          <option value="">All Status</option>
          {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="relative w-full sm:w-[200px]">
          <CalendarDays size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-heading" aria-hidden="true" />
          <input type="date" aria-label="Filter by submitted date" value={date} onChange={change(setDate)} className={cn("input pl-12", control)} />
        </div>
        <select aria-label="Sort diaries" value={sort} onChange={change(setSort)} className={cn("select w-full sm:w-[170px]", control)}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {hasFilters && (
        <div className="mb-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
          {chips.map((c) => (
            <button key={c.key} type="button" onClick={() => { c.clear(); setPage(1); }}
              className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-tint-blue-bg px-3 py-1 text-sm font-semibold text-heading hover:bg-surface-alt">
              {c.label}<X size={14} aria-label="Remove filter" />
            </button>
          ))}
          <button type="button" onClick={clearFilters} className="text-sm font-bold text-link hover:underline">Clear all</button>
        </div>
      )}

      <DataState loading={loading} error={error} onRetry={reload} empty={!diaries.length}
        emptyIcon={ClipboardCheck} emptyTitle="No diaries to review" emptyText="Diaries your students submit will appear here for review.">
        <Reveal index={3}>
          <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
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
                  {rows.map((d, i) => {
                    const id = idOf(d);
                    const expanded = open.has(id);
                    const isNew = newIds.has(id);
                    const wait = waitInfo(d.submittedOn);
                    return (
                      <Fragment key={id}>
                        <tr className={cn("border-t border-line text-[17px] text-heading transition-colors hover:bg-surface-alt", isNew && "bg-tint-blue-bg")}>
                          <td className="px-5 py-3">{start + i + 1}</td>
                          <td className="px-3 py-3">
                            <span className="flex items-center gap-3 font-medium">
                              <Avatar name={d.studentName} size={40} />
                              <span className="min-w-0">
                                <span className="flex flex-wrap items-center gap-2">{d.studentName || "Student"}{isNew && <span className="badge badge-info px-2 py-0.5 text-xs font-bold before:hidden">New</span>}</span>
                                {d.rollNumber && <span className="block text-sm font-normal text-muted">{d.rollNumber}</span>}
                              </span>
                            </span>
                          </td>
                          <td className="px-3 py-3">Week {d.weekNumber}</td>
                          <td className="px-3 py-3">
                            <span className="block">{shown(d.submittedOn)}</span>
                            {wait && <span className={cn("badge mt-1 px-2.5 py-0.5 text-xs font-semibold before:hidden", wait.tone)}>{wait.text}</span>}
                          </td>
                          <td className="px-3 py-3">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="badge badge-warning justify-center px-4 py-1.5 text-[15px] font-semibold before:hidden">Pending</span>
                              {d.isLate && <span className="badge badge-danger px-2.5 py-1 text-xs font-semibold before:hidden">Late</span>}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <span className="flex items-center justify-center gap-2">
                              <button type="button" onClick={() => toggle(id)} aria-expanded={expanded} aria-label={`${expanded ? "Hide" : "Show"} preview of ${d.studentName || "student"} week ${d.weekNumber}`} title={expanded ? "Hide preview" : "Quick preview"}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-pill border border-line bg-surface text-body transition-colors hover:bg-surface-alt hover:text-heading">
                                <ChevronDown size={20} className={cn("transition-transform duration-200", expanded && "rotate-180")} aria-hidden="true" />
                              </button>
                              <Link to={buildPath(PATHS.MENTOR.DIARY_DETAIL, { id })} aria-label={`Review ${d.studentName || "student"} week ${d.weekNumber} diary`} title="Review diary"
                                className="inline-flex h-10 w-14 items-center justify-center rounded-pill bg-tint-blue-chip text-tint-blue-icon transition-colors hover:bg-tint-blue-bg hover:no-underline">
                                <Eye size={22} aria-hidden="true" />
                              </Link>
                            </span>
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="border-t border-line bg-surface-alt">
                            <td colSpan={6} className="px-5 py-4">
                              <div className="grid gap-4 md:grid-cols-3">
                                <Snippet label="Task assigned" text={d.taskAssigned} />
                                <Snippet label="Work completed" text={d.workCompleted} />
                                <Snippet label="Learnings" text={d.learnings} />
                              </div>
                              <div className="mt-3 flex justify-end">
                                <Link to={buildPath(PATHS.MENTOR.DIARY_DETAIL, { id })} className="inline-flex items-center gap-1.5 text-sm font-bold text-link no-underline hover:underline">
                                  Open full review <ChevronRight size={16} aria-hidden="true" />
                                </Link>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                  {!rows.length && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No diaries match your search or filters.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </Reveal>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <p className="m-0 text-[17px] font-medium text-heading" aria-live="polite">
              {filtered.length ? `Showing ${start + 1}\u2013${start + rows.length} of ${filtered.length} ${filtered.length === 1 ? "entry" : "entries"}` : "Showing 0 entries"}
            </p>
            <label className="flex items-center gap-2 text-sm text-body">
              Rows
              <select aria-label="Rows per page" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="select h-9 w-[76px] rounded-md text-sm">
                {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </div>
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
