import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CalendarClock, CheckCheck, ChevronLeft, ChevronRight, ClipboardCheck, FileText, Megaphone, MoreVertical, Users } from "lucide-react";
import { DataState, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "../../services/notificationService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateIST } from "../../utils/formatDate.js";
import { cn } from "../../utils/cn.js";

// OWNER: Ayesha | Route: /mentor/notifications
// Data: GET /notifications ({ items, total, unreadCount }), PATCH /notifications/:id/read, PATCH /notifications/read-all
// One request loads your latest 100 notifications. The tabs, paging and unread dots work on that list in the browser.
// The backend sends a type and a message, so the bold title comes from the type (TYPES below).

const PAGE_SIZE = 5;
const surface = "rounded-lg border border-line bg-surface shadow-card";
const pageBtn = "page-btn h-10 min-w-10 rounded-md";

const TONES = {
  blue: "bg-tint-blue-chip text-tint-blue-icon",
  purple: "bg-tint-purple-chip text-tint-purple-icon",
  green: "bg-tint-green-chip text-tint-green-icon",
  orange: "bg-warning-bg text-warning-dot",
};

// type -> { title, icon, tone, tab }.  tab = which tab it also appears in (every notification is in "All").
const TYPES = {
  DiarySubmitted: { title: "New Diary Submitted", icon: FileText, tone: "blue", tab: "submissions" },
  FinalReportSubmitted: { title: "Report Submitted", icon: FileText, tone: "blue", tab: "submissions" },
  ResultReady: { title: "Evaluation Pending", icon: ClipboardCheck, tone: "green", tab: "evaluations" },
  ResultFinalized: { title: "Result Finalized", icon: ClipboardCheck, tone: "green", tab: "evaluations" },
  ResultUnlocked: { title: "Result Unlocked", icon: ClipboardCheck, tone: "green", tab: "evaluations" },
  Announcement: { title: "New Announcement", icon: Megaphone, tone: "purple", tab: "announcements" },
  OjtExtended: { title: "OJT Period Update", icon: CalendarClock, tone: "orange" },
  OjtCancelled: { title: "OJT Cancelled", icon: CalendarClock, tone: "orange" },
  OjtTerminated: { title: "OJT Terminated", icon: CalendarClock, tone: "orange" },
  AssignMentor: { title: "Student Assigned", icon: Users, tone: "purple" },
  MentorAssigned: { title: "Student Assigned", icon: Users, tone: "purple" },
  MentorChanged: { title: "Mentor Changed", icon: Users, tone: "purple" },
};
const metaOf = (type) => TYPES[type] || { title: "Notification", icon: Bell, tone: "blue" };

const TABS = [
  { key: "all", label: "All", icon: Bell },
  { key: "submissions", label: "Submissions", icon: FileText },
  { key: "evaluations", label: "Evaluations", icon: ClipboardCheck },
  { key: "announcements", label: "Announcements", icon: Megaphone },
];

function timeAgo(value) {
  const time = value ? new Date(value).getTime() : NaN;
  if (Number.isNaN(time)) return "";
  const s = Math.max(0, Math.floor((Date.now() - time) / 1000));
  const unit = (n, w) => `${n} ${w}${n === 1 ? "" : "s"} ago`;
  if (s < 60) return "Just now";
  if (s < 3600) return unit(Math.floor(s / 60), "minute");
  if (s < 86400) return unit(Math.floor(s / 3600), "hour");
  if (s < 7 * 86400) return unit(Math.floor(s / 86400), "day");
  return formatDateIST(value);
}

function pageItems(current, pages) {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  const sorted = [...new Set([1, 2, 3, pages, current - 1, current, current + 1].filter((n) => n >= 1 && n <= pages))].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) out.push("gap" + n);
    out.push(n);
  });
  return out;
}

// Small three-dot menu for one row.
function RowMenu({ unread, hasLink, onRead, onOpen }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const item = "block w-full px-4 py-2.5 text-left text-sm font-medium text-heading hover:bg-surface-alt";
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label="More actions" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}
        className="flex h-9 w-9 items-center justify-center rounded-md text-body hover:bg-surface-alt hover:text-heading">
        <MoreVertical size={20} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-10 z-10 w-44 overflow-hidden rounded-md border border-line bg-surface shadow-card-hover">
          {unread && <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); onRead(); }}>Mark as read</button>}
          {hasLink && <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); onOpen(); }}>Open</button>}
          {!unread && !hasLink && <p className="m-0 px-4 py-2.5 text-sm text-muted">No actions</p>}
        </div>
      )}
    </div>
  );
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

export default function Notifications() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => listNotifications({ page: 1, limit: 100 }));
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [readIds, setReadIds] = useState(() => new Set());   // marked read in this visit, so the page updates without a reload
  const [allRead, setAllRead] = useState(false);
  const [busy, setBusy] = useState(false);

  const items = useMemo(() => asItems(data).map((n) => ({ ...n, unread: !(n.isRead || allRead || readIds.has(idOf(n))) })), [data, readIds, allRead]);
  const inTab = (key) => (key === "all" ? items : items.filter((n) => metaOf(n.type).tab === key));
  const list = inTab(tab);
  const unreadCount = items.filter((n) => n.unread).length;

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = list.slice(start, start + PAGE_SIZE);

  const markOne = async (n) => {
    const id = idOf(n);
    if (!n.unread) return;
    setReadIds((s) => new Set(s).add(id));
    try { await markNotificationRead(id); } catch (err) {
      setReadIds((s) => { const next = new Set(s); next.delete(id); return next; });
      toast.error(getErrorMessage(err));
    }
  };
  const open = async (n) => {
    await markOne(n);
    if (typeof n.link === "string" && n.link.startsWith("/")) navigate(n.link);
  };
  const markAll = async () => {
    setBusy(true);
    try {
      await markAllNotificationsRead();
      setAllRead(true);
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageIntro icon={Bell} title="Notifications" subtitle="Stay updated with student activities, submissions and portal announcements."
        actions={(
          <span className={cn("inline-flex h-11 items-center gap-2 rounded-pill px-4 text-base font-bold", unreadCount ? "bg-primary text-primary-fg" : "bg-surface-alt text-body")}>
            <span className={cn("h-2.5 w-2.5 rounded-full", unreadCount ? "animate-pulse bg-primary-fg" : "bg-neutral-dot")} aria-hidden="true" />
            {unreadCount ? `${unreadCount} unread` : "All read"}
          </span>
        )} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className={cn(surface, "flex max-w-full overflow-x-auto p-0")} role="tablist" aria-label="Notification categories">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => { setTab(key); setPage(1); }}
              className={cn("flex flex-none items-center gap-2.5 border-b-[3px] px-5 py-3.5 text-[17px] font-semibold transition-colors",
                tab === key ? "border-primary text-link" : "border-transparent text-heading hover:bg-surface-alt")}>
              <Icon size={22} aria-hidden="true" />
              {label} ({key === "all" ? data?.total ?? items.length : inTab(key).length})
            </button>
          ))}
        </div>
        <button type="button" onClick={markAll} disabled={busy || unreadCount === 0}
          className="inline-flex h-11 items-center gap-2 rounded-md border border-line bg-surface px-4 text-base font-semibold text-link shadow-card hover:bg-surface-alt disabled:opacity-60">
          <CheckCheck size={20} aria-hidden="true" /> Mark All as Read
        </button>
      </div>

      <DataState loading={loading} error={error} onRetry={reload} empty={!items.length}
        emptyIcon={Bell} emptyTitle="No notifications yet" emptyText="Student submissions and portal updates will appear here.">
        <Reveal index={1}>
        <div className={cn(surface, "overflow-hidden")}>
          {rows.length === 0 ? (
            <p className="m-0 px-5 py-10 text-center text-muted">Nothing in this category.</p>
          ) : (
            <ul className="m-0 list-none divide-y divide-line p-0">
              {rows.map((n) => {
                const { title, icon: Icon, tone } = metaOf(n.type);
                const hasLink = typeof n.link === "string" && n.link.startsWith("/");
                return (
                  <li key={idOf(n)} className={cn("relative flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-alt", n.unread && "bg-tint-blue-bg")}>
                    {n.unread && <span className="absolute inset-y-0 left-0 w-1 bg-primary" aria-hidden="true" />}
                    <button type="button" onClick={() => open(n)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                      <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-lg", TONES[tone])}>
                        <Icon size={24} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[18px] font-bold leading-snug text-heading">{title}</span>
                        <span className="block text-base text-body">{n.message}</span>
                      </span>
                    </button>
                    <span className="hidden w-32 flex-none text-right text-base text-body sm:block">{timeAgo(n.sentOn)}</span>
                    <span className="flex w-3 flex-none justify-center">{n.unread && <span className="h-3 w-3 rounded-full bg-primary" aria-label="Unread" />}</span>
                    <RowMenu unread={n.unread} hasLink={hasLink} onRead={() => markOne(n)} onOpen={() => open(n)} />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        </Reveal>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-[17px] font-medium text-heading" aria-live="polite">
            {list.length ? `Showing ${start + 1}\u2013${start + rows.length} of ${list.length} ${list.length === 1 ? "notification" : "notifications"}` : "Showing 0 notifications"}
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
