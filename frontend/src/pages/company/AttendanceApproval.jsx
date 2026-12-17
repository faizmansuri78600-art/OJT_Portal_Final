import { useMemo, useState } from "react";
import { Check, ClipboardCheck, Plus, X } from "lucide-react";
import { Button, Card, ConfirmDialog, DataState, DataTable, FilterBar, Input, Modal, PageHeader, Select, StatusBadge, Textarea, useToast } from "../../components/common";
import { ATTENDANCE_STATUS_OPTIONS, studentLabel } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly, todayIST } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/attendance
// Real backend (Sameer's controller, routes in student-activity.routes.js):
//   GET   /company/attendance?studentId&limit  -> { groups: [{ placementId, studentId, studentName, rollNumber, entries: [attendance docs] }], count, pagination }
//         entry = { _id, assignedOjtId, date, status, hoursLogged, taskNote, approvalStatus }   (only Pending entries by default)
//   PATCH /company/attendance/:id              { action: "approve" } | { action: "reject", reason }   reason 3 to 300 characters
//   POST  /company/attendance                  { ojtId, date, status, hoursLogged, taskNote }   ojtId is the PLACEMENT id (AJxxx)
// Bulk approve / reject loops over the selected ids with Promise.allSettled (there is no bulk endpoint).

function MissedEntryModal({ placements, onClose, onDone }) {
  const toast = useToast();
  const [form, setForm] = useState({ ojtId: "", date: "", status: "Present", hoursLogged: "", taskNote: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async () => {
    const e = {};
    if (!form.ojtId) e.ojtId = "Choose a student.";
    if (!form.date) e.date = "Choose the date.";
    else if (form.date > todayIST()) e.date = "The date cannot be in the future.";
    const hours = Number(form.hoursLogged);
    if (form.hoursLogged === "" || Number.isNaN(hours) || hours < 0 || hours > 24 || (hours * 2) % 1 !== 0) e.hoursLogged = "Enter hours from 0 to 24 in steps of 0.5.";
    const note = form.taskNote.trim();
    if (note.length < 3 || note.length > 300) e.taskNote = "Remark must be 3 to 300 characters.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await companyService.addMissedAttendance({ ojtId: form.ojtId, date: form.date, status: form.status, hoursLogged: hours, taskNote: note });
      toast.success("Missed entry added and approved.");
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open title="Add missed entry" onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button loading={saving} onClick={submit}>Add entry</Button></>}>
      <Select label="Student" required value={form.ojtId} onChange={set("ojtId")} error={errors.ojtId} placeholder="Select student"
        options={placements.map((p) => ({ value: idOf(p), label: studentLabel(p.student) }))} />
      <Input label="Date" type="date" required max={todayIST()} value={form.date} onChange={set("date")} error={errors.date} />
      <Select label="Status" required value={form.status} onChange={set("status")} options={ATTENDANCE_STATUS_OPTIONS} />
      <Input label="Hours worked" required type="number" min={0} max={24} step={0.5} value={form.hoursLogged} onChange={set("hoursLogged")} error={errors.hoursLogged} />
      <Textarea label="Remark" required rows={3} maxLength={300} value={form.taskNote} onChange={set("taskNote")} error={errors.taskNote} hint="What the student worked on that day." />
    </Modal>
  );
}

export default function AttendanceApproval() {
  const toast = useToast();
  const [studentId, setStudentId] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [rejectIds, setRejectIds] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const placements = useFetch(() => companyService.listPlacements({ status: "Ongoing", page: 1, limit: 100 }), []);
  const { data, loading, error, reload } = useFetch(
    () => companyService.listPendingAttendance({ limit: 200, ...(studentId && { studentId }) }),
    [studentId]
  );

  const ongoing = asItems(placements.data);
  const studentOptions = useMemo(() => {
    const seen = new Map();
    ongoing.forEach((p) => { if (p.studentId && !seen.has(p.studentId)) seen.set(p.studentId, studentLabel(p.student)); });
    return [...seen].map(([value, label]) => ({ value, label }));
  }, [ongoing]);

  const groups = data?.groups ?? [];
  const allIds = useMemo(() => groups.flatMap((g) => g.entries.map((e) => idOf(e))), [groups]);
  const chosen = allIds.filter((id) => selected.has(id));

  const toggle = (id) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleGroup = (g) => setSelected((s) => {
    const ids = g.entries.map((e) => idOf(e));
    const n = new Set(s);
    if (ids.every((id) => n.has(id))) ids.forEach((id) => n.delete(id)); else ids.forEach((id) => n.add(id));
    return n;
  });

  // Returns how many calls failed. Keeps going when some fail and reports them.
  const review = async (ids, body, doneWord) => {
    setBusy(true);
    const results = await Promise.allSettled(ids.map((id) => companyService.reviewAttendance(id, body)));
    const failed = results.filter((r) => r.status === "rejected");
    const okCount = results.length - failed.length;
    if (okCount) toast.success(`${okCount} ${okCount === 1 ? "entry" : "entries"} ${doneWord}.`);
    if (failed.length) toast.error(`${failed.length} could not be processed: ${getErrorMessage(failed[0].reason)}`);
    setSelected(new Set());
    setBusy(false);
    await reload();
    return failed.length;
  };

  const confirmReject = async (reason) => {
    if (reason.length > 300) return toast.error("Reason can be at most 300 characters.");
    const failed = await review(rejectIds, { action: "reject", reason }, "rejected");
    if (failed < rejectIds.length) setRejectIds(null);
    return undefined;
  };

  const columnsFor = (g) => [
    { key: "pick", className: "w-10", header: (
      <input type="checkbox" className="h-4 w-4 accent-brand-500" aria-label={`Select all entries of ${g.studentName}`}
        checked={g.entries.length > 0 && g.entries.every((e) => selected.has(idOf(e)))} onChange={() => toggleGroup(g)} />
    ), render: (r) => <input type="checkbox" className="h-4 w-4 accent-brand-500" aria-label={`Select entry of ${formatDateOnly(r.date)}`} checked={selected.has(idOf(r))} onChange={() => toggle(idOf(r))} /> },
    { key: "date", header: "Date", render: (r) => formatDateOnly(r.date) },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "hoursLogged", header: "Hours", render: (r) => `${r.hoursLogged ?? 0} h` },
    { key: "taskNote", header: "Task note", render: (r) => r.taskNote || "-" },
    { key: "actions", header: "Actions", render: (r) => (
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon={Check} disabled={busy} onClick={() => review([idOf(r)], { action: "approve" }, "approved")}>Approve</Button>
        <Button size="sm" variant="secondary" icon={X} disabled={busy} onClick={() => setRejectIds([idOf(r)])}>Reject</Button>
      </div>
    ) },
  ];

  return (
    <div>
      <PageHeader title="Attendance Approval" subtitle="Approve or reject the attendance your students logged."
        actions={<Button icon={Plus} onClick={() => setAddOpen(true)} disabled={!ongoing.length} title={ongoing.length ? undefined : "No ongoing students yet"}>Add missed entry</Button>} />

      <Card className="mb-5">
        <FilterBar className="mb-0">
          <Select label="Student" fieldClassName="min-w-[260px]" value={studentId} placeholder="All students" options={studentOptions} onChange={(e) => { setStudentId(e.target.value); setSelected(new Set()); }} />
        </FilterBar>
      </Card>

      {chosen.length > 0 && (
        <Card className="mb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 text-sm font-semibold text-heading">{chosen.length} selected</p>
            <div className="flex flex-wrap gap-3">
              <Button icon={Check} loading={busy} onClick={() => review(chosen, { action: "approve" }, "approved")}>Approve selected</Button>
              <Button variant="danger" icon={X} disabled={busy} onClick={() => setRejectIds(chosen)}>Reject selected</Button>
            </div>
          </div>
        </Card>
      )}

      <DataState loading={loading} error={error} onRetry={reload} empty={groups.length === 0} emptyIcon={ClipboardCheck} emptyTitle="No pending attendance" emptyText="Entries that students submit for approval will appear here.">
        <div className="flex flex-col gap-5">
          {groups.map((g) => (
            <Card key={g.placementId} title={`${g.studentName || "Student"}${g.rollNumber ? ` (${g.rollNumber})` : ""}`} actions={<span className="text-caption text-muted">{g.entries.length} pending</span>}>
              <DataTable columns={columnsFor(g)} rows={g.entries} />
            </Card>
          ))}
        </div>
      </DataState>

      {addOpen && <MissedEntryModal placements={ongoing} onClose={() => setAddOpen(false)} onDone={() => { setAddOpen(false); reload(); }} />}
      <ConfirmDialog open={Boolean(rejectIds)} title="Reject attendance" danger needReason confirmLabel="Reject"
        message={rejectIds?.length > 1 ? `Reject ${rejectIds.length} entries with the same reason. The students will be notified.` : "The student will be notified with your reason."}
        onConfirm={confirmReject} onClose={() => setRejectIds(null)} />
    </div>
  );
}
