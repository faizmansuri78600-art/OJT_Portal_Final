import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Clock, Download, Eye, FileText, Filter, Hourglass, Users, X } from "lucide-react";
import { Avatar, Button, Card, ConfirmDialog, DataTable, IconButton, PageHeader, SearchInput, Select, StatCard, StatusBadge, useToast } from "../../components/common";
import { APPLICATION_STATUS_OPTIONS } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import { buildPath, PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { saveBlob } from "../../services/fileService.js";
import { cn } from "../../utils/cn.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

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

  const columns = [
    { key: "_no", header: "#" },
    { key: "student", header: "Student Name", render: (r) => (
      <span className="flex items-center gap-2.5">
        <Avatar name={r.student?.name || ""} size={36} />
        <span className="min-w-0">
          <span className="block font-semibold text-heading">{r.student?.name || "-"}</span>
          <span className="block text-caption text-muted">{r.student?.rollNumber || ""}</span>
        </span>
      </span>
    ) },
    { key: "program", header: "Program", render: (r) => r.student?.department || "-" },
    { key: "opportunity", header: "Opportunity Title", render: (r) => r.opportunity?.title || "-" },
    { key: "appliedOn", header: "Applied On", render: (r) => formatDateOnly(r.appliedOn) },
    { key: "status", header: "Status", render: (r) => <ApplicationBadge status={r.status} /> },
    { key: "actions", header: "Action", render: (r) => {
      const open = r.status === "Applied" || r.status === "Under Review";
      const busy = busyId === idOf(r);
      return (
        <div className="flex items-center gap-2">
          <IconButton icon={Eye} label="View application" className="rounded-md bg-tint-blue-chip text-tint-blue-icon hover:bg-tint-blue-chip"
            onClick={() => navigate(buildPath(PATHS.COMPANY.APPLICANT_DETAIL, { id: idOf(r) }))} />
          <IconButton icon={Check} label={r.status === "Applied" ? "Shortlist (move to Under Review)" : "Select student"} disabled={!open || busy}
            className="rounded-md bg-tint-green-chip text-tint-green-icon hover:bg-tint-green-chip" onClick={() => shortlistOrSelect(r)} />
          <IconButton icon={X} label="Reject application" disabled={!open || busy}
            className="rounded-md bg-tint-pink-chip text-tint-pink-icon hover:bg-tint-pink-chip" onClick={() => setAction({ type: "reject", row: r })} />
        </div>
      );
    } },
  ];

  return (
    <div>
      <PageHeader title="Applications" subtitle="Review and manage student applications for your opportunities." />

      <div className="mb-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard tone="blue" icon={FileText} label="Total Applications" value={ready ? all.length : null} />
        <StatCard tone="pink" icon={Hourglass} label="Pending" value={ready ? count("Applied") : null} />
        <StatCard tone="green" icon={CheckCircle2} label="Shortlisted" value={ready ? count("Under Review") : null} />
        <StatCard tone="purple" icon={Users} label="Selected" value={ready ? count("Selected", "Offer Accepted") : null} />
      </div>

      <form onSubmit={applySearch} className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={typed} onChange={(v) => { setTyped(v); if (!v) { setSearch(""); setPage(1); } }} placeholder="Search by student name or ID..." label="Search applications" />
        <Select fieldClassName="mb-0 w-52" aria-label="Filter by opportunity" value={opportunityId} placeholder="All Opportunities" options={oppOptions}
          onChange={(e) => { setOpportunityId(e.target.value); setPage(1); }} />
        <Select fieldClassName="mb-0 w-44" aria-label="Filter by status" value={status} placeholder="All Statuses" options={STATUS_OPTIONS}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }} />
        <Button className="ml-auto" variant="secondary" icon={Download} disabled={!filtered.length} onClick={exportList}>Export</Button>
        <Button type="submit" icon={Filter}>Filter</Button>
      </form>

      <Card className="p-0">
        <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload}
          emptyTitle={all.length ? "No applications match your filters" : "No applications found"}
          emptyText={all.length ? "Try a different search or filter." : "Applications will appear here when students apply to your opportunities."} />
        {ready && filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4 pt-2">
            <p className="m-0 text-sm text-body">Showing {firstShown}&ndash;{lastShown} of {filtered.length} applications</p>
            {pages > 1 && (
              <nav className="flex items-center gap-1.5" aria-label="Pagination">
                <button type="button" className="page-btn" disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
                {pageList(current, pages).map((n) => (typeof n === "string"
                  ? <span key={n} className="px-1 text-muted" aria-hidden="true">...</span>
                  : <button key={n} type="button" className={cn("page-btn", n === current && "page-btn-active")} aria-current={n === current ? "page" : undefined} onClick={() => setPage(n)}>{n}</button>))}
                <button type="button" className="page-btn" disabled={current >= pages} onClick={() => setPage(current + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
              </nav>
            )}
          </div>
        )}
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