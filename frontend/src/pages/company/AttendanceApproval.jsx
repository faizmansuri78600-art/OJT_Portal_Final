import { Fragment, useMemo, useState } from "react";
import { Check, ChevronDown, ChevronRight, ClipboardCheck, Clock, Info, Minus, Plus, X } from "lucide-react";
import { Button, Card, ConfirmDialog, DataState, Input, Modal, PageHeader, SearchInput, Select, StatusBadge, Textarea, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly, todayIST } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/attendance | Reference: attendance.jpeg
// API (same calls as before):
//   GET   /company/attendance?limit&approvalStatus&from&to -> { groups:[{ placementId, studentId, studentName, rollNumber, entries:[...] }], count }
//         entry = { _id, assignedOjtId, date, status, hoursLogged, taskNote, approvalStatus }
//   PATCH /company/attendance/:id    { action:"approve" } | { action:"reject", reason }  (reason 3 to 300 characters)
//   POST  /company/attendance        { ojtId, date, status, hoursLogged, taskNote }      (ojtId = placement id)
//   GET   /company/ojt?status=Ongoing -> students for the Add Missed Entry form and the opportunity filter
// Bulk approve / reject loops over the selected ids with Promise.allSettled (there is no bulk endpoint).
// Filters: search and opportunity run in the browser; "Pending Only" and "All Dates" use the query params the API already supports.

const APPROVAL_OPTIONS = [{ value: "Pending", label: "Pending Only" }, { value: "Approved", label: "Approved Only" }, { value: "Rejected", label: "Rejected Only" }];
const DATE_OPTIONS = [{ value: "today", label: "Today" }, { value: "week", label: "Last 7 Days" }, { value: "month", label: "This Month" }];
const STATUS_ICON = { Present: Check, "Half Day": Minus, Absent: X };

const addDays = (iso, n) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function dateRange(key) {
  const t = todayIST();
  if (key === "today") return { from: t, to: t };
  if (key === "week") return { from: addDays(t, -6), to: t };
  if (key === "month") return { from: `${t.slice(0, 8)}01`, to: t };
  return {};
}

function AttendanceBadge({ status }) {
  const Icon = STATUS_ICON[status];
  return <StatusBadge status={status} label={<>{Icon && <Icon size={12} aria-hidden="true" />}{status}</>} />;
}

function MissedEntryModal({ placements, onClose, onDone }) {
  const toast = useToast();
  const [form, setForm] = useState({ ojtId: "", date: todayIST(), status: "Present", hoursLogged: "8", taskNote: "Missed entry (manual addition)." });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const absent = form.status === "Absent";

  const submit = async () => {
    const e = {};
    if (!form.ojtId) e.ojtId = "Select a student.";
    if (!form.date) e.date = "Select the date.";
    else if (form.date > todayIST()) e.date = "The date cannot be in the future.";
    const hours = absent ? 0 : Number(form.hoursLogged);
    if (!absent && (form.hoursLogged === "" || Number.isNaN(hours) || hours < 0 || hours > 24 || (hours * 2) % 1 !== 0)) e.hoursLogged = "Enter hours from 0 to 24 in steps of 0.5.";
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
    <Modal open title="Add Missed Attendance" onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button loading={saving} onClick={submit}>Save</Button></>}>
      <p className="mt-0 text-sm text-body">Manually add an attendance entry for a student.</p>
      <Select label="Student" required value={form.ojtId} onChange={set("ojtId")} error={errors.ojtId} placeholder="Select student"
        options={placements.map((p) => ({ value: idOf(p), label: `${p.student?.name || "-"}${p.student?.rollNumber ? ` (${p.student.rollNumber})` : ""}` }))} />
      <Input label="Date" required type="date" max={todayIST()} value={form.date} onChange={set("date")} error={errors.date} />
      <div className="mb-4">
        <span className="label">Status <span className="text-danger-text">*</span></span>
        <div className="flex flex-wrap gap-6" role="radiogroup" aria-label="Status">
          {["Present", "Absent"].map((s) => (
            <label key={s} className="inline-flex cursor-pointer items-center gap-2 text-sm text-heading">
              <input type="radio" name="missed-status" className="h-4 w-4 accent-brand-500" checked={form.status === s} onChange={() => setForm((f) => ({ ...f, status: s, hoursLogged: s === "Absent" ? "0" : (f.hoursLogged === "0" ? "8" : f.hoursLogged) }))} />
              {s}
            </label>
          ))}
        </div>
      </div>
      <Input label="Hours" required type="number" min={0} max={24} step={0.5} value={absent ? "0" : form.hoursLogged} disabled={absent} onChange={set("hoursLogged")} error={errors.hoursLogged} />
      <Textarea label="Remark" required rows={3} maxLength={300} value={form.taskNote} onChange={set("taskNote")} error={errors.taskNote} />
    </Modal>
  );
}

export default function AttendanceApproval() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [oppFilter, setOppFilter] = useState("");
  const [dateKey, setDateKey] = useState("");
  const [approval, setApproval] = useState("Pending");
  const [selected, setSelected] = useState(() => new Set());
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [rejectIds, setRejectIds] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const placements = useFetch(() => companyService.listPlacements({ status: "Ongoing", page: 1, limit: 100 }), []);
  const range = dateRange(dateKey);
  const { data, loading, error, reload } = useFetch(
    () => companyService.listPendingAttendance({ limit: 200, approvalStatus: approval, ...range }),
    [approval, dateKey]
  );

  const ongoing = asItems(placements.data);
  const oppByPlacement = useMemo(() => new Map(ongoing.map((p) => [idOf(p), p.opportunity?.title || ""])), [ongoing]);
  const oppOptions = useMemo(() => [...new Set([...oppByPlacement.values()].filter(Boolean))].map((t) => ({ value: t, label: t })), [oppByPlacement]);

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.groups ?? []).filter((g) => (
      (!q || String(g.studentName || "").toLowerCase().includes(q) || String(g.rollNumber || "").toLowerCase().includes(q) || String(g.studentId || "").toLowerCase().includes(q))
      && (!oppFilter || oppByPlacement.get(g.placementId) === oppFilter)
    ));
  }, [data, search, oppFilter, oppByPlacement]);

  const total = groups.reduce((n, g) => n + g.entries.length, 0);
  const pendingIds = useMemo(() => groups.flatMap((g) => g.entries.filter((e) => e.approvalStatus === "Pending").map((e) => idOf(e))), [groups]);
  const chosen = pendingIds.filter((id) => selected.has(id));
  const allChosen = pendingIds.length > 0 && chosen.length === pendingIds.length;
  const heading = APPROVAL_OPTIONS.find((o) => o.value === approval)?.label.replace(" Only", "");

  const toggle = (id) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setSelected(allChosen ? new Set() : new Set(pendingIds));
  const toggleCollapse = (key) => setCollapsed((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n; });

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

  return (
    <div>
      <PageHeader title="Attendance Approval" subtitle="Review and approve student attendance." />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search student name or ID..." label="Search students" />
        <Select fieldClassName="mb-0 w-52" aria-label="Filter by opportunity" value={oppFilter} placeholder="All Opportunities" options={oppOptions} disabled={!oppOptions.length}
          onChange={(e) => setOppFilter(e.target.value)} />
        <Select fieldClassName="mb-0 w-44" aria-label="Filter by date" value={dateKey} placeholder="All Dates" options={DATE_OPTIONS}
          onChange={(e) => { setDateKey(e.target.value); setSelected(new Set()); }} />
        <Select fieldClassName="mb-0 w-44" aria-label="Filter by approval status" value={approval} options={APPROVAL_OPTIONS}
          onChange={(e) => { setApproval(e.target.value); setSelected(new Set()); }} />
        <Button className="ml-auto" variant="secondary" icon={Plus} disabled={!ongoing.length} title={ongoing.length ? undefined : "No ongoing students yet"} onClick={() => setAddOpen(true)}>Add Missed Entry</Button>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-line bg-tint-blue-bg px-5 py-3 text-sm text-body">
          <Info size={18} className="flex-none text-link" aria-hidden="true" />
          <span><span className="font-bold text-heading">{heading} Entries ({loading || error ? "-" : total})</span> &nbsp;Attendance records submitted by students, awaiting your approval.</span>
        </div>

        <DataState loading={loading} error={error} onRetry={reload} empty={groups.length === 0} emptyIcon={ClipboardCheck} emptyTitle={`No ${heading.toLowerCase()} attendance`} emptyText="Entries that match your search and filters will appear here.">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th className="w-10"><input type="checkbox" className="h-4 w-4 accent-brand-500" aria-label="Select all pending entries" checked={allChosen} disabled={!pendingIds.length} onChange={toggleAll} /></th>
                  <th>Student</th><th>Date</th><th>Attendance Status</th><th>Hours Logged</th><th>Task Note</th><th>Approval Status</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => {
                  const key = g.placementId;
                  const isClosed = collapsed.has(key);
                  const pendingCount = g.entries.filter((e) => e.approvalStatus === "Pending").length;
                  return (
                    <Fragment key={key}>
                      <tr>
                        <td colSpan={8} className="!bg-surface-alt">
                          <button type="button" onClick={() => toggleCollapse(key)} aria-expanded={!isClosed} className="flex items-center gap-2 border-0 bg-transparent p-0 text-left text-sm text-heading">
                            {isClosed ? <ChevronRight size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
                            <span className="font-bold">{g.studentName || "Student"}</span>
                            {g.rollNumber && <span className="text-body">({g.rollNumber})</span>}
                            {pendingCount > 0 && <span className="rounded-pill bg-tint-blue-chip px-2.5 py-0.5 text-caption font-semibold text-tint-blue-icon">{pendingCount} Pending</span>}
                          </button>
                        </td>
                      </tr>
                      {!isClosed && g.entries.map((e) => {
                        const id = idOf(e);
                        const isPending = e.approvalStatus === "Pending";
                        return (
                          <tr key={id}>
                            <td>{isPending && <input type="checkbox" className="h-4 w-4 accent-brand-500" aria-label={`Select entry of ${formatDateOnly(e.date)}`} checked={selected.has(id)} onChange={() => toggle(id)} />}</td>
                            <td className="whitespace-nowrap">{g.studentName || "-"}</td>
                            <td className="whitespace-nowrap">{formatDateOnly(e.date)}</td>
                            <td><AttendanceBadge status={e.status} /></td>
                            <td className="whitespace-nowrap">{e.status === "Absent" && !e.hoursLogged ? "\u2014" : `${Number(e.hoursLogged ?? 0).toFixed(1)} hrs`}</td>
                            <td className="min-w-[180px]">{e.taskNote || "\u2014"}</td>
                            <td><StatusBadge status={e.approvalStatus} label={<>{isPending && <Clock size={12} aria-hidden="true" />}{e.approvalStatus}</>} /></td>
                            <td>
                              {isPending ? (
                                <div className="flex items-center gap-2">
                                  <Button size="sm" variant="secondary" icon={Check} disabled={busy} className="border-success-dot/40 bg-success-bg text-success-text hover:bg-success-bg" onClick={() => review([id], { action: "approve" }, "approved")}>Approve</Button>
                                  <Button size="sm" variant="secondary" icon={X} disabled={busy} className="border-danger-dot/40 bg-danger-bg text-danger-text hover:bg-danger-bg" onClick={() => setRejectIds([id])}>Reject</Button>
                                </div>
                              ) : "\u2014"}
                            </td>
                          </tr>
                        );
                      })}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DataState>

        <div className="flex flex-wrap items-center gap-4 border-t border-line px-5 py-4">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-heading">
            <input type="checkbox" className="h-4 w-4 accent-brand-500" checked={allChosen} disabled={!pendingIds.length} onChange={toggleAll} aria-label="Select all pending entries" />
            {chosen.length} {chosen.length === 1 ? "entry" : "entries"} selected
          </label>
          <Button icon={Check} loading={busy} disabled={!chosen.length} className="bg-success-text text-primary-fg hover:bg-success-text" onClick={() => review(chosen, { action: "approve" }, "approved")}>Approve Selected</Button>
          <Button variant="secondary" icon={X} disabled={!chosen.length || busy} className="border-danger-dot/40 bg-danger-bg text-danger-text hover:bg-danger-bg" onClick={() => setRejectIds(chosen)}>Reject Selected</Button>
          <span className="inline-flex items-center gap-2 text-caption text-muted"><Info size={14} aria-hidden="true" />A reason is required when rejecting an attendance entry.</span>
        </div>
      </Card>

      {addOpen && <MissedEntryModal placements={ongoing} onClose={() => setAddOpen(false)} onDone={() => { setAddOpen(false); reload(); }} />}
      <ConfirmDialog open={Boolean(rejectIds)} title="Reject attendance" danger needReason confirmLabel="Reject"
        message={rejectIds?.length > 1 ? `Reject ${rejectIds.length} entries with the same reason. The students will be notified.` : "The student will be notified with your reason."}
        onConfirm={confirmReject} onClose={() => setRejectIds(null)} />
    </div>
  );
}