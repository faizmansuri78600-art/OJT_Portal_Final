import { useMemo, useState } from "react";
import { ArrowLeft, Award, Download, Info } from "lucide-react";
import { Link } from "react-router-dom";

import {
  Avatar,
  Button,
  ConfirmDialog,
  DataTable,
  FilterBar,
  PageHeader,
  SearchInput,
  Select,
  StatusBadge,
  useToast,
} from "../../components/common";

import { studentLabel } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { openPrivateFile, saveBlob } from "../../services/fileService.js";
import * as studentActivityService from "../../services/studentActivityService.js";
import { asItems, idOf } from "../../utils/data.js";

const RESULT_OPTIONS = ["Finalized", "Pending"];
const PLACEMENT_OPTIONS = ["Assigned", "Ongoing", "Completed", "Terminated", "Cancelled"];

const resultLabel = (r) => (r.resultStatus === "Finalized" ? "Finalized" : "Pending");
const hasTotal = (r) => r.resultStatus === "Finalized" && typeof r.totalMarks === "number";

// Quote every cell; a leading = + - @ is neutralised so spreadsheets do not run it as a formula.
const csvCell = (value) => {
  const text = String(value ?? "");
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

// OWNER: Hafsa | Route: /company/certificates
// GET /company/ojt?status=Completed, POST /company/certificates/:ojtId/issue, GET /certificates/:id/download

export default function Certificates() {
  const toast = useToast();
  const pg = usePagination(10);
  const [search, setSearch] = useState("");
  const [result, setResult] = useState("");
  const [placement, setPlacement] = useState("");
  const [issuing, setIssuing] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const { data, loading, error, reload } = useFetch(
    () => companyService.listPlacements({ status: placement || undefined, page: pg.page, limit: pg.limit }),
    [pg.page, placement]
  );

  const passMark = asItems(data)[0]?.passMark;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const first = ((data?.page || 1) - 1) * (data?.limit || 10);
    return asItems(data)
      .map((r, i) => ({ ...r, serial: first + i + 1 }))
      .filter((r) => `${studentLabel(r.student)} ${r.opportunity?.title || ""}`.toLowerCase().includes(q))
      .filter((r) => !result || resultLabel(r) === result);
  }, [data, search, result]);

  const blockedReason = (r) => {
    if (r.resultStatus !== "Finalized") return "Result is still Pending.";
    if (r.totalMarks < r.passMark) return `Total (${r.totalMarks}%) is below pass mark (${r.passMark}%).`;
    if (r.status !== "Completed") return "OJT is not completed yet.";
    return null;
  };

  const exportList = () => {
    const lines = [
      ["#", "Student", "Opportunity", "Result Status", "Total", "Certificate"],
      ...rows.map((r) => [r.serial, studentLabel(r.student), r.opportunity?.title || "-", resultLabel(r), hasTotal(r) ? r.totalMarks : "-", r.certificateId ? "Issued" : "Not issued"]),
    ];
    const csv = lines.map((line) => line.map(csvCell).join(",")).join("\r\n");
    saveBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), "certificates.csv");
  };

  const issue = async () => {
    try {
      await companyService.issueCertificate(idOf(issuing));
      toast.success("Certificate issued. The student can download it now.");
      setIssuing(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const download = async (certificateId) => {
    setDownloadingId(certificateId);
    try {
      saveBlob(await studentActivityService.downloadCertificate(certificateId), `OJT-Certificate-${certificateId}.pdf`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDownloadingId(null);
    }
  };

  const columns = [
    { key: "serial", header: "#" },
    {
      key: "student",
      header: "Student",
      render: (r) => (
        <div className="flex items-center gap-3">
          <Avatar name={r.student?.name} size={32} />
          <span>{studentLabel(r.student)}</span>
        </div>
      ),
    },
    { key: "opportunity", header: "Opportunity", render: (r) => r.opportunity?.title || "-" },
    { key: "result", header: "Result Status", render: (r) => <StatusBadge status={resultLabel(r)} /> },
    {
      key: "total",
      header: "Total",
      className: "whitespace-nowrap",
      render: (r) => (hasTotal(r) ? <><strong className="text-heading">{r.totalMarks}</strong> / 100 ({r.totalMarks}%)</> : "—"),
    },
    {
      key: "actions",
      header: "Action",
      render: (r) => {
        if (r.certificateId) {
          return (
            <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => openPrivateFile("certificates", `${r.certificateId}.pdf`).catch((e) => toast.error(getErrorMessage(e)))}>View</Button>
            <Button size="sm" variant="secondary" icon={Download} className="w-40" loading={downloadingId === r.certificateId} onClick={() => download(r.certificateId)}>
              Download
            </Button>
            </div>
          );
        }
        const reason = blockedReason(r);
        return (
          <div className="flex items-center gap-2">
            <Button size="sm" icon={Award} className="w-40 flex-none" disabled={Boolean(reason)} onClick={() => setIssuing(r)}>Issue Certificate</Button>
            {reason && (
              <span className="flex min-w-[180px] items-center gap-2 rounded-lg bg-surface-alt px-3 py-2 text-xs text-body">
                <Info size={16} className="flex-none" aria-hidden="true" />
                Not eligible: {reason}
              </span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <Link to={PATHS.COMPANY.DASHBOARD} aria-label="Back to dashboard" className="mt-1.5 text-heading">
          <ArrowLeft size={22} aria-hidden="true" />
        </Link>
        <PageHeader title="Certificates" subtitle="View and issue OJT completion certificates." />
      </div>

      <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface-alt p-5 sm:flex-row sm:items-center sm:gap-8">
        <div className="flex items-center gap-4 sm:border-r sm:border-line sm:pr-16">
          <Award size={32} className="text-link" aria-hidden="true" />
          <div>
            <p className="m-0 text-sm font-bold text-heading">Pass Mark</p>
            <p className="m-0 text-2xl font-extrabold text-heading">{passMark != null ? `${passMark}%` : "—"}</p>
          </div>
        </div>
        <div className="flex items-start gap-4">
          <Info size={24} className="flex-none text-heading" aria-hidden="true" />
          <div>
            <p className="m-0 text-sm font-bold text-heading">Certificate Eligibility</p>
            <p className="m-0 max-w-xl text-sm text-body">
              A certificate can be issued only when the OJT is Completed, the result status is Finalized and the total marks are greater than or equal to the pass mark{passMark != null ? ` (≥ ${passMark}%)` : ""}.
            </p>
          </div>
        </div>
      </div>

      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search student or opportunity..." label="Search this page" />
        <Select aria-label="Result status" placeholder="All Result Status" options={RESULT_OPTIONS} value={result} onChange={(e) => setResult(e.target.value)} fieldClassName="w-full sm:w-52" />
        <Select aria-label="Placement status" placeholder="All Placements" options={PLACEMENT_OPTIONS} value={placement} onChange={(e) => { setPlacement(e.target.value); pg.reset(); }} fieldClassName="w-full sm:w-52" />
        <Button variant="secondary" icon={Download} onClick={exportList} disabled={loading || !rows.length}>Export List</Button>
      </FilterBar>

      <div className="[&_.table_th]:normal-case [&_.table_th]:tracking-normal [&_.table_th]:text-heading">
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
          emptyTitle="No placements found"
          emptyText="Change the filters, or wait for students to be placed."
        />
        {!loading && !error && rows.length > 0 && data?.total <= data?.limit && (
          <p className="mt-3 text-sm text-link">Showing {rows.length} of {data.total} placements</p>
        )}
      </div>
      <ConfirmDialog
        open={Boolean(issuing)}
        title="Issue certificate"
        confirmLabel="Issue certificate"
        message={`Issue the OJT certificate for ${issuing?.student?.name || "this student"}? This can only be done once.`}
        onConfirm={issue}
        onClose={() => setIssuing(null)}
      />
    </div>
  );
}
