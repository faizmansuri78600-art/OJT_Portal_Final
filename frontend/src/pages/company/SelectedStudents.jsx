import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, Star, UserX } from "lucide-react";
import { Button, Card, ConfirmDialog, DataState, DataTable, Input, Modal, PageHeader, Select, StatusBadge, Tabs, useToast } from "../../components/common";
import { useCompany } from "../../components/company/CompanyGate.jsx";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly, formatHours } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/students
// Real backend: GET /company/ojt?status&page&limit -> { items, page, limit, total }
//   item = assignedojts doc { _id, status, startDate, endDate, requiredHours, facultyId, terminationRequest, ... }
//          + approvedHours + student{name,rollNumber,department} + mentor{name} + supervisor{name}
//   (+ opportunity{title} when the optional backend patch in backend-optional-patch/ is applied)
// PATCH /company/ojt/:id/confirm-joining { startDate, endDate, supervisorId? }   Assigned -> Ongoing, needs a mentor.
// POST  /company/ojt/:id/request-termination { reason }   reason 5 to 500 characters, the coordinator decides.
const TABS = [{ key: "Assigned", label: "Assigned" }, { key: "Ongoing", label: "Ongoing" }, { key: "Completed", label: "Completed" }, { key: "Terminated", label: "Terminated" }];

function ConfirmJoiningModal({ target, onClose, onDone }) {
  const toast = useToast();
  const { coordinator } = useCompany();
  const colleagues = useFetch(() => companyService.listColleagues(), []);
  const list = asItems(colleagues.data); // [{ id, name, designation, email }]
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [supervisorId, setSupervisorId] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // default supervisor = yourself (when you are in the list)
  useEffect(() => {
    if (!supervisorId && coordinator && list.some((c) => idOf(c) === idOf(coordinator))) setSupervisorId(idOf(coordinator));
  }, [list.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    const e = {};
    if (!startDate) e.startDate = "Choose the start date.";
    if (!endDate) e.endDate = "Choose the end date.";
    else if (startDate && endDate <= startDate) e.endDate = "End date must be after the start date.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await companyService.confirmJoining(idOf(target), { startDate, endDate, ...(supervisorId && { supervisorId }) });
      toast.success("Joining confirmed. The OJT is now ongoing.");
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open title="Confirm joining" onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button loading={saving} onClick={submit}>Confirm joining</Button></>}>
      <p className="mt-0 text-sm text-body">{target.student?.name} {target.student?.rollNumber ? `(${target.student.rollNumber})` : ""}</p>
      <Input label="Start date" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} error={errors.startDate} />
      <Input label="End date" type="date" required min={startDate || undefined} value={endDate} onChange={(e) => setEndDate(e.target.value)} error={errors.endDate} />
      <DataState loading={colleagues.loading} error={colleagues.error} onRetry={colleagues.reload} empty={false}>
        <Select label="Supervisor" value={supervisorId} onChange={(e) => setSupervisorId(e.target.value)}
          placeholder="Myself (default)" options={list.map((c) => ({ value: idOf(c), label: `${c.name}${c.designation ? ` (${c.designation})` : ""}` }))}
          hint="The supervisor must be a colleague from your company." />
      </DataState>
    </Modal>
  );
}

export default function SelectedStudents() {
  const toast = useToast();
  const [tab, setTab] = useState("Assigned");
  const pg = usePagination(10);
  const [joining, setJoining] = useState(null);
  const [terminating, setTerminating] = useState(null);
  const { data, loading, error, reload } = useFetch(() => companyService.listPlacements({ status: tab, page: pg.page, limit: pg.limit }), [tab, pg.page]);

  const terminate = async (reason) => {
    if (reason.length < 5) return toast.error("The reason must be at least 5 characters.");
    try {
      await companyService.requestTermination(idOf(terminating), { reason });
      toast.success("Termination request sent to the coordinator.");
      setTerminating(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
    return undefined;
  };

  const columns = [
    { key: "student", header: "Student", render: (r) => (
      <div><p className="m-0 font-semibold text-heading">{r.student?.name || "-"}</p><p className="m-0 text-caption text-muted">{r.student?.rollNumber || ""}</p></div>
    ) },
    { key: "opportunity", header: "Opportunity", render: (r) => r.opportunity?.title || "-" },
    { key: "mentor", header: "Mentor", render: (r) => r.mentor?.name || "Not assigned" },
    { key: "status", header: "Status", render: (r) => (
      <div className="flex flex-col items-start gap-1">
        <StatusBadge status={r.status} />
        {r.terminationRequest?.status === "Pending" && <StatusBadge status="Pending" label="Termination requested" />}
      </div>
    ) },
    { key: "dates", header: "Dates", render: (r) => (r.startDate ? `${formatDateOnly(r.startDate)} to ${formatDateOnly(r.endDate)}` : "Not started") },
    { key: "hours", header: "Approved hours", render: (r) => formatHours(r.approvedHours, r.requiredHours) },
    { key: "actions", header: "Actions", render: (r) => {
      const canTerminate = (r.status === "Assigned" || r.status === "Ongoing") && r.terminationRequest?.status !== "Pending";
      return (
        <div className="flex flex-wrap gap-2">
          {r.status === "Assigned" && (
            <Button size="sm" icon={CalendarCheck} disabled={!r.facultyId} title={r.facultyId ? undefined : "A mentor must be assigned first"} onClick={() => setJoining(r)}>Confirm joining</Button>
          )}
          {r.status === "Ongoing" && <Link to={`${PATHS.COMPANY.EVALUATION}?ojtId=${idOf(r)}`} className="inline-flex min-h-[34px] items-center gap-1.5 text-sm font-semibold"><Star size={16} aria-hidden="true" />Evaluate</Link>}
          {canTerminate && <Button size="sm" variant="secondary" icon={UserX} onClick={() => setTerminating(r)}>Request termination</Button>}
        </div>
      );
    } },
  ];

  return (
    <div>
      <PageHeader title="Selected Students" subtitle="Students placed with your company. Confirm joining once the mentor is assigned." />
      <Card>
        <Tabs tabs={TABS} active={tab} onChange={(k) => { setTab(k); pg.reset(); }} />
        <DataTable columns={columns} rows={asItems(data)} loading={loading} error={error} onRetry={reload}
          page={data?.page} limit={data?.limit} total={data?.total} onPageChange={pg.setPage}
          emptyTitle={`No ${tab.toLowerCase()} students`} emptyText="Students appear here after they accept your offer and the coordinator assigns a mentor." />
      </Card>
      {joining && <ConfirmJoiningModal target={joining} onClose={() => setJoining(null)} onDone={() => { setJoining(null); reload(); }} />}
      <ConfirmDialog open={Boolean(terminating)} title="Request termination" danger needReason confirmLabel="Send request"
        message={`Ask the coordinator to terminate the OJT of ${terminating?.student?.name || "this student"}. The coordinator makes the final decision.`}
        onConfirm={terminate} onClose={() => setTerminating(null)} />
    </div>
  );
}
