import { useState } from "react";
import { Award, Clock, Download, FileText, GraduationCap, ListChecks } from "lucide-react";
import { Button, Card, DataTable, FilterBar, PageHeader, Select, StatCard, StatusBadge, useToast } from "../../components/common";
import DatePicker from "../../components/coordinator/DatePicker.jsx";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { getErrorMessage } from "../../services/api.js";
import { exportCoordinatorReport, getCoordinatorReports } from "../../services/coordinatorService.js";
import { saveBlob } from "../../services/fileService.js";
import { asItems } from "../../utils/data.js";
import { formatDateOnly, formatHours, todayIST } from "../../utils/formatDate.js";

// OWNER: Noziya
// Route: /coordinator/reports
// Data: GET /coordinator/reports?department&companyId&facultyId&status&from&to&page&limit
//   -> { summary: { totalPlacements, totalApprovedHours, certificatesIssued, byDepartment[], byCompany[], byMentor[], results: { finalized, passed, failed, averageMarks } },
//        items: [{ ojtId, studentName, rollNumber, department, companyName, mentorName, status, startDate, endDate, requiredHours, approvedHours, result, totalMarks }], page, limit, total }
// Export: same URL with format=csv | pdf (file download). from / to filter the placement START date.

const STATUSES = ["Assigned", "Ongoing", "Completed", "Terminated", "Cancelled"];

// A failed download comes back as a Blob, so the JSON error message has to be read out of it.
async function exportErrorMessage(err) {
  const body = err?.response?.data;
  if (body instanceof Blob) {
    try {
      const parsed = JSON.parse(await body.text());
      if (parsed?.message) return parsed.message;
    } catch {
      /* fall through */
    }
  }
  return getErrorMessage(err);
}

export default function Reports() {
  const toast = useToast();
  const pg = usePagination(10);
  const [filters, setFilters] = useState({ department: "", companyId: "", facultyId: "", status: "", from: "", to: "" });
  const [exporting, setExporting] = useState("");

  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));

  const report = useFetch(() => getCoordinatorReports({ ...params, page: pg.page, limit: pg.limit }), [pg.page, JSON.stringify(params)]);
  // Unfiltered summary, only used to fill the filter lists with departments, companies and mentors that really have placements.
  const options = useFetch(() => getCoordinatorReports({ page: 1, limit: 1 }), []);

  const rows = asItems(report.data);
  const summary = report.data?.summary;
  const base = options.data?.summary;

  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    pg.reset();
  };
  const onSelect = (key) => (e) => setFilter(key)(e.target.value);

  const clear = () => {
    setFilters({ department: "", companyId: "", facultyId: "", status: "", from: "", to: "" });
    pg.reset();
  };

  const download = async (format) => {
    setExporting(format);
    try {
      const blob = await exportCoordinatorReport({ ...params, format });
      saveBlob(blob, `ojt-report-${todayIST()}.${format}`);
    } catch (err) {
      toast.error(await exportErrorMessage(err));
    } finally {
      setExporting("");
    }
  };

  const columns = [
    {
      key: "student",
      header: "Student",
      render: (row) => (
        <div className="min-w-0">
          <p className="m-0 font-semibold text-heading">{row.studentName || "-"}</p>
          {row.rollNumber && <p className="m-0 text-caption text-muted">{row.rollNumber}</p>}
        </div>
      ),
    },
    { key: "department", header: "Department" },
    { key: "companyName", header: "Company" },
    { key: "mentorName", header: "Mentor" },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
    { key: "startDate", header: "Start Date", className: "whitespace-nowrap", render: (row) => formatDateOnly(row.startDate) },
    { key: "endDate", header: "End Date", className: "whitespace-nowrap", render: (row) => formatDateOnly(row.endDate) },
    { key: "hours", header: "Approved Hours", className: "whitespace-nowrap", render: (row) => formatHours(row.approvedHours, row.requiredHours) },
    {
      key: "result",
      header: "Result",
      render: (row) => (row.result ? `${row.result} (${row.totalMarks})` : "-"),
    },
  ];

  const hasFilters = Object.keys(params).length > 0;

  return (
    <>
      <PageHeader title="Reports" subtitle="Review OJT progress, placements, and overall outcomes." />

      <Card title="Filter Reports" actions={hasFilters && <Button size="sm" variant="ghost" onClick={clear}>Clear filters</Button>}>
        <FilterBar>
          <Select label="Department" value={filters.department} onChange={onSelect("department")} placeholder="All departments" options={(base?.byDepartment ?? []).map((d) => d.department).filter(Boolean)} />
          <Select label="Company" value={filters.companyId} onChange={onSelect("companyId")} placeholder="All companies" options={(base?.byCompany ?? []).map((c) => ({ value: c.id, label: c.companyName }))} />
          <Select label="Mentor" value={filters.facultyId} onChange={onSelect("facultyId")} placeholder="All mentors" options={(base?.byMentor ?? []).map((m) => ({ value: m.id, label: m.name }))} />
          <Select label="Status" value={filters.status} onChange={onSelect("status")} placeholder="All statuses" options={STATUSES} />
          <DatePicker label="Start date from" value={filters.from} onChange={setFilter("from")} max={filters.to || undefined} placeholder="Select date..." clearable />
          <DatePicker label="Start date to" value={filters.to} onChange={setFilter("to")} min={filters.from || undefined} placeholder="Select date..." clearable />
        </FilterBar>
      </Card>

      {summary && (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Placements" value={summary.totalPlacements} icon={ListChecks} />
          <StatCard label="Approved hours" value={summary.totalApprovedHours} icon={Clock} />
          <StatCard label="Certificates issued" value={summary.certificatesIssued} icon={Award} />
          <StatCard
            label="Results finalized"
            value={summary.results?.finalized}
            icon={GraduationCap}
            hint={summary.results?.finalized ? `${summary.results.passed} passed, ${summary.results.failed} failed` : undefined}
          />
        </div>
      )}

      <div className="mt-5">
        <Card
          title="OJT Reports"
          actions={
            <>
              <Button size="sm" variant="secondary" icon={Download} loading={exporting === "csv"} disabled={Boolean(exporting)} onClick={() => download("csv")}>Export CSV</Button>
              <Button size="sm" icon={FileText} loading={exporting === "pdf"} disabled={Boolean(exporting)} onClick={() => download("pdf")}>Export PDF</Button>
            </>
          }
        >
          <DataTable
            columns={columns}
            rows={rows}
            rowKey="ojtId"
            loading={report.loading}
            error={report.error}
            onRetry={report.reload}
            page={report.data?.page}
            limit={report.data?.limit}
            total={report.data?.total}
            onPageChange={pg.setPage}
            emptyTitle="No report data to display"
            emptyText="Apply filters or check back later once OJT records are available."
          />
        </Card>
      </div>
    </>
  );
}
