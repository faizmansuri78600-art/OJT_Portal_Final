import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Clock, Eye, FileText, Inbox } from "lucide-react";

import {
  Button,
  Card,
  DataTable,
  FilterBar,
  PageHeader,
  Select,
  StatCard,
} from "../../components/common";

import { APPLICATION_STATUS_OPTIONS } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import { buildPath, PATHS } from "../../routes/paths.js";
import * as companyService from "../../services/companyService.js";
import { asItems, idOf } from "../../utils/data.js";

// OWNER: Hafsa | Route: /company/applications

const STAT_CARDS = [
  { label: "Total applications", status: "", tone: "blue", icon: FileText },
  { label: "New applications", status: "Applied", tone: "purple", icon: Inbox },
  { label: "Under review", status: "Under Review", tone: "pink", icon: Clock },
  { label: "Selected", status: "Selected", tone: "green", icon: CheckCircle2 },
];

export default function Applications() {
  const navigate = useNavigate();

  const [opportunityId, setOpportunityId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const limit = 10;

  // Fetch opportunities for filter dropdown
  const {
    data: opportunitiesData,
  } = useFetch(
    () =>
      companyService.listMyOpportunities({
        page: 1,
        limit: 100,
      }),
    []
  );

  const oppOptions = asItems(opportunitiesData).map((opportunity) => ({
    value: idOf(opportunity),
    label: opportunity.title || "Untitled Opportunity",
  }));

  // Fetch applications from backend
  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(
    () =>
      companyService.listApplications({
        ...(opportunityId ? { opportunityId } : {}),
        ...(status ? { status } : {}),
        page,
        limit,
      }),
    [opportunityId, status, page]
  );

  // Stat card counts from the same backend API (only "total" is needed)
  const { data: counts } = useFetch(
    () =>
      Promise.all(
        STAT_CARDS.map((card) =>
          companyService
            .listApplications({
              ...(opportunityId ? { opportunityId } : {}),
              ...(card.status ? { status: card.status } : {}),
              page: 1,
              limit: 1,
            })
            .then((result) => result.total)
        )
      ),
    [opportunityId]
  );

  // Handle opportunity filter
  const handleOpportunityChange = (value) => {
    setOpportunityId(value);
    setPage(1);
  };

  // Handle status filter
  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  // Table columns
  const columns = [
    {
      key: "student",
      header: "Student",
      render: (row) => (
        <div className="min-w-[130px]">
          <p className="m-0 font-semibold text-heading">
            {row.student?.name || "-"}
          </p>

          <p className="m-0 text-xs text-muted">
            {row.student?.rollNumber || ""}
          </p>
        </div>
      ),
    },

    {
      key: "department",
      header: "Department",
      render: (row) => (
        <span className="text-body">
          {row.student?.department || "-"}
        </span>
      ),
    },

    {
      key: "opportunity",
      header: "Opportunity",
      render: (row) => (
        <span className="font-medium text-heading">
          {row.opportunity?.title || "-"}
        </span>
      ),
    },

    {
      key: "appliedOn",
      header: "Applied On",
      render: (row) => (
        <span className="text-body">
          {row.appliedOn
            ? new Date(row.appliedOn).toLocaleDateString("en-IN")
            : "-"}
        </span>
      ),
    },

    {
      key: "status",
      header: "Status",
      render: (row) => {
        const normalizedStatus = String(row.status || "")
          .toLowerCase()
          .replace(/[_-]/g, " ")
          .trim();

        const statusStyles = {
          applied: "bg-tint-blue-chip text-tint-blue-icon",
          "offer accepted": "bg-tint-green-chip text-tint-green-icon",
          rejected: "bg-tint-pink-chip text-tint-pink-icon",
          withdrawn: "bg-surface-alt text-muted",
          "under review": "bg-tint-blue-chip text-tint-blue-icon",
          selected: "bg-tint-green-chip text-tint-green-icon",
        };

        const style =
          statusStyles[normalizedStatus] ||
          "bg-surface-alt text-body";

        return (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${style}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {row.status || "-"}
          </span>
        );
      },
    },

    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <Button
          size="sm"
          variant="secondary"
          icon={Eye}
          onClick={() =>
            navigate(
              buildPath(
                PATHS.COMPANY.APPLICANT_DETAIL,
                { id: idOf(row) }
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

      {/* Stat cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {STAT_CARDS.map((card, index) => (
          <StatCard
            key={card.label}
            label={card.label}
            value={counts?.[index]}
            icon={card.icon}
            tone={card.tone}
          />
        ))}
      </div>

      {/* Applications table */}
      <Card>
        {/* Filters */}
        <FilterBar>
          <Select
            label="Opportunity"
            fieldClassName="min-w-[220px]"
            value={opportunityId}
            placeholder="All opportunities"
            options={oppOptions}
            onChange={handleOpportunityChange}
          />

          <Select
            label="Status"
            fieldClassName="min-w-[180px]"
            value={status}
            placeholder="All statuses"
            options={APPLICATION_STATUS_OPTIONS}
            onChange={handleStatusChange}
          />
        </FilterBar>

        {/* Applications data */}
        <DataTable
          columns={columns}
          rows={asItems(data)}
          loading={loading}
          error={error}
          onRetry={reload}
          page={data?.page ?? page}
          limit={data?.limit ?? limit}
          total={data?.total ?? asItems(data).length}
          onPageChange={setPage}
          emptyTitle="No applications found"
          emptyText="Applications will appear here when students apply, or try a different filter."
        />
      </Card>
    </div>
  );
}

//testing