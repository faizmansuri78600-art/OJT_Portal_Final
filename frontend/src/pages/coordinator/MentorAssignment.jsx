import { useState } from "react";
import { ArrowRightLeft, UserPlus } from "lucide-react";
import { Avatar, Button, Card, DataState, DataTable, Modal, PageHeader, ProgressBar, Select, StatusBadge, Textarea, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { getErrorMessage, getErrorStatus } from "../../services/api.js";
import { assignMentor, listMentors, listPendingAssignments, listTracking, reassignMentor } from "../../services/coordinatorService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly, formatTimestampIST } from "../../utils/formatDate.js";

// OWNER: Noziya
// Route: /coordinator/mentors
// Data:
//   GET /coordinator/pending-assignments -> { items: [{ applicationId, student, company, opportunity, appliedOn, reviewedOn }], page, limit, total }
//   GET /coordinator/mentors             -> { mentorLimit, items: [{ id, name, email, department, designation, activeLoad, mentorLimit, availableSlots, canAssign }] }
//   GET /coordinator/ojt                 -> current placements { items: [{ id, status, student, company, mentor, startDate ... }] } (needed for the placement id used by Reassign)
// Actions: POST /coordinator/mentor-assignments { applicationId, facultyId } | PATCH /coordinator/mentor-assignments/:ojtId { facultyId, reason }

const REASSIGNABLE = ["Assigned", "Ongoing"];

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

// One form for Assign (mentor only) and Reassign (mentor + reason). Full mentors are disabled in the list;
// the server still has the last word, and its message (for example "mentor already has the maximum...") is shown in the form.
function MentorModal({ title, intro, mentors, currentMentorId, needReason, submitLabel, onSubmit, onClose }) {
  const [facultyId, setFacultyId] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next = {};
    if (!facultyId) next.facultyId = "Choose a mentor.";
    if (needReason && reason.trim().length < 3) next.reason = "Please enter a reason (at least 3 characters).";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await onSubmit({ facultyId, reason: reason.trim() });
    } catch (err) {
      setErrors({ form: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={busy} onClick={submit}>{submitLabel}</Button>
        </>
      }
    >
      {intro && <p className="mt-0 text-sm text-body">{intro}</p>}
      <Select label="Mentor" required value={facultyId} onChange={(e) => setFacultyId(e.target.value)} placeholder="Select a mentor" error={errors.facultyId}>
        {mentors.map((m) => {
          const current = m.id === currentMentorId;
          const suffix = current ? " - current mentor" : !m.canAssign ? " - full" : "";
          return (
            <option key={m.id} value={m.id} disabled={!m.canAssign || current}>
              {`${m.name} (${m.activeLoad} / ${m.mentorLimit})${suffix}`}
            </option>
          );
        })}
      </Select>
      {needReason && <Textarea label="Reason for the change" required value={reason} onChange={(e) => setReason(e.target.value)} error={errors.reason} />}
      {errors.form && <p className="error-text" role="alert">{errors.form}</p>}
    </Modal>
  );
}

export default function MentorAssignment() {
  const toast = useToast();
  const pendingPg = usePagination(5);
  const placementPg = usePagination(5);
  const [assign, setAssign] = useState(null); // pending-assignment row
  const [reassign, setReassign] = useState(null); // placement row

  const pending = useFetch(() => listPendingAssignments({ page: pendingPg.page, limit: pendingPg.limit }), [pendingPg.page]);
  const mentors = useFetch(() => listMentors(), []);
  const placements = useFetch(() => listTracking({ page: placementPg.page, limit: placementPg.limit }), [placementPg.page]);

  const pendingRows = asItems(pending.data);
  const placementRows = asItems(placements.data);
  const mentorRows = asItems(mentors.data);

  const refreshAll = () => {
    // If the last row of a later page was just assigned, step back one page instead of showing an empty page.
    if (pendingRows.length === 1 && pendingPg.page > 1) pendingPg.setPage(pendingPg.page - 1);
    else pending.reload();
    mentors.reload();
    placements.reload();
  };

  const doAssign = async ({ facultyId }) => {
    try {
      await assignMentor({ applicationId: assign.applicationId, facultyId });
    } catch (err) {
      // Mentor became full or the student was already assigned: refresh so the screen shows the real numbers, then show the message in the form.
      if (getErrorStatus(err) === 409) refreshAll();
      throw err;
    }
    toast.success(`Mentor assigned to ${assign.student?.name ?? "the student"}.`);
    setAssign(null);
    refreshAll();
  };

  const doReassign = async ({ facultyId, reason }) => {
    try {
      await reassignMentor(idOf(reassign), { facultyId, reason });
    } catch (err) {
      if (getErrorStatus(err) === 409) {
        mentors.reload();
        placements.reload();
      }
      throw err;
    }
    toast.success(`Mentor changed for ${reassign.student?.name ?? "the student"}.`);
    setReassign(null);
    mentors.reload();
    placements.reload();
  };

  const pendingColumns = [
    { key: "no", header: "#", render: (row) => (pendingPg.page - 1) * pendingPg.limit + pendingRows.indexOf(row) + 1 },
    {
      key: "student",
      header: "Student",
      render: (row) => <Person name={row.student?.name} caption={[row.student?.rollNumber, row.student?.department].filter(Boolean).join(" - ")} />,
    },
    { key: "company", header: "Company", render: (row) => row.company?.companyName || "-" },
    {
      key: "opportunity",
      header: "Opportunity",
      render: (row) => (
        <div className="min-w-0">
          <p className="m-0 font-semibold text-heading">{row.opportunity?.title || "-"}</p>
          {row.opportunity?.duration && <p className="m-0 text-caption text-muted">{row.opportunity.duration}</p>}
        </div>
      ),
    },
    { key: "reviewedOn", header: "Offer Accepted", render: (row) => formatTimestampIST(row.reviewedOn) },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <Button size="sm" variant="secondary" icon={UserPlus} onClick={() => setAssign(row)}>Assign</Button>
      ),
    },
  ];

  const placementColumns = [
    { key: "no", header: "#", render: (row) => (placementPg.page - 1) * placementPg.limit + placementRows.indexOf(row) + 1 },
    {
      key: "student",
      header: "Student",
      render: (row) => <Person name={row.student?.name} caption={[row.student?.rollNumber, row.student?.department].filter(Boolean).join(" - ")} />,
    },
    { key: "company", header: "Company", render: (row) => row.company?.companyName || "-" },
    { key: "mentor", header: "Assigned Mentor", render: (row) => (row.mentor?.name ? <Person name={row.mentor.name} /> : "-") },
    { key: "startDate", header: "Start Date", render: (row) => formatDateOnly(row.startDate) },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) =>
        REASSIGNABLE.includes(row.status) ? (
          <Button size="sm" variant="secondary" icon={ArrowRightLeft} onClick={() => setReassign(row)}>Reassign</Button>
        ) : (
          "-"
        ),
    },
  ];

  return (
    <>
      <PageHeader title="Mentor Assignment" subtitle="Assign mentors to students and manage assignment records." />

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card title="Waiting for a mentor">
            <DataTable
              columns={pendingColumns}
              rows={pendingRows}
              loading={pending.loading}
              error={pending.error}
              onRetry={pending.reload}
              page={pending.data?.page}
              limit={pending.data?.limit}
              total={pending.data?.total}
              onPageChange={pendingPg.setPage}
              emptyTitle="No students waiting"
              emptyText="Students whose offer is accepted and who have no mentor yet will appear here."
            />
          </Card>
        </div>

        <Card title="Mentors">
          <DataState
            loading={mentors.loading}
            error={mentors.error}
            onRetry={mentors.reload}
            empty={mentorRows.length === 0}
            emptyTitle="No active mentors"
            emptyText="Mentors with an active account appear here with their current load."
          >
            <ul className="m-0 flex max-h-[30rem] list-none flex-col gap-4 overflow-y-auto p-0">
              {mentorRows.map((m) => (
                <li key={idOf(m)}>
                  <ProgressBar label={m.name} value={m.activeLoad} max={m.mentorLimit} />
                  <p className="m-0 mt-1 text-caption text-muted">
                    {[m.designation, m.department].filter(Boolean).join(" - ")}
                    {!m.canAssign && <span className="font-semibold text-danger-text"> - no free slots</span>}
                  </p>
                </li>
              ))}
            </ul>
          </DataState>
        </Card>
      </div>

      <div className="mt-5">
        <Card title="Current assignments">
          <DataTable
            columns={placementColumns}
            rows={placementRows}
            loading={placements.loading}
            error={placements.error}
            onRetry={placements.reload}
            page={placements.data?.page}
            limit={placements.data?.limit}
            total={placements.data?.total}
            onPageChange={placementPg.setPage}
            emptyTitle="No assignments yet"
            emptyText="Placements appear here after you assign a mentor to a student."
          />
        </Card>
      </div>

      {assign && (
        <MentorModal
          key={assign.applicationId}
          title="Assign mentor"
          intro={`Assign a mentor to ${assign.student?.name ?? "this student"}${assign.company?.companyName ? ` for ${assign.company.companyName}` : ""}.`}
          mentors={mentorRows}
          submitLabel="Assign Mentor"
          onSubmit={doAssign}
          onClose={() => setAssign(null)}
        />
      )}

      {reassign && (
        <MentorModal
          key={idOf(reassign)}
          title="Reassign mentor"
          intro={`${reassign.student?.name ?? "This student"} is currently with ${reassign.mentor?.name ?? "no mentor"}. Choose the new mentor and say why.`}
          mentors={mentorRows}
          currentMentorId={reassign.mentor?.id}
          needReason
          submitLabel="Reassign Mentor"
          onSubmit={doReassign}
          onClose={() => setReassign(null)}
        />
      )}
    </>
  );
}
