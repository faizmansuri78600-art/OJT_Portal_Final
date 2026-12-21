
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye } from "lucide-react";

import {
  Button,
  Card,
  DataTable,
  FilterBar,
  PageHeader,
  Select,
} from "../../components/common";

import { APPLICATION_STATUS_OPTIONS } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import { buildPath, PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { saveBlob } from "../../services/fileService.js";
import { cn } from "../../utils/cn.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/applications
// Existing backend API and functionality retained.

const STATUS_STYLES = {
  applied: "bg-tint-blue-chip text-tint-blue-icon",
  "offer accepted": "bg-tint-green-chip text-tint-green-icon",
  rejected: "bg-tint-pink-chip text-tint-pink-icon",
  withdrawn: "bg-surface-alt text-muted",
};

export default function Applications() {
  const navigate = useNavigate();

  const pg = usePagination(10);

  const [opportunityId, setOpportunityId] = useState("");
// OWNER: Hafsa | Route: /company/applications (optional ?opportunityId=...) | Reference: applications.jpeg
// API (same calls as before):
//   GET   /company/applications?page&limit(max 100) -> { items, page, limit, total }
//         item = application { _id, status, appliedOn, ... } + student{name,rollNumber,department,...} + opportunity{_id,title,...}
//   GET   /company/opportunities?limit=100          -> options of the opportunity filter
//   PATCH /company/applications/:id/status          { status, reason? }  (changeApplicationStatus)
// All applications are loaded once (100 per request) so the cards, the search, the filters and "Showing 1-5 of N" agree.
// Status words in the design: Applied = Pending, Under Review = Shortlisted. Selected card = Selected + Offer Accepted.
// Quick actions in the table: check = Applied -> Under Review (Shortlist) and Under Review -> Selected; cross = Reject (reason needed).

const PAGE_SIZE = 5;
const STATUS_LABEL = { Applied: "Pending", "Under Review": "Shortlisted" };
const STATUS_OPTIONS = APPLICATION_STATUS_OPTIONS.map((s) => ({ value: s, label: STATUS_LABEL[s] || s }));
const STATUS_VIEW = {
  Applied: { status: "Pending", label: "Pending", Icon: Clock },
  "Under Review": { status: "Approved", label: "Shortlisted", Icon: Check },
  Selected: { status: "Selected", label: "Selected", Icon: Users },
};

async function loadAll() {
  const first = await companyService.listApplications({ page: 1, limit: 100 });
  let items = asItems(first);
  const total = first?.total ?? items.length;
  for (let page = 2; items.length < total && page <= 20; page += 1) {
    const more = asItems(await companyService.listApplications({ page, limit: 100 }));
    if (!more.length) break;
    items = items.concat(more);
  }
  return items;
}

// 1 2 3 ... 29
function pageList(current, pages) {
  if (pages <= 6) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = [...new Set([1, 2, 3, pages, current - 1, current, current + 1].filter((n) => n >= 1 && n <= pages))].sort((a, b) => a - b);
  const out = [];
  keep.forEach((n, i) => { if (i && n - keep[i - 1] > 1) out.push(`gap-${n}`); out.push(n); });
  return out;
}

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

function ApplicationBadge({ status }) {
  const v = STATUS_VIEW[status] || { status, label: status, Icon: null };
  const Icon = v.Icon;
  return <StatusBadge status={v.status} label={<>{Icon && <Icon size={12} aria-hidden="true" />}{v.label}</>} />;
}

export default function Applications() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams(); // /company/applications?opportunityId=... (eye button on Manage Opportunities)
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [opportunityId, setOpportunityId] = useState(params.get("opportunityId") || "");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [action, setAction] = useState(null); // { type: "select" | "reject", row }
  const [busyId, setBusyId] = useState(null);

  // Opportunity filter options from backend
  const opps = useFetch(
    () =>
      companyService.listMyOpportunities({
        page: 1,
        limit: 100,
      }),
    []
  );

  const oppOptions = asItems(opps.data).map((o) => ({
    value: idOf(o),
    label: o.title,
  }));

  // Applications from existing backend
  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(
    () =>
      companyService.listApplications({
        ...(opportunityId && { opportunityId }),
        ...(status && { status }),
        page: pg.page,
        limit: pg.limit,
      }),
    [opportunityId, status, pg.page]
  );
  const opps = useFetch(() => companyService.listMyOpportunities({ page: 1, limit: 100 }), []);
  const oppOptions = asItems(opps.data).map((o) => ({ value: idOf(o), label: o.title }));
  const { data, loading, error, reload } = useFetch(loadAll, []);

  const all = data || [];
  const count = (...names) => all.filter((r) => names.includes(r.status)).length;
  const ready = !loading && !error;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((r) => (
      (!q || [r.student?.name, r.student?.rollNumber, r.opportunity?.title].some((v) => String(v || "").toLowerCase().includes(q)))
      && (!opportunityId || r.opportunity?._id === opportunityId)
      && (!status || r.status === status)
    ));
  }, [all, search, opportunityId, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const from = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(from, from + PAGE_SIZE).map((r, i) => ({ ...r, _no: from + i + 1 }));
  const firstShown = filtered.length ? from + 1 : 0;
  const lastShown = from + rows.length;

  const applySearch = (e) => { e?.preventDefault(); setSearch(typed); setPage(1); };

  const move = async (row, body, okMessage) => {
    setBusyId(idOf(row));
    try {
      await companyService.changeApplicationStatus(idOf(row), body);
      toast.success(okMessage);
      await reload();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const shortlistOrSelect = (row) => (row.status === "Applied"
    ? move(row, { status: "Under Review" }, "Moved to Shortlisted (Under Review)")
    : setAction({ type: "select", row }));

  const confirmSelect = async () => {
    await move(action.row, { status: "Selected" }, "Student selected. The offer has been sent.");
    setAction(null);
  };

  const confirmReject = async (reason) => {
    if (reason.length > 500) return toast.error("Reason can be at most 500 characters.");
    if (await move(action.row, { status: "Rejected", reason }, "Application rejected")) setAction(null);
    return undefined;
  };

  const exportList = () => {
    const head = ["Student", "Roll No", "Program", "Opportunity", "Applied On", "Status"];
    const lines = filtered.map((r) => [r.student?.name, r.student?.rollNumber, r.student?.department, r.opportunity?.title, r.appliedOn, STATUS_LABEL[r.status] || r.status].map(csvCell).join(","));
    saveBlob(new Blob([[head.map(csvCell).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" }), "applications.csv");
  };

  // Table columns
  const columns = [
    {
      key: "student",
      header: "Student",
      render: (r) => (
        <div className="min-w-[130px]">
          <p className="m-0 font-semibold text-heading">
            {r.student?.name || "-"}
          </p>
          <p className="m-0 text-xs text-muted">
            {r.student?.rollNumber || ""}
          </p>
        </div>
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (r) => (
        <span className="text-body">
          {r.student?.department || "-"}
        </span>
      ),
    },
    {
      key: "opportunity",
      header: "Opportunity",
      render: (r) => (
        <span className="font-medium text-heading">
          {r.opportunity?.title || "-"}
        </span>
      ),
    },
    {
      key: "appliedOn",
      header: "Applied On",
      render: (r) => (
        <span className="text-body">
          {formatDateOnly(r.appliedOn)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const normalizedStatus = String(r.status || "")
          .toLowerCase()
          .replace(/[_-]/g, " ")
          .trim();

        const style =
          STATUS_STYLES[normalizedStatus] ||
          "bg-surface-alt text-body";

        return (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${style}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {r.status || "-"}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <Button
          size="sm"
          variant="secondary"
          icon={Eye}
          onClick={() =>
            navigate(
              buildPath(
                PATHS.COMPANY.APPLICANT_DETAIL,
                { id: idOf(r) }
              )
            )
          }
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Page heading */}
      <PageHeader
        title="Applications"
        subtitle="Students who applied to your opportunities."
      />

      {/* Applications table card */}
      <Card>
        {/* Filters */}
        <FilterBar>
          <Select
            label="Opportunity"
            fieldClassName="min-w-[220px]"
            value={opportunityId}
            placeholder="All opportunities"
            options={oppOptions}
            onChange={(e) => {
              setOpportunityId(e.target.value);
              pg.reset();
            }}
          />

          <Select
            label="Status"
            fieldClassName="min-w-[180px]"
            value={status}
            placeholder="All statuses"
            options={APPLICATION_STATUS_OPTIONS}
            onChange={(e) => {
              setStatus(e.target.value);
              pg.reset();
            }}
          />
        </FilterBar>

        {/* Applications data */}
        <DataTable
          columns={columns}
          rows={asItems(data)}
          loading={loading}
          error={error}
          onRetry={reload}
          page={data?.page}
          limit={data?.limit}
          total={data?.total}
          onPageChange={pg.setPage}
          emptyTitle="No applications found"
          emptyText="Applications will appear here when students apply, or try a different filter."
        />
      </Card>

      <ConfirmDialog open={action?.type === "select"} title="Select student" confirmLabel="Select"
        message={`Select ${action?.row?.student?.name || "this student"} for "${action?.row?.opportunity?.title || "this opportunity"}"? They will receive an offer and must accept it before it expires.`}
        onConfirm={confirmSelect} onClose={() => setAction(null)} />
      <ConfirmDialog open={action?.type === "reject"} title="Reject application" danger needReason confirmLabel="Reject"
        message={`Reject the application of ${action?.row?.student?.name || "this student"}? They will be notified with your reason.`}
        onConfirm={confirmReject} onClose={() => setAction(null)} />
    </div>
  );
}