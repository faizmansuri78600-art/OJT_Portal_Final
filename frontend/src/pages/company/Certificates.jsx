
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
  const pg = usePagination(10);

  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [page, setPage] = useState(1);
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
      const blob = await studentActivityService.downloadCertificate(row._cert);
      saveBlob(blob, `OJT-Certificate-${row._cert}.pdf`);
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