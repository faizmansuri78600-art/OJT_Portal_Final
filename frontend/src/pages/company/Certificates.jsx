import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Award, Check, ChevronLeft, ChevronRight, Clock, Download, Info } from "lucide-react";
import { Avatar, Button, Card, ConfirmDialog, DataTable, IconButton, SearchInput, Select, StatusBadge, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { saveBlob } from "../../services/fileService.js";
import * as studentActivityService from "../../services/studentActivityService.js";
import { cn } from "../../utils/cn.js";
import { asItems, idOf } from "../../utils/data.js";

// OWNER: Hafsa | Route: /company/certificates
// API (unchanged):
//   GET  /company/ojt?status=Completed        -> completed placements (listPlacements)
//   POST /company/certificates/:ojtId/issue   -> issueCertificate (server checks: result Finalized and total >= pass mark)
//   GET  /certificates/:id/download           -> PDF blob (studentActivityService.downloadCertificate)
// The stock list item has no result fields. This page reads them when they exist (resultStatus, totalMarks, passMark,
// certificateId, opportunity.title: they come from the optional backend patch) and works without them: the cells
// show a dash and the server decides when you press Issue (its message is shown). No extra call per row.
// Total marks are out of 100 (20 + 10 + 20 + 15 + 20 + 15), so "total" and "percent" are the same number.

const PAGE_SIZE = 5;
const RESULT_OPTIONS = ["Finalized", "Pending"];
const STATE_OPTIONS = [{ value: "Ready", label: "Ready to issue" }, { value: "Issued", label: "Issued" }, { value: "Not eligible", label: "Not eligible" }];

async function loadCompleted() {
  const first = await companyService.listPlacements({ status: "Completed", page: 1, limit: 100 });
  let items = asItems(first);
  const total = first?.total ?? items.length;
  for (let page = 2; items.length < total && page <= 20; page += 1) {
    const more = asItems(await companyService.listPlacements({ status: "Completed", page, limit: 100 }));
    if (!more.length) break;
    items = items.concat(more);
  }
  return items;
}

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function Certificates() {
  const navigate = useNavigate();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [issuing, setIssuing] = useState(null);
  const [issuedIds, setIssuedIds] = useState({}); // ojtId -> certificate id, kept for this visit so Download works right after issuing
  const [downloadingId, setDownloadingId] = useState(null);
  const { data, loading, error, reload } = useFetch(loadCompleted, []);

  // One place that decides what a row shows.
  const decorate = (r) => {
    const certId = r.certificateId || issuedIds[idOf(r)] || null;
    const known = r.resultStatus !== undefined;
    const finalized = r.resultStatus === "Finalized";
    const total = typeof r.totalMarks === "number" ? r.totalMarks : null;
    const pass = typeof r.passMark === "number" ? r.passMark : null;
    let reason = null;
    if (!certId && known) {
      if (!finalized) reason = "Not eligible: Result is still Pending.";
      else if (total !== null && pass !== null && total < pass) reason = `Not eligible: Total (${total}%) is below pass mark (${pass}%).`;
    }
    return { ...r, _cert: certId, _known: known, _finalized: finalized, _total: total, _reason: reason, _state: certId ? "Issued" : reason ? "Not eligible" : "Ready" };
  };

  const all = useMemo(() => (data || []).map(decorate), [data, issuedIds]); // eslint-disable-line react-hooks/exhaustive-deps
  const passMark = all.find((r) => typeof r.passMark === "number")?.passMark ?? null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((r) => (
      (!q || [r.student?.name, r.student?.rollNumber, r.opportunity?.title].some((v) => String(v || "").toLowerCase().includes(q)))
      && (!resultFilter || (resultFilter === "Finalized" ? r._finalized : r._known && !r._finalized))
      && (!stateFilter || r._state === stateFilter)
    ));
  }, [all, search, resultFilter, stateFilter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const from = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(from, from + PAGE_SIZE).map((r, i) => ({ ...r, _no: from + i + 1 }));
  const firstShown = filtered.length ? from + 1 : 0;
  const lastShown = from + rows.length;
  const windowStart = Math.max(1, Math.min(current - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => windowStart + i);
  const onFilter = (setter) => (value) => { setter(value); setPage(1); };

  const issue = async () => {
    const ojtId = idOf(issuing);
    try {
      const cert = await companyService.issueCertificate(ojtId);
      setIssuedIds((m) => ({ ...m, [ojtId]: idOf(cert) }));
      toast.success("Certificate issued. The student can download it now.");
      setIssuing(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const download = async (row) => {
    setDownloadingId(row._cert);
    try {
      const blob = await studentActivityService.downloadCertificate(row._cert);
      saveBlob(blob, `OJT-Certificate-${row._cert}.pdf`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDownloadingId(null);
    }
  };

  // Exports exactly what the table shows (after search and filters). Built in the browser, no server call.
  const exportList = () => {
    const head = ["Student", "Roll No", "Opportunity", "Result Status", "Total Marks", "Certificate"];
    const lines = filtered.map((r) => [r.student?.name, r.student?.rollNumber, r.opportunity?.title, r._known ? (r._finalized ? "Finalized" : "Pending") : "", r._total ?? "", r._state].map(csvCell).join(","));
    saveBlob(new Blob([[head.map(csvCell).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" }), "certificates.csv");
  };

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
    { key: "result", header: "Result Status", render: (r) => {
      if (!r._known) return "-";
      return r._finalized
        ? <StatusBadge status="Finalized" label={<><Check size={12} aria-hidden="true" />Finalized</>} />
        : <StatusBadge status="Pending" label={<><Clock size={12} aria-hidden="true" />Pending</>} />;
    } },
    { key: "total", header: "Total", render: (r) => (r._total !== null ? `${r._total} / 100 (${r._total}%)` : "\u2014") },
    { key: "actions", header: "Action", render: (r) => (
      <div className="flex flex-wrap items-center gap-3">
        {r._cert ? (
          <Button size="sm" variant="secondary" icon={Download} loading={downloadingId === r._cert} onClick={() => download(r)}>Download</Button>
        ) : (
          <Button size="sm" icon={Award} disabled={Boolean(r._reason)} onClick={() => setIssuing(r)}>Issue Certificate</Button>
        )}
        {r._reason && !r._cert && (
          <span className="inline-flex max-w-[220px] items-start gap-1.5 rounded-md bg-surface-alt px-2.5 py-1.5 text-caption text-body">
            <Info size={14} className="mt-0.5 flex-none text-link" aria-hidden="true" />{r._reason}
          </span>
        )}
      </div>
    ) },
  ];

  return (
    <div>
      <div className="mb-5 flex items-start gap-3">
        <IconButton icon={ArrowLeft} label="Back" className="mt-1 flex-none" onClick={() => navigate(PATHS.COMPANY.DASHBOARD)} />
        <div className="min-w-0">
          <h1 className="m-0">Certificates</h1>
          <p className="mb-0 mt-1 text-sm text-muted">View and issue OJT completion certificates.</p>
        </div>
      </div>

      <Card className="mb-5">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 flex-none place-items-center rounded-full bg-tint-blue-chip text-tint-blue-icon"><Award size={28} aria-hidden="true" /></span>
            <div>
              <p className="m-0 text-sm font-bold text-heading">Pass Mark</p>
              <p className="m-0 text-h2 font-extrabold text-heading">{passMark !== null ? `${passMark}%` : "\u2014"}</p>
            </div>
          </div>
          <div className="hidden h-12 w-px bg-line md:block" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <Info size={20} className="mt-0.5 flex-none text-link" aria-hidden="true" />
            <div>
              <p className="m-0 text-sm font-bold text-heading">Certificate Eligibility</p>
              <p className="m-0 text-sm text-body">
                A certificate can be issued only when the result status is Finalized and the total marks are greater than or equal to the pass mark{passMark !== null ? ` (\u2265 ${passMark}%)` : ""}.
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={onFilter(setSearch)} placeholder="Search student or opportunity..." label="Search placements" />
        <Select fieldClassName="mb-0 w-48" aria-label="Filter by result status" value={resultFilter} placeholder="All Result Status" options={RESULT_OPTIONS}
          onChange={(e) => onFilter(setResultFilter)(e.target.value)} />
        <Select fieldClassName="mb-0 w-48" aria-label="Filter placements" value={stateFilter} placeholder="All Placements" options={STATE_OPTIONS}
          onChange={(e) => onFilter(setStateFilter)(e.target.value)} />
        <Button className="ml-auto" variant="secondary" icon={Download} disabled={!filtered.length} onClick={exportList}>Export List</Button>
      </div>

      <Card className="p-0">
        <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload}
          emptyTitle={all.length ? "No placements match your search" : "No completed placements"}
          emptyText={all.length ? "Try a different search or filter." : "Students appear here when their OJT is completed."} />
        {!loading && !error && filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4 pt-2">
            <p className="m-0 text-sm text-body">Showing {firstShown}&ndash;{lastShown} of {filtered.length} placements</p>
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

      <ConfirmDialog open={Boolean(issuing)} title="Issue certificate" confirmLabel="Issue certificate"
        message={`Issue the OJT certificate for ${issuing?.student?.name || "this student"}? This can only be done once.`}
        onConfirm={issue} onClose={() => setIssuing(null)} />
    </div>
  );
}