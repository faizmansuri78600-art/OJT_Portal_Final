import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Building2, ChevronRight, ClipboardList, Download, FileText, LineChart, User } from "lucide-react";
import { Avatar, Button, DataState, StatusBadge, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import { saveBlob } from "../../services/fileService.js";
import { downloadStudentPdf, getAssignedStudent, getCollegeEvaluation, listFinalReports } from "../../services/mentorService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateIST } from "../../utils/formatDate.js";
import { cn } from "../../utils/cn.js";

// OWNER: Ayesha | Route: /mentor/students/:id   (:id is the placement id "ojtId" from the Assigned Students list)
// Data:
//   GET /mentor/students/:ojtId    -> { ojtId, status, startDate, endDate, student{ name, rollNumber, department, phone },
//                                       companyName, supervisor{ name, designation }, hours{ approved, required },
//                                       attendance{ present, halfDay, absent, pendingApproval }, diaries[] }
//   GET /mentor/reports            -> final reports (filtered here to this student)      [Reports tab only]
//   GET /mentor/evaluations/:ojtId -> { weeklyReportMarks, finalReportMarks, vivaMarks, collegeStatus } [Evaluation tab only]
// The API has no photo, email or company contact for a student, so those are not shown (nothing is made up).

const M = PATHS.MENTOR;
const surface = "rounded-lg border border-line bg-surface shadow-card";

const TABS = [
  { key: "overview", label: "Overview", icon: User },
  { key: "diary", label: "Diary", icon: ClipboardList },
  { key: "reports", label: "Reports", icon: FileText },
  { key: "evaluation", label: "Evaluation", icon: LineChart },
];

const MARKS = [
  { key: "weeklyReportMarks", label: "Weekly diary marks", max: 15 },
  { key: "finalReportMarks", label: "Final report marks", max: 20 },
  { key: "vivaMarks", label: "Viva marks", max: 15 },
];

const dayMonth = (value, withYear) => {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-US", { timeZone: "Asia/Kolkata", month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}) });
};

// "Sep 1 – Nov 30, 2026"
const periodLabel = (start, end) => (start && end ? `${dayMonth(start)} \u2013 ${dayMonth(end, true)}` : "-");

const durationLabel = (start, end) => {
  const a = new Date(start).getTime();
  const b = new Date(end).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return "-";
  const weeks = Math.max(1, Math.round((b - a) / (7 * 86400000)));
  return `${weeks} ${weeks === 1 ? "Week" : "Weeks"}`;
};

// Same rule as the Assigned Students list.
function ojtStatus(hours) {
  const done = Number(hours?.approved) || 0;
  const need = Number(hours?.required) || 0;
  if (need > 0 && done >= need) return "Completed";
  return done > 0 ? "In Progress" : "Not Started";
}
const STATUS_BADGE = { "In Progress": "badge-success", Completed: "badge-success", "Not Started": "badge-danger" };

function Row({ label, children, className }) {
  return (
    <div className={cn("flex items-center justify-between gap-4 py-2.5", className)}>
      <dt className="text-[17px] text-body">{label}</dt>
      <dd className="m-0 text-right text-[17px] font-semibold text-heading">{children}</dd>
    </div>
  );
}

function Overview({ d }) {
  const att = d.attendance || {};
  return (
    <section className={cn(surface, "p-6")} aria-labelledby="ojt-details">
      <h3 id="ojt-details" className="m-0 mb-3 text-h2">OJT Details</h3>
      <div className="flex flex-col gap-x-10 md:flex-row">
        <dl className="m-0 min-w-0 flex-1">
          <Row label="Joining Date">{formatDateIST(d.startDate)}</Row>
          <Row label="End Date">{formatDateIST(d.endDate)}</Row>
          <Row label="Duration">{durationLabel(d.startDate, d.endDate)}</Row>
          <Row label="Mentor (Company)">{d.supervisor?.name || "-"}</Row>
        </dl>
        <dl className="m-0 min-w-0 flex-1 border-t border-line pt-2 md:border-l md:border-t-0 md:pl-10 md:pt-0">
          <Row label="Hours Approved">{d.hours?.approved ?? 0} / {d.hours?.required ?? 0} hrs</Row>
          <Row label="Attendance">{att.present ?? 0} present, {att.halfDay ?? 0} half day, {att.absent ?? 0} absent</Row>
          <Row label="Pending Approval">{att.pendingApproval ?? 0}</Row>
          <Row label="Mentor Designation">{d.supervisor?.designation || "-"}</Row>
        </dl>
      </div>
    </section>
  );
}

function DiaryTab({ d }) {
  const rows = asItems(d.diaries);
  return (
    <section className={cn(surface, "p-6")} aria-labelledby="student-diary">
      <h3 id="student-diary" className="m-0 mb-3 text-h2">Weekly Diary</h3>
      {rows.length === 0 ? (
        <p className="m-0 py-6 text-center text-muted">No diary has been submitted yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line text-sm font-bold text-muted">
                <th scope="col" className="py-2.5 pr-3">Week</th>
                <th scope="col" className="px-3 py-2.5">Status</th>
                <th scope="col" className="px-3 py-2.5">Submitted</th>
                <th scope="col" className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => (
                <tr key={w.weekNumber} className="border-b border-line text-base text-heading last:border-0">
                  <td className="py-3 pr-3 font-semibold">Week {w.weekNumber}</td>
                  <td className="px-3 py-3">
                    <span className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={w.status} />
                      {w.isLate && <StatusBadge status="Late" />}
                    </span>
                  </td>
                  <td className="px-3 py-3">{formatDateIST(w.submittedOn)}</td>
                  <td className="py-3 pl-3 text-right">
                    {w.status === "Submitted" ? <Link to={M.DIARY_REVIEW} className="font-bold text-link no-underline hover:underline">Review</Link> : <span className="text-muted">-</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// Mounted only when its tab is opened, so the extra API call happens on demand.
function ReportsTab({ ojtId }) {
  const { data, loading, error, reload } = useFetch(() => listFinalReports());
  const rows = asItems(data).filter((r) => r.assignedOjtId === ojtId);
  return (
    <section className={cn(surface, "p-6")} aria-labelledby="student-reports">
      <h3 id="student-reports" className="m-0 mb-3 text-h2">Final Report</h3>
      <DataState loading={loading} error={error} onRetry={reload} empty={!rows.length}
        emptyIcon={FileText} emptyTitle="No final report yet" emptyText="The final report will appear here once the student submits it.">
        <ul className="m-0 flex list-none flex-col divide-y divide-line p-0">
          {rows.map((r) => (
            <li key={idOf(r)} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
              <div className="min-w-0">
                <p className="m-0 text-base font-bold text-heading">Final report</p>
                <p className="m-0 text-sm text-muted">Submitted {formatDateIST(r.submittedOn)}</p>
                {r.facultyRemarks && <p className="m-0 mt-1 text-sm text-body">Remarks: {r.facultyRemarks}</p>}
              </div>
              <div className="flex items-center gap-4">
                <StatusBadge status={r.status} />
                {r.status === "Submitted" && <Link to={M.REPORT_REVIEW} className="font-bold text-link no-underline hover:underline">Review</Link>}
              </div>
            </li>
          ))}
        </ul>
      </DataState>
    </section>
  );
}

function EvaluationTab({ ojtId }) {
  const { data, loading, error, reload } = useFetch(() => getCollegeEvaluation(ojtId));
  return (
    <section className={cn(surface, "p-6")} aria-labelledby="student-eval">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 id="student-eval" className="m-0 text-h2">College Evaluation</h3>
        {data && <StatusBadge status={data.collegeStatus || "Draft"} />}
      </div>
      <DataState loading={loading} error={error} onRetry={reload} empty={!data}>
        <dl className="m-0">
          {MARKS.map(({ key, label, max }) => (
            <Row key={key} label={label}>{data?.[key] ?? "-"} / {max}</Row>
          ))}
        </dl>
        <div className="mt-3 flex justify-end">
          <Link to={M.EVALUATION} className="font-bold text-link no-underline hover:underline">Open Evaluation</Link>
        </div>
      </DataState>
    </section>
  );
}

function Detail({ id }) {
  const { data: d, loading, error, reload } = useFetch(() => getAssignedStudent(id));
  const [tab, setTab] = useState("overview");
  const status = d ? ojtStatus(d.hours) : "";
  const [downloading, setDownloading] = useState(false);
  const toast = useToast();

  const downloadPdf = async () => {
    setDownloading(true);
    try {
      saveBlob(await downloadStudentPdf(d.ojtId), `OJT-Report-${d.student?.rollNumber || d.ojtId}.pdf`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not download the PDF. Please try again."));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
        <h1 className="m-0 text-[34px] font-extrabold leading-tight">Student Detail</h1>
        <nav aria-label="Breadcrumb" className="mt-1 flex items-center gap-2 text-lg">
          <Link to={M.ASSIGNED_STUDENTS} className="font-medium text-link no-underline hover:underline">Assigned Students</Link>
          <ChevronRight size={18} className="text-muted" aria-hidden="true" />
          <span className="text-heading" aria-current="page">Student Detail</span>
        </nav>
        </div>
        {d && <Button icon={Download} loading={downloading} onClick={downloadPdf}>Download PDF</Button>}
      </header>

      <DataState loading={loading} error={error} onRetry={reload} empty={!d} emptyIcon={User} emptyTitle="Student not found" emptyText="This student is not assigned to you.">
        {d && (
          <>
            <section className={cn(surface, "mb-5 flex flex-col gap-6 p-6 md:flex-row md:items-center")} aria-label="Student summary">
              <div className="flex flex-none flex-col items-center gap-2 md:px-4">
                <Avatar name={d.student?.name} size={120} />
                <span className="badge badge-success px-3 py-1 text-sm font-semibold">{d.status === "Completed" ? "Completed" : "Active"}</span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="m-0 mb-2 text-[30px] font-extrabold leading-tight">{d.student?.name}</h2>
                <dl className="m-0 text-[17px]">
                  <div className="flex gap-3 py-0.5"><dt className="w-24 flex-none text-body">Roll No:</dt><dd className="m-0 font-medium text-heading">{d.student?.rollNumber || "-"}</dd></div>
                  <div className="flex gap-3 py-0.5"><dt className="w-24 flex-none text-body">Department:</dt><dd className="m-0 font-medium text-heading">{d.student?.department || "-"}</dd></div>
                  <div className="flex gap-3 py-0.5"><dt className="w-24 flex-none text-body">Phone:</dt><dd className="m-0 font-medium text-heading">{d.student?.phone || "-"}</dd></div>
                </dl>
              </div>
              <dl className="m-0 min-w-0 flex-1 divide-y divide-line border-t border-line pt-3 md:max-w-[400px] md:border-l md:border-t-0 md:pl-8 md:pt-0">
                <Row label="Company">
                  <span className="inline-flex items-center gap-2"><Building2 size={20} className="text-tint-blue-icon" aria-hidden="true" />{d.companyName || "-"}</span>
                </Row>
                <Row label="OJT Period">{periodLabel(d.startDate, d.endDate)}</Row>
                <Row label="Status">
                  <span className={cn("badge justify-center px-4 py-1.5 text-[15px] font-semibold before:hidden", STATUS_BADGE[status])}>{status}</span>
                </Row>
              </dl>
            </section>

            <div className={cn(surface, "mb-5 flex overflow-x-auto p-0")} role="tablist" aria-label="Student sections">
              {TABS.map(({ key, label, icon: Icon }) => (
                <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                  className={cn("flex min-w-[130px] flex-1 items-center justify-center gap-2.5 border-b-[3px] px-4 py-4 text-lg font-semibold transition-colors",
                    tab === key ? "border-primary text-link" : "border-transparent text-heading hover:bg-surface-alt")}>
                  <Icon size={22} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>

            {tab === "overview" && <Overview d={d} />}
            {tab === "diary" && <DiaryTab d={d} />}
            {tab === "reports" && <ReportsTab ojtId={d.ojtId} />}
            {tab === "evaluation" && <EvaluationTab ojtId={d.ojtId} />}
          </>
        )}
      </DataState>
    </div>
  );
}

export default function StudentDetail() {
  const { id } = useParams();
  return <Detail key={id} id={id} />;
}
