import { useEffect, useMemo, useState } from "react";
import { Building2, ChevronLeft, ChevronRight, Eye, Pencil, Search, CircleCheck, Hourglass, Users, Award } from "lucide-react";
import { Avatar, Button, DataState, Input, Modal, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { getCollegeEvaluation, listAssignedStudents, saveCollegeEvaluation, submitCollegeEvaluation } from "../../services/mentorService.js";
import { asItems } from "../../utils/data.js";
import { cn } from "../../utils/cn.js";

// OWNER: Ayesha | Route: /mentor/evaluation
// Data:
//   GET /mentor/students             -> your students (name, rollNumber, companyName, ojtId)
//   GET /mentor/evaluations/:ojtId   -> { weeklyReportMarks, finalReportMarks, vivaMarks, collegeStatus, finalReportStatus }  (one call per student)
//   PUT /mentor/evaluations/:ojtId   -> save marks as draft (whole numbers only)
//   POST /mentor/evaluations/:ojtId/submit -> final submit (locks the marks)
// College marks: weekly diary 15 + final report 20 + viva 15 = 50. Grade is worked out from that score.
// Viva marks can only be entered after the final report is approved (backend rule), and submit needs all three marks.

const PAGE_SIZE = 4;
const MARKS = [
  { key: "weeklyReportMarks", label: "Weekly diary marks", max: 15 },
  { key: "finalReportMarks", label: "Final report marks", max: 20 },
  { key: "vivaMarks", label: "Viva marks", max: 15 },
];
const TOTAL_MAX = MARKS.reduce((sum, m) => sum + m.max, 0);
const pageBtn = "page-btn h-10 min-w-10 rounded-md";

const isNum = (v) => typeof v === "number" && !Number.isNaN(v);
const scoreOf = (ev) => (ev && MARKS.every((m) => isNum(ev[m.key])) ? MARKS.reduce((sum, m) => sum + ev[m.key], 0) : null);

function gradeOf(score) {
  if (score === null) return null;
  const pct = (score / TOTAL_MAX) * 100;
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  return "D";
}
const GRADE_TONE = { "A+": "badge-success", A: "badge-success", "B+": "badge-info", B: "badge-info", C: "badge-warning", D: "badge-danger" };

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

// Students first, then each student's evaluation. One failing evaluation does not break the page (that row stays "Pending").
async function loadAll() {
  const students = asItems(await listAssignedStudents());
  const results = await Promise.allSettled(students.map((s) => getCollegeEvaluation(s.ojtId)));
  return students.map((s, i) => ({ ...s, evaluation: results[i].status === "fulfilled" ? results[i].value : null }));
}

function MarksModal({ row, onClose, onChanged }) {
  const toast = useToast();
  const ev = row.evaluation || {};
  const locked = ev.collegeStatus === "Submitted";
  const reportApproved = ev.finalReportStatus === "Approved";
  const [values, setValues] = useState(() => Object.fromEntries(MARKS.map((m) => [m.key, isNum(ev[m.key]) ? String(ev[m.key]) : ""])));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState("");
  const [confirming, setConfirming] = useState(false);

  // Returns the body to send, or null when a field is invalid. Empty fields are skipped (saving a draft is allowed).
  const collect = (needAll) => {
    const next = {};
    const body = {};
    MARKS.forEach(({ key, max, label }) => {
      const raw = values[key].trim();
      if (key === "vivaMarks" && !reportApproved) return;
      if (raw === "") {
        if (needAll) next[key] = `${label} is required.`;
        return;
      }
      const n = Number(raw);
      if (!Number.isInteger(n) || n < 0 || n > max) next[key] = `Enter a whole number from 0 to ${max}.`;
      else body[key] = n;
    });
    setErrors(next);
    return Object.keys(next).length ? null : body;
  };

  const run = async (kind) => {
    const body = collect(kind === "submit");
    if (!body) return;
    if (kind === "draft" && !Object.keys(body).length) {
      setErrors({ weeklyReportMarks: "Enter at least one mark." });
      return;
    }
    if (kind === "submit" && !reportApproved) {
      toast.error("The final report must be approved before you can submit.");
      return;
    }
    setBusy(kind);
    try {
      await saveCollegeEvaluation(row.ojtId, body);
      if (kind === "submit") await submitCollegeEvaluation(row.ojtId);
      toast.success(kind === "submit" ? "Evaluation submitted." : "Draft saved.");
      onChanged();
      if (kind === "submit") onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (kind === "submit") onChanged();   // a partial success (marks saved, submit failed) should still show on the list
    } finally {
      setBusy("");
      setConfirming(false);
    }
  };

  const footer = locked ? (
    <Button variant="secondary" onClick={onClose}>Close</Button>
  ) : (
    <>
      <Button variant="secondary" onClick={onClose} disabled={Boolean(busy)}>Cancel</Button>
      <Button variant="secondary" loading={busy === "draft"} disabled={Boolean(busy)} onClick={() => run("draft")}>Save Draft</Button>
      {confirming
        ? <Button loading={busy === "submit"} disabled={Boolean(busy)} onClick={() => run("submit")}>Confirm Submit</Button>
        : <Button disabled={Boolean(busy)} onClick={() => { if (collect(true)) setConfirming(true); }}>Submit</Button>}
    </>
  );

  return (
    <Modal open title={`${locked ? "Evaluation" : "Evaluate"}: ${row.name}`} onClose={onClose} footer={footer}>
      <p className="m-0 mb-4 text-sm text-muted">{row.rollNumber} &middot; {row.companyName || "-"}</p>
      {!locked && !reportApproved && (
        <p className="mb-4 mt-0 rounded-md bg-warning-bg px-3 py-2 text-sm text-warning-text">Viva marks open after the final report is approved.</p>
      )}
      {confirming && <p className="mb-4 mt-0 rounded-md bg-info-bg px-3 py-2 text-sm text-info-text">Submitting locks these marks. Press Confirm Submit to continue.</p>}
      {MARKS.map(({ key, label, max }) => (
        <Input key={key} label={`${label} (out of ${max})`} type="number" inputMode="numeric" min={0} max={max} step={1}
          value={values[key]} error={errors[key]} disabled={locked || Boolean(busy) || (key === "vivaMarks" && !reportApproved)}
          onChange={(e) => { setValues((v) => ({ ...v, [key]: e.target.value })); setConfirming(false); }} />
      ))}
      {locked && <p className="m-0 text-base font-semibold text-heading">Total: {scoreOf(ev) ?? "-"} / {TOTAL_MAX}</p>}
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

export default function Evaluation() {
  const { data, loading, error, reload } = useFetch(loadAll);
  const [view, setView] = useState("");
  const [company, setCompany] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [patched, setPatched] = useState({});   // evaluations re-read after a save, keyed by ojtId

  const students = useMemo(() => asItems(data).map((s) => {
    const evaluation = patched[s.ojtId] || s.evaluation;
    const score = scoreOf(evaluation);
    const evaluated = evaluation?.collegeStatus === "Submitted";
    return { ...s, evaluation, score, grade: evaluated ? gradeOf(score) : null, evaluated };
  }), [data, patched]);
  const evaluatedCount = students.filter((x) => x.evaluated).length;
  const readyCount = students.filter((x) => x.evaluation?.finalReportStatus === "Approved" && !x.evaluated).length;
  const companies = useMemo(() => [...new Set(students.map((s) => s.companyName).filter(Boolean))].sort(), [students]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) =>
      (!q || String(s.name || "").toLowerCase().includes(q) || String(s.rollNumber || "").toLowerCase().includes(q)) &&
      (!company || s.companyName === company) &&
      (!status || (status === "Evaluated" ? s.evaluated : !s.evaluated)) &&
      (!view || (view === "ready" ? s.evaluation?.finalReportStatus === "Approved" && !s.evaluated : s.evaluation?.finalReportStatus !== "Approved")));
  }, [students, query, company, status, view]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);
  const change = (setter) => (e) => { setter(e.target.value); setPage(1); };
  const control = "h-12 w-full rounded-md text-base font-medium text-heading shadow-card";

  // After a save or submit, read that student's evaluation again so the row shows the new marks and status.
  const refreshOne = async (row) => {
    try {
      const fresh = await getCollegeEvaluation(row.ojtId);
      setPatched((p) => ({ ...p, [row.ojtId]: fresh }));
      setSelected((s) => (s && s.ojtId === row.ojtId ? { ...s, evaluation: fresh } : s));
    } catch { /* the list keeps showing the last known values */ }
  };

  return (
    <div>
      <PageIntro icon={Award} title="Evaluation" subtitle="Evaluate and record the final performance of OJT students." />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Students", icon: Users, tone: "blue", value: students.length, on: !status && !view, set: ["", ""] },
          { label: "Evaluated", icon: CircleCheck, tone: "green", value: evaluatedCount, on: status === "Evaluated", set: ["Evaluated", ""] },
          { label: "Pending", icon: Hourglass, tone: "orange", value: students.length - evaluatedCount, on: status === "Pending", set: ["Pending", ""] },
          { label: "Ready to Evaluate", icon: Award, tone: "purple", value: readyCount, on: view === "ready", set: ["", "ready"] },
        ].map((x, i) => (
          <Reveal key={x.label} index={i} className="h-full">
            <MiniStat icon={x.icon} tone={x.tone} label={x.label} value={data ? x.value : undefined} active={x.on}
              onClick={() => { setStatus(x.set[0]); setView(x.set[1]); setPage(1); }} />
          </Reveal>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <div className="w-full sm:w-[200px]">
          <select aria-label="Filter by report" value={view} onChange={change(setView)} className={cn("select", control)}>
            <option value="">All Students</option>
            <option value="ready">Ready to evaluate</option>
            <option value="waiting">Report not approved</option>
          </select>
        </div>
        <div className="w-full sm:w-[200px]">
          <select aria-label="Filter by company" value={company} onChange={change(setCompany)} className={cn("select", control)}>
            <option value="">All Companies</option>
            {companies.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="w-full sm:w-[190px]">
          <select aria-label="Filter by status" value={status} onChange={change(setStatus)} className={cn("select", control)}>
            <option value="">All Status</option>
            <option value="Evaluated">Evaluated</option>
            <option value="Pending">Pending</option>
          </select>
        </div>
        <div className="relative min-w-[220px] flex-1">
          <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-heading" aria-hidden="true" />
          <input type="search" aria-label="Search by name or roll number" placeholder="Search by name or roll no..." value={query} onChange={change(setQuery)} className={cn("input pl-12", control)} />
        </div>
      </div>

      <DataState loading={loading} error={error} onRetry={reload} empty={!students.length}
        emptyIcon={Building2} emptyTitle="No students to evaluate" emptyText="Students assigned to you will be listed here.">
        <Reveal index={4}>
        <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="bg-section-head text-lg font-bold text-heading">
                  <th scope="col" className="w-14 px-5 py-3.5">#</th>
                  <th scope="col" className="px-3 py-3.5">Student Name</th>
                  <th scope="col" className="px-3 py-3.5">Company</th>
                  <th scope="col" className="px-3 py-3.5 text-center">Evaluation Score</th>
                  <th scope="col" className="px-3 py-3.5 text-center">Grade</th>
                  <th scope="col" className="px-3 py-3.5 text-center">Status</th>
                  <th scope="col" className="px-5 py-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s, i) => (
                  <tr key={s.ojtId} className="border-t border-line text-[17px] text-heading transition-colors hover:bg-surface-alt">
                    <td className="px-5 py-3">{start + i + 1}</td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-3">
                        <Avatar name={s.name} size={44} />
                        <span><span className="block font-semibold leading-tight">{s.name}</span><span className="block text-[15px] text-body">{s.rollNumber}</span></span>
                      </span>
                    </td>
                    <td className="px-3 py-3"><span className="inline-flex items-center gap-2 font-medium"><Building2 size={20} className="text-tint-blue-icon" aria-hidden="true" />{s.companyName || "-"}</span></td>
                    <td className="px-3 py-3 text-center font-medium">{s.evaluated && s.score !== null ? `${s.score} / ${TOTAL_MAX}` : "\u2013"}</td>
                    <td className="px-3 py-3 text-center">
                      <span className={cn("badge min-w-[52px] justify-center px-3 py-1.5 text-[15px] font-bold before:hidden", s.grade ? GRADE_TONE[s.grade] : "badge-neutral")}>{s.grade || "\u2013"}</span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className={cn("badge justify-center px-4 py-1.5 text-[15px] font-semibold before:hidden", s.evaluated ? "badge-success" : "badge-warning")}>{s.evaluated ? "Evaluated" : "Pending"}</span>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <button type="button" onClick={() => setSelected(s)} aria-label={`${s.evaluated ? "View" : "Evaluate"} ${s.name}`} title={s.evaluated ? "View evaluation" : "Enter marks"}
                        className="inline-flex h-10 w-14 items-center justify-center rounded-pill bg-tint-blue-chip text-tint-blue-icon transition-colors hover:bg-tint-blue-bg">
                        {s.evaluated ? <Eye size={22} aria-hidden="true" /> : <Pencil size={21} aria-hidden="true" />}
                      </button>
                    </td>
                  </tr>
                ))}
                {!rows.length && <tr><td colSpan={7} className="px-5 py-10 text-center text-muted">No students match your search or filters.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        </Reveal>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-[17px] font-medium text-heading" aria-live="polite">
            {filtered.length ? `Showing ${start + 1}\u2013${start + rows.length} of ${filtered.length} ${filtered.length === 1 ? "student" : "students"}` : "Showing 0 students"}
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

      {selected && <MarksModal key={selected.ojtId} row={selected} onClose={() => setSelected(null)} onChanged={() => refreshOne(selected)} />}
    </div>
  );
}
