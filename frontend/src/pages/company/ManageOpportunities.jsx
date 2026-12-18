import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Briefcase, ChevronLeft, ChevronRight, Eye, Pause, Pencil, Play, Plus, Send, X, XCircle } from "lucide-react";
import { Button, Card, ConfirmDialog, DataTable, IconButton, PageHeader, SearchInput, Select, StatCard, StatusBadge, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { buildPath, PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { cn } from "../../utils/cn.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly, todayIST } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/opportunities
// Data: GET /company/opportunities, PATCH /opportunities/:id/publish, PATCH /opportunities/:id/close
// Backend has no Program field, no Expired status and no delete (rule S18):
//  - Program column/filter shows Mode (Onsite / Remote / Hybrid)
//  - Expired = Open opportunity whose deadline has passed (computed from lastDate)
//  - red button = Close (Open) or Publish (Draft)

const PAGE_SIZE = 5;
const MODE_LABEL = { onsite: "Onsite", remote: "Remote", hybrid: "Hybrid" };
const STATUS_OPTIONS = ["Active", "Draft", "Closed", "Expired"];
const MODE_OPTIONS = Object.entries(MODE_LABEL).map(([value, label]) => ({ value, label }));
const TAB_TO_FILTER = { Open: "Active", Draft: "Draft", Closed: "Closed" };

function viewStatus(o, today) {
  if (o.status === "Open") return o.lastDate && o.lastDate < today ? "Expired" : "Active";
  return o.status;
}

const STATUS_ICON = { Active: Play, Closed: Pause, Expired: XCircle, Draft: Pencil };
function ViewBadge({ view }) {
  const Icon = STATUS_ICON[view];
  const status = view === "Active" ? "Open" : view;
  return <StatusBadge status={status} label={<>{Icon && <Icon size={12} aria-hidden="true" />}{view}</>} />;
}

async function loadAll() {
  const first = await companyService.listMyOpportunities({ page: 1, limit: 100 });
  let items = asItems(first);
  const total = first?.total ?? items.length;
  for (let page = 2; items.length < total && page <= 20; page += 1) {
    const more = asItems(await companyService.listMyOpportunities({ page, limit: 100 }));
    if (!more.length) break;
    items = items.concat(more);
  }
  return items;
}

export default function ManageOpportunities() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(TAB_TO_FILTER[params.get("tab")] || "");
  const [modeFilter, setModeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [closing, setClosing] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const { data, loading, error, reload } = useFetch(loadAll, []);
  const today = todayIST();

  const all = useMemo(() => (data || []).map((o) => ({ ...o, _view: viewStatus(o, today) })), [data, today]);
  const count = (v) => all.filter((o) => o._view === v).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((o) => (
      (!q || String(o.title || "").toLowerCase().includes(q) || String(idOf(o) || "").toLowerCase().includes(q))
      && (!statusFilter || o._view === statusFilter)
      && (!modeFilter || o.mode === modeFilter)
    ));
  }, [all, search, statusFilter, modeFilter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const from = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(from, from + PAGE_SIZE).map((o, i) => ({ ...o, _no: from + i + 1 }));
  const firstShown = filtered.length ? from + 1 : 0;
  const lastShown = from + rows.length;
  const windowStart = Math.max(1, Math.min(current - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => windowStart + i);

  const onFilter = (setter) => (value) => { setter(value); setPage(1); };

  const publish = async (row) => {
    setBusyId(idOf(row));
    try {
      await companyService.publishOpportunity(idOf(row));
      toast.success("Opportunity published");
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const close = async () => {
    try {
      await companyService.closeOpportunity(idOf(closing));
      toast.success("Opportunity closed. Existing applications are not affected.");
      setClosing(null);
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    { key: "_no", header: "#" },
    { key: "title", header: "Opportunity Title", render: (r) => <span className="font-semibold text-heading">{r.title}</span> },
    { key: "mode", header: "Mode", render: (r) => (r.mode
      ? <span className="inline-flex rounded-pill bg-tint-blue-chip px-3 py-1 text-caption font-semibold text-tint-blue-icon">{MODE_LABEL[r.mode] || r.mode}</span>
      : "-") },
    { key: "seats", header: "Positions", render: (r) => r.seats ?? "-" },
    { key: "applicantCount", header: "Applications", render: (r) => r.applicantCount ?? 0 },
    { key: "postedOn", header: "Posted On", render: (r) => formatDateOnly(r.postedOn) },
    { key: "lastDate", header: "Deadline", render: (r) => formatDateOnly(r.lastDate) },
    { key: "status", header: "Status", render: (r) => <ViewBadge view={r._view} /> },
    { key: "actions", header: "Action", render: (r) => (
      <div className="flex items-center gap-2">
        <IconButton icon={Eye} label="View applications" className="rounded-md bg-tint-blue-chip text-tint-blue-icon hover:bg-tint-blue-chip"
          onClick={() => navigate(`${PATHS.COMPANY.APPLICATIONS}?opportunityId=${idOf(r)}`)} />
        <IconButton icon={Pencil} label="Edit opportunity" className="rounded-md border border-line bg-surface text-heading"
          onClick={() => navigate(buildPath(PATHS.COMPANY.EDIT_OPPORTUNITY, { id: idOf(r) }))} />
        {r.status === "Open" && (
          <IconButton icon={X} label="Close opportunity" className="rounded-md bg-tint-pink-chip text-tint-pink-icon hover:bg-tint-pink-chip" onClick={() => setClosing(r)} />
        )}
        {r.status === "Draft" && (
          <IconButton icon={Send} label="Publish opportunity" disabled={busyId === idOf(r)} className="rounded-md bg-tint-green-chip text-tint-green-icon hover:bg-tint-green-chip" onClick={() => publish(r)} />
        )}
      </div>
    ) },
  ];

  return (
    <div>
      <PageHeader title="Manage Opportunities" subtitle="Create, edit and track your internship opportunities." />

      <div className="mb-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard tone="blue" icon={Briefcase} label="Total Opportunities" value={loading || error ? null : all.length} />
        <StatCard tone="green" icon={Play} label="Active" value={loading || error ? null : count("Active")} />
        <StatCard tone="purple" icon={Pause} label="Closed" value={loading || error ? null : count("Closed")} />
        <StatCard tone="pink" icon={XCircle} label="Expired" value={loading || error ? null : count("Expired")} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={onFilter(setSearch)} placeholder="Search by title or ID..." label="Search opportunities" />
        <Select fieldClassName="mb-0 w-44" aria-label="Filter by status" value={statusFilter} placeholder="All Status" options={STATUS_OPTIONS}
          onChange={(e) => onFilter(setStatusFilter)(e.target.value)} />
        <Select fieldClassName="mb-0 w-44" aria-label="Filter by mode" value={modeFilter} placeholder="All Modes" options={MODE_OPTIONS}
          onChange={(e) => onFilter(setModeFilter)(e.target.value)} />
        <Button className="ml-auto" icon={Plus} onClick={() => navigate(PATHS.COMPANY.POST_OPPORTUNITY)}>Post Opportunity</Button>
      </div>

      <Card className="p-0">
        <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload}
          emptyTitle={all.length ? "No opportunities match your search" : "No opportunities yet"}
          emptyText={all.length ? "Try a different search or filter." : "Click Post Opportunity to create your first one."} />
        {!loading && !error && filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4 pt-2">
            <p className="m-0 text-sm text-body">Showing {firstShown}&ndash;{lastShown} of {filtered.length} opportunities</p>
            {pages > 1 && (
              <nav className="flex items-center gap-1.5" aria-label="Pagination">
                <button type="button" className="page-btn" disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
                {numbers.map((n) => (
                  <button key={n} type="button" className={cn("page-btn", n === current && "page-btn-active")} aria-current={n === current ? "page" : undefined} onClick={() => setPage(n)}>{n}</button>
                ))}
                <button type="button" className="page-btn" disabled={current >= pages} onClick={() => setPage(current + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
              </nav>
            )}
          </div>
        )}
      </Card>

      <ConfirmDialog open={Boolean(closing)} title="Close opportunity" danger confirmLabel="Close opportunity"
        message={`Students will no longer be able to apply to "${closing?.title}". Existing applications stay as they are.`}
        onConfirm={close} onClose={() => setClosing(null)} />
    </div>
  );
}