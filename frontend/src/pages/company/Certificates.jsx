
import { useMemo, useState } from "react";
import {
  Award,
  Download,
  Search,
  Info,
  CheckCircle2,
  Clock,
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
// Existing backend integration retained.

export default function Certificates() {
  const toast = useToast();
  const pg = usePagination(10);

  const [issuing, setIssuing] = useState(null);
  const [issuedIds, setIssuedIds] = useState({});
  const [downloadingId, setDownloadingId] = useState(null);

  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState("");
  const [placementFilter, setPlacementFilter] = useState("");

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(
    () =>
      companyService.listPlacements({
        status: "Completed",
        page: pg.page,
        limit: pg.limit,
      }),
    [pg.page]
  );

  const rows = asItems(data);

  const certificateOf = (row) =>
    row.certificateId || issuedIds[idOf(row)] || null;

  const blockedReason = (row) => {
    if (certificateOf(row)) return "Certificate already issued";

    if (row.resultStatus === undefined) return null;

    if (row.resultStatus !== "Finalized") {
      return "Waiting for the coordinator to finalise the result";
    }

    if (
      typeof row.totalMarks === "number" &&
      typeof row.passMark === "number" &&
      row.totalMarks < row.passMark
    ) {
      return `Total marks are below the pass mark (${row.passMark})`;
    }

    return null;
  };

  const issue = async () => {
    const ojtId = idOf(issuing);

    try {
      const cert = await companyService.issueCertificate(ojtId);

      setIssuedIds((m) => ({
        ...m,
        [ojtId]: idOf(cert),
      }));

      toast.success(
        "Certificate issued. The student can download it now."
      );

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

  // Client-side filtering of the currently loaded page.
  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      const student = studentLabel(r.student) || "";
      const opportunity = r.opportunity?.title || "";

      const matchesSearch =
        `${student} ${opportunity}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesResult =
        !resultFilter || r.resultStatus === resultFilter;

      const matchesPlacement =
        !placementFilter ||
        idOf(r.opportunity) === placementFilter;

      return (
        matchesSearch &&
        matchesResult &&
        matchesPlacement
      );
    });
  }, [rows, search, resultFilter, placementFilter]);

  const placementOptions = [
    ...new Map(
      rows
        .filter((r) => r.opportunity)
        .map((r) => [
          idOf(r.opportunity),
          {
            value: idOf(r.opportunity),
            label: r.opportunity.title,
          },
        ])
    ).values(),
  ];

  const resultOptions = [
    ...new Set(
      rows.map((r) => r.resultStatus).filter(Boolean)
    ),
  ];

  const columns = [
    {
      key: "student",
      header: "Student",
      render: (r) => (
        <div className="font-medium text-heading">
          {studentLabel(r.student)}
        </div>
      ),
    },
    {
      key: "opportunity",
      header: "Opportunity",
      render: (r) => (
        <span className="text-body">
          {r.opportunity?.title || "-"}
        </span>
      ),
    },
    {
      key: "result",
      header: "Result Status",
      render: (r) => {
        if (!r.resultStatus) {
          return <span className="text-muted">-</span>;
        }

        return (
          <StatusBadge status={r.resultStatus} />
        );
      },
    },
    {
      key: "totalMarks",
      header: "Total",
      render: (r) => (
        <span className="font-semibold text-heading">
          {typeof r.totalMarks === "number"
            ? `${r.totalMarks}${typeof r.passMark === "number" ? ` / ${r.passMark}` : ""}`
            : "-"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      render: (r) => {
        const reason = blockedReason(r);
        const certId = certificateOf(r);

        return (
          <div className="flex flex-col items-start gap-1.5">
            {certId ? (
              <Button
                size="sm"
                variant="secondary"
                icon={Download}
                loading={downloadingId === certId}
                onClick={() => download(r)}
              >
                Download
              </Button>
            ) : (
              <Button
                size="sm"
                icon={Award}
                disabled={Boolean(reason)}
                onClick={() => setIssuing(r)}
              >
                Issue Certificate
              </Button>
            )}

            {reason && !certId && (
              <span className="max-w-[190px] text-xs text-muted">
                {reason}
              </span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Certificates"
        subtitle="View and issue OJT completion certificates."
      />

      {/* Eligibility information */}
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-alt p-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-surface text-link">
              <Award size={27} />
            </div>

            <div>
              <p className="m-0 text-sm font-semibold text-heading">
                Pass Mark
              </p>
              <p className="m-0 text-2xl font-bold text-heading">
                {rows.find((r) => typeof r.passMark === "number")?.passMark ?? "—"}
                {rows.some((r) => typeof r.passMark === "number") ? "%" : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-alt p-4">
            <Info size={25} className="flex-none text-link" />

            <div>
              <p className="m-0 text-sm font-bold text-heading">
                Certificate Eligibility
              </p>
              <p className="m-0 mt-1 text-sm text-muted">
                A certificate can be issued when the result is Finalized
                and the student meets the pass mark, where result data is available.
                The server makes the final eligibility decision.
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Search and filters */}
      <Card>
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="relative min-w-0 flex-1">
            <label
              htmlFor="certificate-search"
              className="mb-2 block text-sm font-semibold text-heading"
            >
              Search
            </label>

            <Search
              size={18}
              className="absolute left-3 top-[42px] text-muted"
            />

            <input
              id="certificate-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or opportunity..."
              className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm text-heading outline-none focus:border-primary"
            />
          </div>

          <div className="w-full lg:w-48">
            <label
              htmlFor="certificate-result-filter"
              className="mb-2 block text-sm font-semibold text-heading"
            >
              Result Status
            </label>

            <select
              id="certificate-result-filter"
              value={resultFilter}
              onChange={(e) => setResultFilter(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-heading outline-none"
            >
              <option value="">All Result Status</option>
              {resultOptions.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full lg:w-48">
            <label
              htmlFor="certificate-placement-filter"
              className="mb-2 block text-sm font-semibold text-heading"
            >
              Placement
            </label>

            <select
              id="certificate-placement-filter"
              value={placementFilter}
              onChange={(e) => setPlacementFilter(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-heading outline-none"
            >
              <option value="">All Placements</option>
              {placementOptions.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Certificate table */}
        <DataTable
          columns={columns}
          rows={filteredRows}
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

      {/* Issue confirmation */}
      <ConfirmDialog
        open={Boolean(issuing)}
        title="Issue certificate"
        confirmLabel="Issue certificate"
        message={`Issue the OJT certificate for ${
          issuing?.student?.name || "this student"
        }? This can only be done once.`}
        onConfirm={issue}
        onClose={() => setIssuing(null)}
      />
    </div>
  );
}
