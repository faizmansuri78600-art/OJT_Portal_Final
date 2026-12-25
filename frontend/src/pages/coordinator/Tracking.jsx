import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Award, CalendarPlus, Eye, OctagonX, XCircle } from "lucide-react";
import { Avatar, Button, Card, ConfirmDialog, DataTable, FilterBar, IconButton, Modal, PageHeader, ProgressBar, Select, StatusBadge, useToast } from "../../components/common";
import DatePicker from "../../components/coordinator/DatePicker.jsx";
import MonthCalendar, { LegendDot } from "../../components/coordinator/MonthCalendar.jsx";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { getErrorMessage, getErrorStatus } from "../../services/api.js";
import { finalizeResult, listCompanies, listMentors, listResults, listTracking, updatePlacement } from "../../services/coordinatorService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly, formatHours } from "../../utils/formatDate.js";

// OWNER: Noziya
// Route: /coordinator/tracking
// Data: GET /coordinator/ojt?status&companyId&facultyId&page&limit
//   -> { items: [{ id, status, student, company, mentor, startDate, endDate, requiredHours, approvedHours, lastDiary, terminateReason, terminationRequestStatus }], page, limit, total }
// Results: GET /coordinator/results?resultStatus=Ready -> items[{ ojtId, student, company, companyMarks.subtotal (of 50), collegeMarks.subtotal (of 50), totalMarks, passMark, passed }]
//   POST /coordinator/results/:ojtId/finalize (no body: the server adds up the marks, completes the placement and notifies the student and mentor)
// Actions: PATCH /coordinator/ojt/:id
//   { action: "extend", endDate }  Ongoing only, the new date must be after the current end date
//   { action: "terminate", reason } Ongoing only, reason required
//   { action: "cancel" }           Assigned only (not started yet)

const STATUSES = ["Assigned", "Ongoing", "Completed", "Terminated", "Cancelled"];

// "YYYY-MM-DD" of the day after the given date (pure string maths in UTC, so no timezone surprises).
function dayAfter(key) {
  if (!key) return undefined;
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function Person({ name, caption }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={name || ""} size={36} />
      <div className="min-w-0">
        <p className="m-0 font-semibold text-heading">{name || "-"}</p>
        {caption && <p className="m-0 text-caption text-muted">{caption}</p>}
      </div>
    </div>
  );
}

function Detail({ label, children }) {
  return (
    <div className="mb-3">
      <p className="m-0 text-caption uppercase text-muted">{label}</p>
      <div className="text-sm text-body">{children || "-"}</div>
    </div>
  );
}

function ExtendModal({ row, onSubmit, onClose }) {
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!date) return setError("Choose the new end date.");
    setBusy(true);
    try {
      await onSubmit(date);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Extend end date"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={busy} onClick={submit}>Extend OJT</Button>
        </>
      }
    >
      <p className="mt-0 text-sm text-body">
        {row.student?.name ?? "This student"} at {row.company?.companyName ?? "the company"} currently ends on <strong>{formatDateOnly(row.endDate)}</strong>.
      </p>
      <DatePicker label="New end date" required value={date} onChange={(d) => { setDate(d); setError(""); }} min={dayAfter(row.endDate)} error={error} />
    </Modal>
  );
}

export default function Tracking() {
  const toast = useToast();
  const pg = usePagination(10);
  // The Dashboard links here with ?status=Ongoing. Anything that is not a real status shows all placements.
  const [params] = useSearchParams();
  const [status, setStatus] = useState(() => (STATUSES.includes(params.get("status")) ? params.get("status") : ""));
  const [companyId, setCompanyId] = useState("");
  const [facultyId, setFacultyId] = useState("");
  const [view, setView] = useState(null);
  const [extend, setExtend] = useState(null);
  const [terminate, setTerminate] = useState(null);
  const [cancel, setCancel] = useState(null);
  const [finalise, setFinalise] = useState(null);
  const resultsPg = usePagination(5);

  const list = useFetch(
    () => listTracking({ page: pg.page, limit: pg.limit, ...(status && { status }), ...(companyId && { companyId }), ...(facultyId && { facultyId }) }),
    [pg.page, status, companyId, facultyId],
  );
  const results = useFetch(() => listResults({ resultStatus: "Ready", page: resultsPg.page, limit: resultsPg.limit }), [resultsPg.page]);
  const companies = useFetch(() => listCompanies({ approvalStatus: "Approved", limit: 100 }), []);
  const mentors = useFetch(() => listMentors(), []);

  const rows = asItems(list.data);
  const companyOptions = asItems(companies.data).map((c) => ({ value: idOf(c), label: c.companyName }));
  const mentorOptions = asItems(mentors.data).map((m) => ({ value: idOf(m), label: m.name }));

  // Dots on the calendar: when the placements on this page start and end.
  const markers = useMemo(() => {
    const map = {};
    rows.forEach((r) => {
      if (r.startDate) map[r.startDate] = [...(map[r.startDate] || []), "start"];
      if (r.endDate) map[r.endDate] = [...(map[r.endDate] || []), "end"];
    });
    return map;
  }, [rows]);

  const filter = (setter) => (e) => {
    setter(e.target.value);
    pg.reset();
  };

  const refresh = () => {
    // A filtered list can lose its last row after an action: step back a page instead of showing an empty one.
    if (rows.length === 1 && pg.page > 1) pg.setPage(pg.page - 1);
    else list.reload();
  };

  // Shared by the three actions. A 409 means the placement changed meanwhile, so show the real state.
  const run = async (row, body, successText, close) => {
    try {
      await updatePlacement(idOf(row), body);
    } catch (err) {
      if (getErrorStatus(err) === 409) {
        toast.error(getErrorMessage(err));
        close(null);
        list.reload();
        return;
      }
      throw err;
    }
    toast.success(successText);
    close(null);
    refresh();
  };

  const resultRows = asItems(results.data);

  // Finalising completes the placement, so both lists change. A 409 means someone else already finalised it or it is not ready any more.
  const doFinalise = async () => {
    const row = finalise;
    try {
      await finalizeResult(row.ojtId);
      toast.success("Result finalised.");
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (getErrorStatus(err) !== 409) return;
    }
    setFinalise(null);
    if (resultRows.length === 1 && resultsPg.page > 1) resultsPg.setPage(resultsPg.page - 1);
    else results.reload();
    list.reload();
  };

  const resultColumns = [
    { key: "student", header: "Student", render: (row) => <Person name={row.student?.name} caption={[row.student?.rollNumber, row.student?.department].filter(Boolean).join(" - ")} /> },
    { key: "company", header: "Company", render: (row) => row.company?.companyName || "-" },
    { key: "companyMarks", header: "Company Marks", className: "whitespace-nowrap", render: (row) => `${row.companyMarks?.subtotal ?? "-"} / 50` },
    { key: "collegeMarks", header: "College Marks", className: "whitespace-nowrap", render: (row) => `${row.collegeMarks?.subtotal ?? "-"} / 50` },
    {
      key: "total",
      header: "Total",
      className: "whitespace-nowrap",
      render: (row) => (
        <span className="font-semibold text-heading">
          {row.totalMarks ?? "-"} / 100
          <span className={row.passed ? "ml-2 text-success-text" : "ml-2 text-danger-text"}>{row.passed ? "Pass" : "Below pass mark"}</span>
        </span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      align: "right",
      className: "whitespace-nowrap",
      render: (row) => <Button size="sm" icon={Award} onClick={() => setFinalise(row)}>Finalise</Button>,
    },
  ];

  const columns = [
    { key: "no", header: "#", render: (row) => (pg.page - 1) * pg.limit + rows.indexOf(row) + 1 },
    { key: "student", header: "Student", render: (row) => <Person name={row.student?.name} caption={[row.student?.rollNumber, row.student?.department].filter(Boolean).join(" - ")} /> },
    { key: "company", header: "Company", render: (row) => row.company?.companyName || "-" },
    {
      key: "period",
      header: "OJT Period",
      className: "whitespace-nowrap",
      render: (row) => (row.startDate || row.endDate ? `${formatDateOnly(row.startDate)} - ${formatDateOnly(row.endDate)}` : "-"),
    },
    {
      key: "progress",
      header: "Progress",
      className: "min-w-[140px]",
      render: (row) => (
        <div>
          <ProgressBar value={row.approvedHours ?? 0} max={row.requiredHours ?? 0} showText={false} />
          <p className="m-0 mt-1 text-caption text-muted">{formatHours(row.approvedHours, row.requiredHours)}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <div>
          <StatusBadge status={row.status} />
          {row.terminationRequestStatus === "Pending" && <p className="m-0 mt-1 text-caption font-semibold text-warning-text">Termination requested</p>}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "whitespace-nowrap",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <IconButton icon={Eye} label="View details" onClick={() => setView(row)} />
          {row.status === "Ongoing" && <IconButton icon={CalendarPlus} label="Extend end date" onClick={() => setExtend(row)} />}
          {row.status === "Ongoing" && <IconButton icon={OctagonX} label="Terminate OJT" onClick={() => setTerminate(row)} />}
          {row.status === "Assigned" && <IconButton icon={XCircle} label="Cancel placement" onClick={() => setCancel(row)} />}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="OJT Tracking" subtitle="Monitor student OJT placements, progress, and completion status." />

      <div className="mb-5">
        <Card title="Results ready to finalise">
          <DataTable
            columns={resultColumns}
            rows={resultRows}
            rowKey="ojtId"
            loading={results.loading}
            error={results.error}
            onRetry={results.reload}
            page={results.data?.page}
            limit={results.data?.limit}
            total={results.data?.total}
            onPageChange={resultsPg.setPage}
            emptyTitle="No results are waiting"
            emptyText="A result appears here once the company and the mentor have both submitted their marks."
                      />
        </Card>
      </div>

      <Card>
        <FilterBar>
          <Select label="Status" value={status} onChange={filter(setStatus)} placeholder="All statuses" options={STATUSES} />
          <Select label="Company" value={companyId} onChange={filter(setCompanyId)} placeholder="All companies" options={companyOptions} />
          <Select label="Mentor" value={facultyId} onChange={filter(setFacultyId)} placeholder="All mentors" options={mentorOptions} />
        </FilterBar>

        <DataTable
          columns={columns}
          rows={rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          page={list.data?.page}
          limit={list.data?.limit}
          total={list.data?.total}
          onPageChange={pg.setPage}
          emptyTitle="No OJT placements found"
          emptyText="Placements appear here after a mentor is assigned. Try clearing the filters."
        />
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title="OJT calendar">
          <MonthCalendar markers={markers} />
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-3">
            <LegendDot kind="start" label="OJT starts" />
            <LegendDot kind="end" label="OJT ends" />
          </div>
          <p className="m-0 mt-2 text-caption text-muted">Shows the placements listed on this page.</p>
        </Card>
      </div>

      {view && (
        <Modal open title="OJT details" wide onClose={() => setView(null)} footer={<Button variant="secondary" onClick={() => setView(null)}>Close</Button>}>
          <div className="grid gap-x-6 sm:grid-cols-2">
            <Detail label="Student">{[view.student?.name, view.student?.rollNumber].filter(Boolean).join(" - ")}</Detail>
            <Detail label="Department">{view.student?.department}</Detail>
            <Detail label="Company">{view.company?.companyName}</Detail>
            <Detail label="Mentor">{view.mentor?.name}</Detail>
            <Detail label="Start date">{formatDateOnly(view.startDate)}</Detail>
            <Detail label="End date">{formatDateOnly(view.endDate)}</Detail>
            <Detail label="Approved hours">{formatHours(view.approvedHours, view.requiredHours)}</Detail>
            <Detail label="Status"><StatusBadge status={view.status} /></Detail>
            <Detail label="Latest weekly diary">
              {view.lastDiary ? (
                <span className="inline-flex items-center gap-2">Week {view.lastDiary.weekNumber} <StatusBadge status={view.lastDiary.status} /></span>
              ) : null}
            </Detail>
            <Detail label="Termination request">{view.terminationRequestStatus}</Detail>
          </div>
          {view.terminateReason && <Detail label="Termination reason"><span className="whitespace-pre-line">{view.terminateReason}</span></Detail>}
        </Modal>
      )}

      {extend && (
        <ExtendModal
          key={idOf(extend)}
          row={extend}
          onSubmit={(endDate) => run(extend, { action: "extend", endDate }, `End date extended to ${formatDateOnly(endDate)}.`, setExtend)}
          onClose={() => setExtend(null)}
        />
      )}

      <ConfirmDialog
        key={`t-${idOf(terminate) ?? "none"}`}
        open={Boolean(terminate)}
        title="Terminate OJT"
        message={`End the OJT of ${terminate?.student?.name ?? "this student"} now? Approved hours are kept, but no certificate is issued.`}
        confirmLabel="Terminate"
        danger
        needReason
        onConfirm={(reason) => run(terminate, { action: "terminate", reason }, "OJT terminated.", setTerminate).catch((err) => toast.error(getErrorMessage(err)))}
        onClose={() => setTerminate(null)}
      />

      <ConfirmDialog
        open={Boolean(finalise)}
        title="Finalise result"
        message={`Finalise the result of ${finalise?.student?.name ?? "this student"}? Total ${finalise?.totalMarks ?? "-"} / 100 (pass mark ${finalise?.passMark ?? "-"}). This completes the OJT and cannot be undone. The student and mentor are notified.`}
        confirmLabel="Finalise"
        onConfirm={doFinalise}
        onClose={() => setFinalise(null)}
      />

      <ConfirmDialog
        key={`c-${idOf(cancel) ?? "none"}`}
        open={Boolean(cancel)}
        title="Cancel placement"
        message={`Cancel the placement of ${cancel?.student?.name ?? "this student"}? It has not started yet.`}
        confirmLabel="Cancel Placement"
        danger
        onConfirm={() => run(cancel, { action: "cancel" }, "Placement cancelled.", setCancel).catch((err) => toast.error(getErrorMessage(err)))}
        onClose={() => setCancel(null)}
      />
    </>
  );
}
