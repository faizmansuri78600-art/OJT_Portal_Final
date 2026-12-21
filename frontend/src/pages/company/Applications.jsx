
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye } from "lucide-react";

import {
  Button,
  Card,
  DataTable,
  FilterBar,
  PageHeader,
  Select,
} from "../../components/common";

import { APPLICATION_STATUS_OPTIONS } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { buildPath, PATHS } from "../../routes/paths.js";
import * as companyService from "../../services/companyService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/applications
// Existing backend API and functionality retained.

const STATUS_STYLES = {
  applied: "bg-tint-blue-chip text-tint-blue-icon",
  "offer accepted": "bg-tint-green-chip text-tint-green-icon",
  rejected: "bg-tint-pink-chip text-tint-pink-icon",
  withdrawn: "bg-surface-alt text-muted",
};

export default function Applications() {
  const navigate = useNavigate();

  const pg = usePagination(10);

  const [opportunityId, setOpportunityId] = useState("");
  const [status, setStatus] = useState("");

  // Opportunity filter options from backend
  const opps = useFetch(
    () =>
      companyService.listMyOpportunities({
        page: 1,
        limit: 100,
      }),
    []
  );

  const oppOptions = asItems(opps.data).map((o) => ({
    value: idOf(o),
    label: o.title,
  }));

  // Applications from existing backend
  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(
    () =>
      companyService.listApplications({
        ...(opportunityId && { opportunityId }),
        ...(status && { status }),
        page: pg.page,
        limit: pg.limit,
      }),
    [opportunityId, status, pg.page]
  );

  // Table columns
  const columns = [
    {
      key: "student",
      header: "Student",
      render: (r) => (
        <div className="min-w-[130px]">
          <p className="m-0 font-semibold text-heading">
            {r.student?.name || "-"}
          </p>
          <p className="m-0 text-xs text-muted">
            {r.student?.rollNumber || ""}
          </p>
        </div>
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (r) => (
        <span className="text-body">
          {r.student?.department || "-"}
        </span>
      ),
    },
    {
      key: "opportunity",
      header: "Opportunity",
      render: (r) => (
        <span className="font-medium text-heading">
          {r.opportunity?.title || "-"}
        </span>
      ),
    },
    {
      key: "appliedOn",
      header: "Applied On",
      render: (r) => (
        <span className="text-body">
          {formatDateOnly(r.appliedOn)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const normalizedStatus = String(r.status || "")
          .toLowerCase()
          .replace(/[_-]/g, " ")
          .trim();

        const style =
          STATUS_STYLES[normalizedStatus] ||
          "bg-surface-alt text-body";

        return (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${style}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {r.status || "-"}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <Button
          size="sm"
          variant="secondary"
          icon={Eye}
          onClick={() =>
            navigate(
              buildPath(
                PATHS.COMPANY.APPLICANT_DETAIL,
                { id: idOf(r) }
              )
            )
          }
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Page heading */}
      <PageHeader
        title="Applications"
        subtitle="Students who applied to your opportunities."
      />

      {/* Applications table card */}
      <Card>
        {/* Filters */}
        <FilterBar>
          <Select
            label="Opportunity"
            fieldClassName="min-w-[220px]"
            value={opportunityId}
            placeholder="All opportunities"
            options={oppOptions}
            onChange={(e) => {
              setOpportunityId(e.target.value);
              pg.reset();
            }}
          />

          <Select
            label="Status"
            fieldClassName="min-w-[180px]"
            value={status}
            placeholder="All statuses"
            options={APPLICATION_STATUS_OPTIONS}
            onChange={(e) => {
              setStatus(e.target.value);
              pg.reset();
            }}
          />
        </FilterBar>

        {/* Applications data */}
        <DataTable
          columns={columns}
          rows={asItems(data)}
          loading={loading}
          error={error}
          onRetry={reload}
          page={data?.page}
          limit={data?.limit}
          total={data?.total}
          onPageChange={pg.setPage}
          emptyTitle="No applications found"
          emptyText="Applications will appear here when students apply, or try a different filter."
        />
      </Card>
    </div>
  );
}
