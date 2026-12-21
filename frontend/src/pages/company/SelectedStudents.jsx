import { useEffect, useState } from "react";
import { Clock, Info, Play, Trash2, Users } from "lucide-react";
import { Avatar, Button, Card, DataState, DataTable, Input, Modal, PageHeader, Select, StatusBadge, Textarea, useToast } from "../../components/common";
import { useCompany } from "../../components/company/CompanyGate.jsx";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { cn } from "../../utils/cn.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/students | Reference: selected_stu.jpeg
// API (unchanged):
//   GET   /company/ojt?status&page&limit                -> { items, page, limit, total }  (listPlacements)
//         item = placement { _id, status, startDate, endDate, facultyId, terminationRequest, ... } + student{name,rollNumber}
//                + mentor{name} (+ opportunity{title} when the optional backend patch is applied)
//   GET   /companies/me/coordinators                    -> supervisor choices [{ id, name, designation, email }] (listColleagues)
//   PATCH /company/ojt/:id/confirm-joining              { startDate, endDate, supervisorId } Assigned -> Ongoing, needs a mentor
//   POST  /company/ojt/:id/request-termination          { reason } 5 to 500 characters, the coordinator decides
// "Pending Join" in the design = an Assigned placement that already has a mentor (waiting for you to confirm joining).

const TABS = ["Assigned", "Ongoing", "Completed", "Terminated"];

function statusView(r) {
  if (r.status === "Assigned") return r.facultyId ? { status: "Pending", label: "Pending Join", Icon: Clock } : { status: "Assigned", label: "Assigned", Icon: Users };
  if (r.status === "Ongoing") return { status: "Ongoing", label: "Ongoing", Icon: Play };
  return { status: r.status, label: r.status, Icon: null };
}

function ConfirmJoiningModal({ target, onClose, onDone }) {
  const toast = useToast();
  const gate = useCompany();
  const coordinator = gate?.coordinator;
  const colleagues = useFetch(() => companyService.listColleagues(), []);
  const list = asItems(colleagues.data);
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
    if (!startDate) e.startDate = "Select the start date.";
    if (!endDate) e.endDate = "Select the end date.";
    else if (startDate && endDate <= startDate) e.endDate = "End date must be after start date.";
    if (!supervisorId) e.supervisorId = "Select a supervisor from your colleagues.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await companyService.confirmJoining(idOf(target), { startDate, endDate, supervisorId });
      toast.success("Joining confirmed. The OJT is now ongoing.");
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open title="Confirm Joining" onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button loading={saving} onClick={submit}>Confirm Joining</Button></>}>
      <p className="mt-0 text-sm text-body">Confirm the student&apos;s joining for this opportunity.</p>
      <p className="mb-4 mt-0 text-sm font-semibold text-heading">{target.student?.name}{target.student?.rollNumber ? ` (${target.student.rollNumber})` : ""}</p>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input label="Start Date" required type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} error={errors.startDate} />
        <Input label="End Date" required type="date" min={startDate || undefined} value={endDate} onChange={(e) => setEndDate(e.target.value)} error={errors.endDate} />
      </div>
      <DataState loading={colleagues.loading} error={colleagues.error} onRetry={colleagues.reload} empty={false}>
        <Select label="Supervisor / Mentor" required value={supervisorId} onChange={(e) => setSupervisorId(e.target.value)} error={errors.supervisorId}
          placeholder="Select from colleagues..." options={list.map((c) => ({ value: idOf(c), label: `${c.name}${c.designation ? ` (${c.designation})` : ""}` }))} />
      </DataState>
    </Modal>
  );
}

function TerminationModal({ target, onClose, onDone }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const text = reason.trim();
    if (text.length < 5) return setError("Enter a reason of at least 5 characters.");
    if (text.length > 500) return setError("The reason can be at most 500 characters.");
    setError("");
    setSaving(true);
    try {
      await companyService.requestTermination(idOf(target), { reason: text });
      toast.success("Termination request sent to the coordinator.");
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Modal open title="Request Termination" onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button variant="danger" loading={saving} onClick={submit}>Request Termination</Button></>}>
      <p className="mt-0 text-sm text-body">Request to terminate the student&apos;s internship.</p>
      <p className="mb-4 mt-0 text-sm font-semibold text-heading">{target.student?.name}{target.student?.rollNumber ? ` (${target.student.rollNumber})` : ""}</p>
      <Textarea label="Reason" required rows={5} maxLength={500} value={reason} placeholder="Enter the reason for termination..." error={error}
        onChange={(e) => { setReason(e.target.value); if (error) setError(""); }} hint="The coordinator makes the final decision." />
    </Modal>
  );
}

export default function SelectedStudents() {
  const [tab, setTab] = useState("Assigned");
  const pg = usePagination(10);
  const [joining, setJoining] = useState(null);
  const [terminating, setTerminating] = useState(null);
  const { data, loading, error, reload } = useFetch(() => companyService.listPlacements({ status: tab, page: pg.page, limit: pg.limit }), [tab, pg.page]);

  const offset = ((data?.page ?? 1) - 1) * (data?.limit ?? pg.limit);
  const rows = asItems(data).map((r, i) => ({ ...r, _no: offset + i + 1 }));

  const columns = [
    { key: "_no", header: "#" },
    { key: "student", header: "Student", render: (r) => (
      <span className="flex items-center gap-2.5">
        <Avatar name={r.student?.name || ""} size={32} />
        <span className="min-w-0">
          <span className="block font-semibold text-heading">{r.student?.name || "-"}</span>
          <span className="block text-caption text-muted">{r.student?.rollNumber || ""}</span>
        </span>
      </span>
    ) },
    { key: "opportunity", header: "Opportunity", render: (r) => r.opportunity?.title || "-" },
    { key: "mentor", header: "Mentor", render: (r) => r.mentor?.name || "\u2014" },
    { key: "status", header: "Status", render: (r) => {
      const v = statusView(r);
      return (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={v.status} label={<>{v.Icon && <v.Icon size={12} aria-hidden="true" />}{v.label}</>} />
          {r.terminationRequest?.status === "Pending" && <StatusBadge status="Pending" label="Termination requested" />}
        </div>
      );
    } },
    { key: "startDate", header: "Start Date", render: (r) => (r.startDate ? formatDateOnly(r.startDate) : "\u2014") },
    { key: "endDate", header: "End Date", render: (r) => (r.endDate ? formatDateOnly(r.endDate) : "\u2014") },
    { key: "actions", header: "Action", render: (r) => {
      const canConfirm = r.status === "Assigned" && Boolean(r.facultyId);
      const canTerminate = (r.status === "Assigned" || r.status === "Ongoing") && r.terminationRequest?.status !== "Pending";
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" icon={Play} disabled={!canConfirm} className={canConfirm ? "border-link text-link" : undefined} onClick={() => setJoining(r)}>Confirm Joining</Button>
          {r.status === "Assigned" && !r.facultyId && (
            <span title="A mentor must be assigned first" className="text-link"><Info size={16} aria-label="A mentor must be assigned first" /></span>
          )}
          <Button size="sm" variant="secondary" icon={Trash2} disabled={!canTerminate} className="border-danger-dot/30 bg-danger-bg text-danger-text hover:bg-danger-bg" onClick={() => setTerminating(r)}>Request Termination</Button>
        </div>
      );
    } },
  ];

  return (
    <div>
      <PageHeader title="Selected Students" subtitle="Manage selected students, confirm their joining, or request termination." />

      <div role="tablist" aria-label="Placement status" className="mb-5 flex flex-wrap gap-3">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setTab(t); pg.reset(); }}
            className={cn("h-control rounded-pill px-7 text-sm font-semibold transition", tab === t ? "bg-primary text-primary-fg shadow-card" : "border border-line bg-surface text-heading hover:bg-surface-alt")}>
            {t}
          </button>
        ))}
      </div>

      <Card className="p-0">
        <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload}
          page={data?.page} limit={data?.limit} total={data?.total} onPageChange={pg.setPage}
          emptyTitle={`No ${tab.toLowerCase()} students`} emptyText="Students appear here after they accept your offer and the coordinator assigns a mentor." />
      </Card>

      <div className="mt-5 flex max-w-xs items-start gap-3 rounded-md border border-tint-blue-chip bg-tint-blue-bg p-4 text-sm text-body">
        <Info size={18} className="mt-0.5 flex-none text-link" aria-hidden="true" />
        <p className="m-0"><span className="font-bold text-heading">Note:</span> Confirm Joining is disabled until a mentor is assigned to the student.</p>
      </div>

      {joining && <ConfirmJoiningModal target={joining} onClose={() => setJoining(null)} onDone={() => { setJoining(null); reload(); }} />}
      {terminating && <TerminationModal target={terminating} onClose={() => setTerminating(null)} onDone={() => { setTerminating(null); reload(); }} />}
    </div>
  );
}