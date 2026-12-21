import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck, Eye, FileText, Search, CircleCheck, CircleAlert, Hourglass, FileCheck } from "lucide-react";
import { Avatar, Button, DataState, Modal, StatusBadge, Textarea, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { openPrivateFile } from "../../services/fileService.js";
import { listFinalReports, reviewFinalReport } from "../../services/mentorService.js";
import { asItems, idOf } from "../../utils/data.js";
import { cn } from "../../utils/cn.js";

// OWNER: Ayesha | Route: /mentor/reports
// Data: GET /mentor/reports -> every final report of your students:
//   [{ _id, assignedOjtId, status ("Submitted"|"Approved"|"Changes Requested"), submittedOn, facultyRemarks, studentName, rollNumber, fileUrl }]
//   PATCH /mentor/reports/:id/review { status: "Approved" | "Changes Requested", facultyRemarks }  (remarks required for Changes Requested, max 1000)
// The report file is private: it is opened through GET /files/reports/:name with your login (services/fileService.js).
// Only a report that is still "Submitted" can be reviewed (the API answers 409 otherwise). Tabs, search, date filter and paging run in the browser.

const PAGE_SIZE = 5;
const MAX_REMARKS = 1000;
const pageBtn = "page-btn h-10 min-w-10 rounded-md";
const TABS = [
  { key: "", label: "All" },
  { key: "Submitted", label: "Pending" },
  { key: "Approved", label: "Approved" },
  { key: "Changes Requested", label: "Changes Requested" },
];

// IST calendar day "2026-09-07" (date filter) and display "Sep 07, 2026"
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
// The API stores the file as a path such as "uploads/reports/abc.pdf"; the file route needs only the last part.
const fileName = (fileUrl) => String(fileUrl || "").split(/[\\/]/).filter(Boolean).pop() || "";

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

function ReportStatus({ status }) {
  if (status === "Submitted") return <StatusBadge status="Pending" />;
  return <StatusBadge status={status} />;
}

function OpenFileButton({ report, size = "md", variant = "secondary" }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const name = fileName(report.fileUrl);
  const open = async () => {
    setBusy(true);
    try {
      await openPrivateFile("reports", name);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not open the report file."));
    } finally {
      setBusy(false);
    }
  };
  return <Button variant={variant} size={size} icon={FileText} loading={busy} disabled={!name} onClick={open}>View Report</Button>;
}

function ReviewModal({ report, onClose, onDone }) {
  const toast = useToast();
  const pending = report.status === "Submitted";
  const [remarks, setRemarks] = useState(report.facultyRemarks || "");
  const [fieldError, setFieldError] = useState("");
  const [busy, setBusy] = useState("");

  const submit = async (status) => {
    const text = remarks.trim();
    if (status === "Changes Requested" && !text) {
      setFieldError("Please tell the student what needs to change.");
      return;
    }
    setFieldError("");
    setBusy(status);
    try {
      await reviewFinalReport(idOf(report), { status, facultyRemarks: text });
      toast.success(status === "Approved" ? "Report approved." : "Changes requested. The student has been notified.");
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy("");
      if (err?.response?.status === 409) onDone();
    }
  };

  return (
    <Modal open wide title="Review Final Report" onClose={busy ? undefined : onClose}
      footer={pending ? (
        <>
          <Button variant="secondary" onClick={onClose} disabled={Boolean(busy)}>Cancel</Button>
          <Button variant="danger" loading={busy === "Changes Requested"} disabled={Boolean(busy)} onClick={() => submit("Changes Requested")}>Request Changes</Button>
          <Button loading={busy === "Approved"} disabled={Boolean(busy)} onClick={() => submit("Approved")}>Approve</Button>
        </>
      ) : <Button variant="secondary" onClick={onClose}>Close</Button>}>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <Avatar name={report.studentName} size={48} />
        <div className="min-w-0 flex-1">
          <p className="m-0 text-lg font-bold text-heading">{report.studentName || "Student"}</p>
          <p className="m-0 text-sm text-muted">{report.rollNumber || "-"} &middot; Submitted {shown(report.submittedOn)}</p>
        </div>
        <ReportStatus status={report.status} />
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface-alt px-4 py-3">
        <span className="flex items-center gap-2 font-semibold text-heading"><FileText size={20} className="text-link" aria-hidden="true" />Final report file</span>
        <OpenFileButton report={report} size="sm" />
      </div>

      {pending ? (
        <Textarea label="Remarks" rows={4} maxLength={MAX_REMARKS} value={remarks} error={fieldError}
          hint={`${remarks.length} / ${MAX_REMARKS}. Required when you request changes.`}
          onChange={(e) => { setRemarks(e.target.value); if (fieldError) setFieldError(""); }} />
      ) : (
        <div>
          <p className="label">Your remarks</p>
          <p className="m-0 whitespace-pre-wrap text-body">{report.facultyRemarks || "No remarks were added."}</p>
        </div>
      )}
    </Modal>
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

export default function ReportReview() {
  const { data, loading, error, reload } = useFetch(() => listFinalReports());
  const [tab, setTab] = useState("");
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);
  const [active, setActive] = useState(null);

  const reports = useMemo(() => asItems(data), [data]);
  const counts = useMemo(() => TABS.reduce((acc, t) => ({ ...acc, [t.key]: t.key ? reports.filter((r) => r.status === t.key).length : reports.length }), {}), [reports]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) =>
      (!tab || r.status === tab) &&
      (!q || `${r.studentName || ""} ${r.rollNumber || ""}`.toLowerCase().includes(q)) &&
      (!date || istDay(r.submittedOn) === date));
  }, [reports, tab, query, date]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);
  const change = (setter) => (e) => { setter(e.target.value); setPage(1); };
  const control = "h-12 rounded-md text-base font-medium text-heading shadow-card";

  return (
    <div>
      <PageIntro icon={FileCheck} title="Report Review" subtitle="Review and give feedback on students' final OJT reports." />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { key: "", label: "All Reports", icon: FileText, tone: "blue" },
          { key: "Submitted", label: "Pending Review", icon: Hourglass, tone: "orange" },
          { key: "Approved", label: "Approved", icon: CircleCheck, tone: "green" },
          { key: "Changes Requested", label: "Changes Requested", icon: CircleAlert, tone: "purple" },
        ].map((x, i) => (
          <Reveal key={x.label} index={i} className="h-full">
            <MiniStat icon={x.icon} tone={x.tone} label={x.label} value={data ? counts[x.key] || 0 : undefined} active={tab === x.key}
              onClick={() => { setTab(x.key); setPage(1); }} />
          </Reveal>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <div className="relative min-w-[220px] flex-1">
          <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-heading" aria-hidden="true" />
          <input type="search" aria-label="Search by student name or roll number" placeholder="Search by student name or roll no..." value={query} onChange={change(setQuery)} className={cn("input pl-12", control)} />
        </div>
        <div className="relative w-full sm:w-[220px]">
          <CalendarDays size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-heading" aria-hidden="true" />
          <input type="date" aria-label="Filter by submitted date" value={date} onChange={change(setDate)} className={cn("input pl-12", control)} />
        </div>
      </div>

      <DataState loading={loading} error={error} onRetry={reload} empty={!reports.length}
        emptyIcon={ClipboardCheck} emptyTitle="No final reports yet" emptyText="Final reports your students submit will appear here for review.">
        <Reveal index={4}>
        <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="bg-section-head text-lg font-bold text-heading">
                  <th scope="col" className="w-16 px-5 py-3.5">#</th>
                  <th scope="col" className="px-3 py-3.5">Student Name</th>
                  <th scope="col" className="px-3 py-3.5">Roll No</th>
                  <th scope="col" className="px-3 py-3.5">Submitted On</th>
                  <th scope="col" className="px-3 py-3.5">Status</th>
                  <th scope="col" className="px-5 py-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={idOf(r)} className="border-t border-line text-[17px] text-heading transition-colors hover:bg-surface-alt">
                    <td className="px-5 py-3">{start + i + 1}</td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-3 font-medium"><Avatar name={r.studentName} size={40} />{r.studentName || "Student"}</span>
                    </td>
                    <td className="px-3 py-3">{r.rollNumber || "-"}</td>
                    <td className="px-3 py-3">{shown(r.submittedOn)}</td>
                    <td className="px-3 py-3"><ReportStatus status={r.status} /></td>
                    <td className="px-5 py-3 text-center">
                      <button type="button" onClick={() => setActive(r)} aria-label={`${r.status === "Submitted" ? "Review" : "View"} final report of ${r.studentName || "student"}`} title={r.status === "Submitted" ? "Review report" : "View review"}
                        className="inline-flex h-10 w-14 items-center justify-center rounded-pill bg-tint-blue-chip text-tint-blue-icon transition-colors hover:bg-tint-blue-bg">
                        <Eye size={22} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
                {!rows.length && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No reports match your search or filters.</td></tr>}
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

      {active && <ReviewModal key={idOf(active)} report={active} onClose={() => setActive(null)} onDone={() => { setActive(null); reload(); }} />}
    </div>
  );
}


// backend review