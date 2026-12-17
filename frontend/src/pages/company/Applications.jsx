import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye } from "lucide-react";
import { Button, Card, DataTable, FilterBar, PageHeader, Select, StatusBadge } from "../../components/common";
import { APPLICATION_STATUS_OPTIONS } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { buildPath, PATHS } from "../../routes/paths.js";
import * as companyService from "../../services/companyService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/applications
// Real backend: GET /company/applications?opportunityId&status&page&limit -> { items, page, limit, total };
// item = application doc { _id, status, appliedOn, reviewedOn, coverNote, ... } + student{_id,name,rollNumber,department,year,cgpa}
//        + opportunity{_id,title,seats,seatsFilled,status}. The list already contains student and opportunity: no per-row calls.
export default function Applications() {
  const navigate = useNavigate();
  const pg = usePagination(10);
  const [opportunityId, setOpportunityId] = useState("");
  const [status, setStatus] = useState("");

  // Options for the opportunity filter.
  const opps = useFetch(() => companyService.listMyOpportunities({ page: 1, limit: 100 }), []);
  const oppOptions = asItems(opps.data).map((o) => ({ value: idOf(o), label: o.title }));

  const { data, loading, error, reload } = useFetch(
    () => companyService.listApplications({ ...(opportunityId && { opportunityId }), ...(status && { status }), page: pg.page, limit: pg.limit }),
    [opportunityId, status, pg.page]
  );

  const columns = [
    { key: "student", header: "Student", render: (r) => (
      <div>
        <p className="m-0 font-semibold text-heading">{r.student?.name || "-"}</p>
        <p className="m-0 text-caption text-muted">{r.student?.rollNumber || ""}</p>
      </div>
    ) },
    { key: "department", header: "Department", render: (r) => r.student?.department || "-" },
    { key: "opportunity", header: "Opportunity", render: (r) => r.opportunity?.title || "-" },
    { key: "appliedOn", header: "Applied on", render: (r) => formatDateOnly(r.appliedOn) },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "actions", header: "Actions", render: (r) => (
      <Button size="sm" variant="secondary" icon={Eye} onClick={() => navigate(buildPath(PATHS.COMPANY.APPLICANT_DETAIL, { id: idOf(r) }))}>View</Button>
    ) },
  ];

  return (
    <div>
      <PageHeader title="Applications" subtitle="Students who applied to your opportunities." />
      <Card>
        <FilterBar>
          <Select label="Opportunity" fieldClassName="min-w-[220px]" value={opportunityId} placeholder="All opportunities" options={oppOptions}
            onChange={(e) => { setOpportunityId(e.target.value); pg.reset(); }} />
          <Select label="Status" fieldClassName="min-w-[180px]" value={status} placeholder="All statuses" options={APPLICATION_STATUS_OPTIONS}
            onChange={(e) => { setStatus(e.target.value); pg.reset(); }} />
        </FilterBar>
        <DataTable columns={columns} rows={asItems(data)} loading={loading} error={error} onRetry={reload}
          page={data?.page} limit={data?.limit} total={data?.total} onPageChange={pg.setPage}
          emptyTitle="No applications found" emptyText="Applications will appear here when students apply, or try a different filter." />
      </Card>
    </div>
  );
}
