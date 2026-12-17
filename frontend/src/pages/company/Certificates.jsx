import { useState } from "react";
import { Award, Download } from "lucide-react";
import { Button, Card, ConfirmDialog, DataTable, PageHeader, StatusBadge, useToast } from "../../components/common";
import { studentLabel } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { saveBlob } from "../../services/fileService.js";
import * as studentActivityService from "../../services/studentActivityService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/certificates
// Real backend: GET /company/ojt?status=Completed -> { items, ... } (placement + student + mentor + approvedHours).
// POST /company/certificates/:ojtId/issue   -> the new certificate { _id, status, issueDate, verifyCode, ... }
// GET  /certificates/:id/download           -> PDF blob (studentActivityService.downloadCertificate)
//
// The stock list item has NO result fields. This page reads them when present (resultStatus, totalMarks, passMark, certificateId;
// they come from the optional patch in backend-optional-patch/) and works without them: then the server decides
// and its 4xx message is shown. It never calls an extra endpoint per row.
export default function Certificates() {
  const toast = useToast();
  const pg = usePagination(10);
  const [issuing, setIssuing] = useState(null);
  const [issuedIds, setIssuedIds] = useState({}); // ojtId -> certificate id, kept for this visit so Download works right after issuing
  const [downloadingId, setDownloadingId] = useState(null);
  const { data, loading, error, reload } = useFetch(() => companyService.listPlacements({ status: "Completed", page: pg.page, limit: pg.limit }), [pg.page]);

  const certificateOf = (row) => row.certificateId || issuedIds[idOf(row)] || null;

  // null = can issue (or unknown: the server decides). Otherwise the reason it is blocked.
  const blockedReason = (row) => {
    if (certificateOf(row)) return "Certificate already issued";
    if (row.resultStatus === undefined) return null;
    if (row.resultStatus !== "Finalized") return "Waiting for the coordinator to finalise the result";
    if (typeof row.totalMarks === "number" && typeof row.passMark === "number" && row.totalMarks < row.passMark) return `Total marks are below the pass mark (${row.passMark})`;
    return null;
  };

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
    const id = certificateOf(row);
    setDownloadingId(id);
    try {
      const blob = await studentActivityService.downloadCertificate(id);
      saveBlob(blob, `OJT-Certificate-${id}.pdf`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDownloadingId(null);
    }
  };

  const columns = [
    { key: "student", header: "Student", render: (r) => studentLabel(r.student) },
    { key: "opportunity", header: "Opportunity", render: (r) => r.opportunity?.title || "-" },
    { key: "endDate", header: "Ended on", render: (r) => formatDateOnly(r.endDate) },
    { key: "result", header: "Result", render: (r) => (r.resultStatus ? <StatusBadge status={r.resultStatus} /> : "-") },
    { key: "totalMarks", header: "Total marks", render: (r) => (typeof r.totalMarks === "number" ? r.totalMarks : "-") },
    { key: "actions", header: "Certificate", render: (r) => {
      const reason = blockedReason(r);
      const certId = certificateOf(r);
      return (
        <div className="flex flex-col items-start gap-1">
          <div className="flex flex-wrap gap-2">
            {certId ? (
              <Button size="sm" variant="secondary" icon={Download} loading={downloadingId === certId} onClick={() => download(r)}>Download</Button>
            ) : (
              <Button size="sm" icon={Award} disabled={Boolean(reason)} onClick={() => setIssuing(r)}>Issue certificate</Button>
            )}
          </div>
          {reason && !certId && <span className="text-caption text-muted">{reason}</span>}
        </div>
      );
    } },
  ];

  return (
    <div>
      <PageHeader title="Certificates" subtitle="Issue OJT certificates for students whose result is finalised." />
      <Card>
        <DataTable columns={columns} rows={asItems(data)} loading={loading} error={error} onRetry={reload}
          page={data?.page} limit={data?.limit} total={data?.total} onPageChange={pg.setPage}
          emptyTitle="No completed placements" emptyText="Students appear here when their OJT is completed." />
      </Card>
      <ConfirmDialog open={Boolean(issuing)} title="Issue certificate" confirmLabel="Issue certificate"
        message={`Issue the OJT certificate for ${issuing?.student?.name || "this student"}? This can only be done once.`}
        onConfirm={issue} onClose={() => setIssuing(null)} />
    </div>
  );
}
