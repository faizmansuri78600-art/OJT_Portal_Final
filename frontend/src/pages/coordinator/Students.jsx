import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle } from "lucide-react";
import { Avatar, Button, Card, ConfirmDialog, DataTable, PageHeader, StatusBadge, Tabs, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { getErrorMessage, getErrorStatus } from "../../services/api.js";
import { decideStudent, listStudents } from "../../services/coordinatorService.js";
import { asItems, idOf } from "../../utils/data.js";

// OWNER: Noziya
// Route: /coordinator/students
// Data: GET /coordinator/students?verificationStatus=&page=&limit= -> { items: [{ id, name, email, rollNumber, department, year, hasResume, verificationStatus, rejectReason ... }], page, limit, total }
// Actions: PATCH /coordinator/students/:id/verify  { action: "Verify" } or { action: "Reject", reason }

const TABS = [
  { key: "Pending", label: "Pending" },
  { key: "Verified", label: "Verified" },
  { key: "Rejected", label: "Rejected" },
];

const EMPTY_TEXT = {
  Pending: "New student registrations waiting for verification will appear here.",
  Verified: "Students you verify will appear here.",
  Rejected: "Students you reject will appear here, with the reason you gave.",
};

export default function Students() {
  const toast = useToast();
  const pg = usePagination(10);
  // The Dashboard links here with ?tab=Verified. Anything that is not a real tab falls back to Pending.
  const [params] = useSearchParams();
  const [tab, setTab] = useState(() => (TABS.some((t) => t.key === params.get("tab")) ? params.get("tab") : "Pending"));
  const [action, setAction] = useState(null); // { type: "Verify" | "Reject", row }

  const { data, loading, error, reload } = useFetch(
    () => listStudents({ verificationStatus: tab, page: pg.page, limit: pg.limit }),
    [tab, pg.page]
  );
  const rows = asItems(data);

  const changeTab = (key) => {
    setTab(key);
    pg.setPage(1);
  };

  const confirm = async (reason) => {
    const { type, row } = action;
    try {
      await decideStudent(idOf(row), type === "Reject" ? { action: "Reject", reason } : { action: "Verify" });
      toast.success(type === "Verify" ? `${row.name} verified.` : `${row.name} rejected.`);
      setAction(null);
      // If the last row of a later page was just decided, step back one page instead of showing an empty page.
      if (rows.length === 1 && pg.page > 1) pg.setPage(pg.page - 1);
      else reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (getErrorStatus(err) === 409) {
        // Another coordinator already decided this student: close and refresh the list.
        setAction(null);
        reload();
      }
    }
  };

  const columns = [
    { key: "no", header: "#", render: (row) => (pg.page - 1) * pg.limit + rows.indexOf(row) + 1 },
    {
      key: "name",
      header: "Student Name",
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.name} size={36} />
          <div className="min-w-0">
            <p className="m-0 font-semibold text-heading">{row.name}</p>
            {row.email && <p className="m-0 text-caption text-muted">{row.email}</p>}
          </div>
        </div>
      ),
    },
    { key: "rollNumber", header: "Roll Number" },
    { key: "department", header: "Department" },
    { key: "year", header: "Year" },
    { key: "hasResume", header: "Resume", render: (row) => (row.hasResume ? "Yes" : "No") },
    { key: "verificationStatus", header: "Status", render: (row) => <StatusBadge status={row.verificationStatus} /> },
  ];

  if (tab === "Rejected") {
    columns.push({ key: "rejectReason", header: "Reason", render: (row) => row.rejectReason || "-" });
  }

  if (tab === "Pending") {
    columns.push({
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => setAction({ type: "Verify", row })}>Verify</Button>
          <Button size="sm" variant="danger" icon={XCircle} onClick={() => setAction({ type: "Reject", row })}>Reject</Button>
        </div>
      ),
    });
  }

  const rejecting = action?.type === "Reject";

  return (
    <>
      <PageHeader title="Students" subtitle="Manage student records, OJT applications, and placement status." />

      <Card>
        <Tabs tabs={TABS} active={tab} onChange={changeTab} />
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          error={error}
          onRetry={reload}
          page={data?.page}
          limit={data?.limit}
          total={data?.total}
          onPageChange={pg.setPage}
          emptyTitle={`No ${tab.toLowerCase()} students`}
          emptyText={EMPTY_TEXT[tab]}
        />
      </Card>

      <ConfirmDialog
        key={action ? `${action.type}-${idOf(action.row)}` : "closed"}
        open={Boolean(action)}
        title={rejecting ? "Reject student" : "Verify student"}
        message={
          action
            ? rejecting
              ? `Reject ${action.row.name}? The student is notified with the reason you enter.`
              : `Verify ${action.row.name}? They will be able to apply for OJT opportunities.`
            : ""
        }
        confirmLabel={rejecting ? "Reject Student" : "Verify Student"}
        danger={rejecting}
        needReason={rejecting}
        onConfirm={confirm}
        onClose={() => setAction(null)}
      />
    </>
  );
}
