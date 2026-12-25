import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Download, Eye, FileDown, Loader2, Search, Users, Activity, CircleCheck, CircleDashed } from "lucide-react";
import { Avatar, Button, DataState, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { PATHS, buildPath } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import { saveBlob } from "../../services/fileService.js";
import { downloadStudentPdf, listAssignedStudents } from "../../services/mentorService.js";
import { asItems } from "../../utils/data.js";
import { cn } from "../../utils/cn.js";

// OWNER: Ayesha | Route: /mentor/students
// Data: GET /mentor/students -> [{ ojtId, name, rollNumber, department, companyName, status, approvedHours, requiredHours, startDate, endDate }]
// The API returns the whole list (only your currently assigned students), so search, filters and paging run in the browser.
// OJT Status is derived from approved hours: all required hours = Completed, some = In Progress, none yet = Not Started.

const PAGE_SIZE = 5;
const STATUS_FILTERS = ["In Progress", "Completed", "Not Started"];
const pctOf = (s) => {
  const need = Number(s.requiredHours) || 0;
  return need > 0 ? Math.min(100, Math.round(((Number(s.approvedHours) || 0) / need) * 100)) : 0;
};
const STATUS_BADGE = { "In Progress": "badge-success", Completed: "badge-success", "Not Started": "badge-danger" };

function ojtStatus(s) {
  const done = Number(s.approvedHours) || 0;
  const need = Number(s.requiredHours) || 0;
  if (need > 0 && done >= need) return "Completed";
  return done > 0 ? "In Progress" : "Not Started";
}

// Export the rows currently shown by the filters as a CSV file.
function downloadCsv(rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [["#", "Student Name", "Roll No", "Company", "OJT Status", "Approved Hours", "Required Hours"].map(esc).join(",")];
  rows.forEach((s, i) => lines.push([i + 1, s.name, s.rollNumber, s.companyName, s.ojtStatus, s.approvedHours ?? 0, s.requiredHours ?? 0].map(esc).join(",")));
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "assigned-students.csv";
  a.click();
  URL.revokeObjectURL(url);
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

export default function AssignedStudents() {
  const { data, loading, error, reload } = useFetch(() => listAssignedStudents());
  const [query, setQuery] = useState("");
  const [company, setCompany] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [downloading, setDownloading] = useState("");
  const toast = useToast();

  const downloadPdf = async (s) => {
    setDownloading(s.ojtId);
    try {
      saveBlob(await downloadStudentPdf(s.ojtId), `OJT-Report-${s.rollNumber || s.ojtId}.pdf`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not download the PDF. Please try again."));
    } finally {
      setDownloading("");
    }
  };

  const students = useMemo(() => asItems(data).map((s) => ({ ...s, ojtStatus: ojtStatus(s) })), [data]);
  const companies = useMemo(() => [...new Set(students.map((s) => s.companyName).filter(Boolean))].sort(), [students]);

  const counts = useMemo(() => students.reduce((acc, x) => ({ ...acc, [x.ojtStatus]: (acc[x.ojtStatus] || 0) + 1 }), {}), [students]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) =>
      (!q || String(s.name || "").toLowerCase().includes(q) || String(s.rollNumber || "").toLowerCase().includes(q)) &&
      (!company || s.companyName === company) &&
      (!status || s.ojtStatus === status));
  }, [students, query, company, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);
  const change = (setter) => (e) => { setter(e.target.value); setPage(1); };

  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => Math.max(1, Math.min(current - 2, pages - 4)) + i);
  const pageBtn = "page-btn h-10 min-w-10 rounded-md";

  return (
    <div>
      <PageIntro icon={Users} title="Assigned Students" subtitle="Manage and view all students assigned to you for OJT."
        actions={<Button icon={Download} className="h-12 rounded-md px-6 text-base" disabled={!filtered.length} onClick={() => downloadCsv(filtered)}>Export</Button>} />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Students", icon: Users, tone: "blue", value: students.length, filter: "" },
          { label: "In Progress", icon: Activity, tone: "purple", value: counts["In Progress"], filter: "In Progress" },
          { label: "Completed", icon: CircleCheck, tone: "green", value: counts.Completed, filter: "Completed" },
          { label: "Not Started", icon: CircleDashed, tone: "orange", value: counts["Not Started"], filter: "Not Started" },
        ].map((x, i) => (
          <Reveal key={x.label} index={i} className="h-full">
            <MiniStat icon={x.icon} tone={x.tone} label={x.label} value={data ? x.value : undefined} active={status === x.filter}
              onClick={() => { setStatus(x.filter); setPage(1); }} />
          </Reveal>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <div className="relative min-w-[240px] flex-1">
          <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-heading" aria-hidden="true" />
          <input type="search" aria-label="Search by name or roll number" placeholder="Search by name or roll no..." value={query} onChange={change(setQuery)}
            className="input h-12 rounded-md pl-12 text-base shadow-card" />
        </div>
        <select aria-label="Filter by company" value={company} onChange={change(setCompany)} className="select h-12 w-full rounded-md text-base font-medium text-heading shadow-card sm:w-[250px]">
          <option value="">All Companies</option>
          {companies.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label="Filter by status" value={status} onChange={change(setStatus)} className="select h-12 w-full rounded-md text-base font-medium text-heading shadow-card sm:w-[237px]">
          <option value="">All Status</option>
          {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <DataState loading={loading} error={error} onRetry={reload} empty={!students.length}
        emptyIcon={Users} emptyTitle="No students assigned yet" emptyText="Students appear here once the coordinator assigns them to you.">
        <Reveal index={4}>
        <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="bg-section-head text-lg font-bold text-heading">
                  <th scope="col" className="w-16 px-5 py-3.5">#</th>
                  <th scope="col" className="px-3 py-3.5">Student Name</th>
                  <th scope="col" className="px-3 py-3.5">Roll No.</th>
                  <th scope="col" className="px-3 py-3.5">Company</th>
                  <th scope="col" className="px-3 py-3.5">OJT Status</th>
                  <th scope="col" className="px-3 py-3.5">Progress</th>
                  <th scope="col" className="px-5 py-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s, i) => (
                  <tr key={s.ojtId} className="border-t border-line text-[17px] text-heading transition-colors hover:bg-surface-alt">
                    <td className="px-5 py-3">{start + i + 1}</td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-3 font-medium">
                        <Avatar name={s.name} size={40} />
                        {s.name}
                      </span>
                    </td>
                    <td className="px-3 py-3">{s.rollNumber || "-"}</td>
                    <td className="px-3 py-3">{s.companyName || "-"}</td>
                    <td className="px-3 py-3">
                      <span className={cn("badge justify-center px-4 py-1.5 text-[15px] font-semibold before:hidden", STATUS_BADGE[s.ojtStatus])}>{s.ojtStatus}</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex min-w-[120px] items-center gap-2">
                        <div className="progress-track flex-1" role="progressbar" aria-valuenow={pctOf(s)} aria-valuemin={0} aria-valuemax={100}><div className="progress-fill duration-700" style={{ width: `${pctOf(s)}%` }} /></div>
                        <span className="w-11 text-right text-sm font-bold">{pctOf(s)}%</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-center">
                      <Link to={buildPath(PATHS.MENTOR.STUDENT_DETAIL, { id: s.ojtId })} aria-label={`View ${s.name}`} title="View details"
                        className="inline-flex h-10 w-14 items-center justify-center rounded-pill bg-tint-blue-chip text-tint-blue-icon transition-colors hover:bg-tint-blue-bg hover:no-underline">
                        <Eye size={22} aria-hidden="true" />
                      </Link>
                      <button type="button" onClick={() => downloadPdf(s)} disabled={downloading === s.ojtId}
                        aria-label={`Download PDF of ${s.name}`} title="Download PDF"
                        className="ml-2 inline-flex h-10 w-14 items-center justify-center rounded-pill bg-tint-green-chip text-tint-green-icon transition-opacity hover:opacity-80 disabled:cursor-wait">
                        {downloading === s.ojtId ? <Loader2 size={22} className="animate-spin" aria-hidden="true" /> : <FileDown size={22} aria-hidden="true" />}
                      </button>
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr><td colSpan={7} className="px-5 py-10 text-center text-muted">No students match your search or filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-[17px] font-medium text-heading" aria-live="polite">
            {filtered.length ? `Showing ${start + 1}\u2013${start + rows.length} of ${filtered.length} ${filtered.length === 1 ? "student" : "students"}` : "Showing 0 students"}
          </p>
          {pages > 1 && (
            <nav className="flex items-center gap-2" aria-label="Pagination">
              <button type="button" className={pageBtn} disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
              {numbers.map((n) => (
                <button key={n} type="button" className={cn(pageBtn, "text-base font-semibold", n === current && "page-btn-active")} aria-current={n === current ? "page" : undefined} onClick={() => setPage(n)}>{n}</button>
              ))}
              <button type="button" className={pageBtn} disabled={current >= pages} onClick={() => setPage(current + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
            </nav>
          )}
        </div>
        </Reveal>
      </DataState>
    </div>
  );
}
