
import { useMemo, useState } from "react";
import {
  Award,
  CalendarDays,
  CheckCircle2,
  CircleX,
  Clock3,
  Download,
  Eye,
  FileText,
  ShieldCheck,
} from "lucide-react";

import {
  Button,
  Card,
  DataState,
  EmptyState,
  PageHeader,
  StatCard,
  StatusBadge,
  useToast,
} from "../../components/common/index.js";

import useFetch from "../../hooks/useFetch.js";

import {
  getMyCertificates,
  downloadCertificate,
} from "../../services/studentActivityService.js";

import { getErrorMessage } from "../../services/api.js";
import { idOf, asItems } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// Save downloaded PDF locally.
function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

function CertificateCard({
  certificate,
  onDownload,
  downloading,
}) {
  const revoked = certificate.status === "Revoked";
  const issued = certificate.status === "Issued";

  return (
    <Card>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

        <div className="flex min-w-0 items-start gap-3">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-tint-blue-chip text-tint-blue-icon">
            <Award size={26} />
          </div>

          <div className="min-w-0">
            <h3 className="m-0 text-lg font-bold text-heading">
              OJT Certificate
            </h3>

            <p className="mb-2 mt-1 text-sm text-muted">
              Certificate ID: {idOf(certificate)}
            </p>

            <StatusBadge status={certificate.status} />
          </div>

        </div>

        {issued && (
          <div className="flex flex-wrap gap-2">

            <Button
              size="sm"
              variant="secondary"
              icon={Eye}
              onClick={() => onDownload(certificate)}
              loading={downloading === idOf(certificate)}
              disabled={Boolean(downloading)}
            >
              View / Download
            </Button>

          </div>
        )}

      </div>

      <div className="mt-5 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">

        <div>
          <p className="m-0 text-sm text-muted">
            Issued On
          </p>

          <p className="mb-0 mt-1 flex items-center gap-2 font-semibold text-heading">
            <CalendarDays size={16} />

            {certificate.issueDate
              ? formatDateOnly(certificate.issueDate)
              : "Not issued"}
          </p>
        </div>

        <div>
          <p className="m-0 text-sm text-muted">
            Verification Code
          </p>

          <p className="mb-0 mt-1 break-all font-semibold text-heading">
            {certificate.verifyCode || "Not available"}
          </p>
        </div>

      </div>

      {revoked && (
        <div className="mt-4 rounded-lg border border-line bg-surface-alt p-3 text-sm text-body">
          This certificate has been revoked. Download is unavailable.
        </div>
      )}

    </Card>
  );
}

export default function Certificates() {
  const toast = useToast();

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() => getMyCertificates());

  const [downloading, setDownloading] = useState(null);

  const certificates = useMemo(
    () => asItems(data),
    [data]
  );

  const issued = certificates.filter(
    (item) => item.status === "Issued"
  );

  const revoked = certificates.filter(
    (item) => item.status === "Revoked"
  );

  const pending = certificates.filter(
    (item) =>
      item.status !== "Issued" &&
      item.status !== "Revoked"
  );

  const handleDownload = async (certificate) => {
    const id = idOf(certificate);

    if (!id || certificate.status !== "Issued") {
      return;
    }

    setDownloading(id);

    try {
      const blob = await downloadCertificate(id);

      if (!(blob instanceof Blob)) {
        throw new Error(
          "The certificate download did not return a valid file."
        );
      }

      saveBlob(blob, `${id}.pdf`);

      toast.success(
        "Certificate downloaded successfully."
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="grid gap-5">

      <PageHeader
        title="Certificates"
        subtitle="View and download your OJT related certificates."
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!data}
        emptyIcon={Award}
        emptyTitle="Certificate information unavailable"
        emptyText="Your certificate information could not be loaded."
      >

        <>

          {/* Certificate statistics */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
              label="Total Certificates"
              value={certificates.length}
              icon={Award}
              tone="blue"
            />

            <StatCard
              label="Issued"
              value={issued.length}
              icon={CheckCircle2}
              tone="green"
            />

            <StatCard
              label="Pending"
              value={pending.length}
              icon={Clock3}
              tone="purple"
            />

            <StatCard
              label="Revoked"
              value={revoked.length}
              icon={CircleX}
              tone="pink"
            />

          </div>

          {/* Certificate list */}
          <Card title="My Certificates">

            {certificates.length === 0 ? (
              <EmptyState
                icon={Award}
                title="No certificates available"
                text="Your OJT certificates will appear here after they are issued."
              />
            ) : (
              <div className="grid gap-4">

                {certificates.map((certificate) => (
                  <CertificateCard
                    key={idOf(certificate)}
                    certificate={certificate}
                    onDownload={handleDownload}
                    downloading={downloading}
                  />
                ))}

              </div>
            )}

          </Card>

          {/* Information note */}
          <Card>
            <div className="flex items-start gap-3">

              <ShieldCheck
                size={23}
                className="shrink-0 text-link"
              />

              <div>
                <h3 className="m-0 font-bold text-heading">
                  Important Information
                </h3>

                <ul className="mb-0 mt-2 space-y-2 pl-5 text-sm text-body">
                  <li>
                    Certificates are issued after successful OJT completion and verification.
                  </li>

                  <li>
                    Only certificates with Issued status can be downloaded.
                  </li>

                  <li>
                    Revoked certificates cannot be downloaded.
                  </li>

                  <li>
                    Keep your certificate verification code safe.
                  </li>
                </ul>
              </div>

            </div>
          </Card>

        </>

      </DataState>

    </div>
  );
}
