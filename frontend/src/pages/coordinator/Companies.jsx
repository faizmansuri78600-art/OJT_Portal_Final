import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Ban, CheckCircle2, Eye, FileText, XCircle } from "lucide-react";
import { Avatar, Button, ConfirmDialog, DataTable, IconButton, Modal, PageHeader, Card, StatusBadge, Tabs, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { getErrorMessage, getErrorStatus } from "../../services/api.js";
import { decideCompany, listCompanies } from "../../services/coordinatorService.js";
import { openByApiPath } from "../../services/fileService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatTimestampIST } from "../../utils/formatDate.js";

// OWNER: Noziya
// Route: /coordinator/companies
// Data: GET /coordinator/companies?approvalStatus=&page=&limit= -> { items: [{ id, companyName, city, state, website, description, approvalStatus, isVerified, rejectReason, approvedOn, proofLink, logoLink, contacts: [{ id, name, designation, email }] }], page, limit, total }
// Actions: PATCH /coordinator/companies/:id/decision  { decision: "Approve" } | { decision: "Reject" | "Suspend", reason }

const TABS = [
  { key: "Pending", label: "Pending" },
  { key: "Approved", label: "Approved" },
  { key: "Rejected", label: "Rejected" },
  { key: "Suspended", label: "Suspended" },
];

const EMPTY_TEXT = {
  Pending: "New company registrations waiting for approval will appear here.",
  Approved: "Companies you approve will appear here.",
  Rejected: "Companies you reject will appear here, with the reason you gave.",
  Suspended: "Companies you suspend will appear here. You can approve them again later.",
};

const DONE_WORD = { Approve: "approved", Reject: "rejected", Suspend: "suspended" };

const placeOf = (row) => [row.city, row.state].filter(Boolean).join(", ") || "-";
const isWebLink = (value) => /^https?:\/\//i.test(String(value || ""));

function DetailRow({ label, children }) {
  return (
    <div>
      <dt className="text-caption font-semibold text-muted">{label}</dt>
      <dd className="m-0 mt-0.5 text-sm text-body">{children}</dd>
    </div>
  );
}

export default function Companies() {
  const toast = useToast();
  const pg = usePagination(10);
  // The Dashboard links here with ?tab=Approved. Anything that is not a real tab falls back to Pending.
  const [params] = useSearchParams();
  const [tab, setTab] = useState(() => (TABS.some((t) => t.key === params.get("tab")) ? params.get("tab") : "Pending"));
  const [action, setAction] = useState(null); // { decision: "Approve" | "Reject" | "Suspend", row }
  const [detail, setDetail] = useState(null); // company row shown in the details modal

  const { data, loading, error, reload } = useFetch(
    () => listCompanies({ approvalStatus: tab, page: pg.page, limit: pg.limit }),
    [tab, pg.page]
  );
  const rows = asItems(data);

  const changeTab = (key) => {
    setTab(key);
    pg.setPage(1);
  };

  const openProof = async (row) => {
    try {
      await openByApiPath(row.proofLink);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not open the proof document."));
    }
  };

  const confirm = async (reason) => {
    const { decision, row } = action;
    try {
      // Approve must not send a reason (the API rejects it).
      await decideCompany(idOf(row), decision === "Approve" ? { decision } : { decision, reason });
      toast.success(`${row.companyName} ${DONE_WORD[decision]}.`);
      setAction(null);
      // If the last row of a later page was just decided, step back one page instead of showing an empty page.
      if (rows.length === 1 && pg.page > 1) pg.setPage(pg.page - 1);
      else reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (getErrorStatus(err) === 409) {
        // Already processed by another coordinator: close and refresh the list.
        setAction(null);
        reload();
      }
    }
  };

  const columns = [
    { key: "no", header: "#", render: (row) => (pg.page - 1) * pg.limit + rows.indexOf(row) + 1 },
    {
      key: "companyName",
      header: "Company Name",
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.companyName} size={36} />
          <p className="m-0 font-semibold text-heading">{row.companyName}</p>
        </div>
      ),
    },
    { key: "place", header: "Location", render: placeOf },
    {
      key: "contact",
      header: "Contact",
      render: (row) => {
        const first = row.contacts?.[0];
        if (!first) return "-";
        const more = row.contacts.length - 1;
        return (
          <div className="min-w-0">
            <p className="m-0 font-semibold text-heading">{first.name}</p>
            {first.email && <p className="m-0 break-all text-caption text-muted">{first.email}</p>}
            {more > 0 && <p className="m-0 text-caption text-muted">+{more} more</p>}
          </div>
        );
      },
    },
    { key: "approvalStatus", header: "Status", render: (row) => <StatusBadge status={row.approvalStatus} /> },
  ];

  if (tab === "Rejected") {
    columns.push({ key: "rejectReason", header: "Reason", render: (row) => row.rejectReason || "-" });
  }

  columns.push({
    key: "actions",
    header: "Actions",
    align: "right",
    className: "whitespace-nowrap",
    render: (row) => (
      <div className="flex items-center justify-end gap-2">
        <IconButton icon={Eye} label={`View details of ${row.companyName}`} onClick={() => setDetail(row)} />
        {row.proofLink && <IconButton icon={FileText} label={`Open proof document of ${row.companyName}`} onClick={() => openProof(row)} />}
        {row.approvalStatus === "Pending" && (
          <>
            <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => setAction({ decision: "Approve", row })}>Approve</Button>
            <Button size="sm" variant="danger" icon={XCircle} onClick={() => setAction({ decision: "Reject", row })}>Reject</Button>
          </>
        )}
        {row.approvalStatus === "Approved" && (
          <Button size="sm" variant="danger" icon={Ban} onClick={() => setAction({ decision: "Suspend", row })}>Suspend</Button>
        )}
        {row.approvalStatus === "Suspended" && (
          <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => setAction({ decision: "Approve", row })}>Reactivate</Button>
        )}
      </div>
    ),
  });

  const needReason = action?.decision === "Reject" || action?.decision === "Suspend";
  const reactivating = action?.decision === "Approve" && action?.row?.approvalStatus === "Suspended";

  let dialogTitle = "Approve company";
  let dialogMessage = "";
  let dialogConfirm = "Approve Company";
  if (action) {
    const name = action.row.companyName;
    if (action.decision === "Reject") {
      dialogTitle = "Reject company";
      dialogMessage = `Reject ${name}? The company is notified with the reason you enter.`;
      dialogConfirm = "Reject Company";
    } else if (action.decision === "Suspend") {
      dialogTitle = "Suspend company";
      dialogMessage = `Suspend ${name}? The company is notified and cannot post new opportunities until you reactivate it.`;
      dialogConfirm = "Suspend Company";
    } else if (reactivating) {
      dialogTitle = "Reactivate company";
      dialogMessage = `Reactivate ${name}? They will be able to post OJT opportunities again.`;
      dialogConfirm = "Reactivate Company";
    } else {
      dialogMessage = `Approve ${name}? They will be able to post OJT opportunities.`;
    }
  }

  return (
    <>
      <PageHeader title="Companies" subtitle="Manage partner companies, contacts, and OJT placement opportunities." />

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
          emptyTitle={`No ${tab.toLowerCase()} companies`}
          emptyText={EMPTY_TEXT[tab]}
        />
      </Card>

      <ConfirmDialog
        key={action ? `${action.decision}-${idOf(action.row)}` : "closed"}
        open={Boolean(action)}
        title={dialogTitle}
        message={dialogMessage}
        confirmLabel={dialogConfirm}
        danger={needReason}
        needReason={needReason}
        onConfirm={confirm}
        onClose={() => setAction(null)}
      />

      <Modal
        open={Boolean(detail)}
        title={detail ? detail.companyName : "Company"}
        onClose={() => setDetail(null)}
        wide
        footer={<Button variant="secondary" onClick={() => setDetail(null)}>Close</Button>}
      >
        {detail && (
          <dl className="m-0 grid gap-4 sm:grid-cols-2">
            <DetailRow label="Status"><StatusBadge status={detail.approvalStatus} /></DetailRow>
            <DetailRow label="Location">{placeOf(detail)}</DetailRow>
            <DetailRow label="Website">
              {detail.website
                ? isWebLink(detail.website)
                  ? <a href={detail.website} target="_blank" rel="noopener noreferrer" className="break-all text-link">{detail.website}</a>
                  : detail.website
                : "-"}
            </DetailRow>
            <DetailRow label="Approved on">{detail.approvedOn ? formatTimestampIST(detail.approvedOn) : "-"}</DetailRow>
            {detail.rejectReason && <DetailRow label="Rejection reason">{detail.rejectReason}</DetailRow>}
            <div className="sm:col-span-2">
              <DetailRow label="About the company"><span className="whitespace-pre-line">{detail.description || "-"}</span></DetailRow>
            </div>
            <div className="sm:col-span-2">
              <DetailRow label="Contacts">
                {detail.contacts?.length ? (
                  <ul className="m-0 list-none p-0">
                    {detail.contacts.map((c) => (
                      <li key={idOf(c) ?? c.email} className="py-1">
                        <span className="font-semibold text-heading">{c.name}</span>
                        {c.designation ? `, ${c.designation}` : ""}
                        {c.email ? <span className="block text-muted">{c.email}</span> : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  "-"
                )}
              </DetailRow>
            </div>
            {detail.proofLink && (
              <div className="sm:col-span-2">
                <Button size="sm" variant="secondary" icon={FileText} onClick={() => openProof(detail)}>View proof document</Button>
              </div>
            )}
          </dl>
        )}
      </Modal>
    </>
  );
}
