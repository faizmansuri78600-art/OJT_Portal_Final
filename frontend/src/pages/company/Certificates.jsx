import { useMemo, useState } from "react";
import {
  Award,
  Download,
} from "lucide-react";

import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  PageHeader,
  StatusBadge,
  useToast,
} from "../../components/common";
import usePagination from "../../hooks/usePagination.js";
import { studentLabel } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { saveBlob } from "../../services/fileService.js";
import * as studentActivityService from "../../services/studentActivityService.js";
import { asItems, idOf } from "../../utils/data.js";

// OWNER: Hafsa | Route: /company/certificates
// GET /company/ojt?status=Completed, POST /company/certificates/:ojtId/issue, GET /certificates/:id/download

export default function Certificates() {
  const toast = useToast();
  const pg = usePagination(10);
  const [search, setSearch] = useState("");
  const [issuing, setIssuing] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const { data, loading, error, reload } = useFetch(
    () => companyService.listPlacements({ status: "Completed", page: pg.page, limit: pg.limit }),
    [pg.page]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return asItems(data).filter((r) => `${studentLabel(r.student)} ${r.opportunity?.title || ""}`.toLowerCase().includes(q));
  }, [data, search]);

  const blockedReason = (r) => {
    if (r.resultStatus !== "Finalized") return "Waiting for the coordinator to finalise the result";
    if (r.totalMarks < r.passMark) return `Total marks are below the pass mark (${r.passMark})`;
    return null;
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
    { key: "student", header: "Student", render: (r) => studentLabel(r.student) },
    { key: "opportunity", header: "Opportunity", render: (r) => r.opportunity?.title || "-" },
    { key: "result", header: "Result Status", render: (r) => <StatusBadge status={r.resultStatus} /> },
    { key: "total", header: "Total", render: (r) => (typeof r.totalMarks === "number" ? r.totalMarks : "-") },
    {
      key: "actions",
      header: "Action",
      render: (r) => {
        if (r.certificateId) {
          return (
            <Button size="sm" variant="secondary" icon={Download} loading={downloadingId === r.certificateId} onClick={() => download(r.certificateId)}>
              Download
            </Button>
          );
        }
        const reason = blockedReason(r);
        return (
          <div className="flex flex-col items-start gap-1.5">
            <Button size="sm" icon={Award} disabled={Boolean(reason)} onClick={() => setIssuing(r)}>Issue Certificate</Button>
            {reason && <span className="text-xs text-muted">{reason}</span>}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Certificates" subtitle="View and issue OJT completion certificates." />
      <Card>
        <label htmlFor="certificate-search" className="mb-2 block text-sm font-semibold text-heading">Search (this page)</label>
        <input
          id="certificate-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search student or opportunity..."
          className="mb-5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-heading outline-none focus:border-primary"
        />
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
          emptyTitle="No completed placements"
          emptyText="Students appear here when their OJT is completed."
        />
      </Card>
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
