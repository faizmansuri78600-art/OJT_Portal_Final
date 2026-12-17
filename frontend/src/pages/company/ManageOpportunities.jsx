
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Briefcase,
  CheckCircle2,
  Clock3,
  FileEdit,
  Pencil,
  Plus,
  Send,
  XCircle,
  Eye,
  Trash2,
} from "lucide-react";

import {
  Button,
  Card,
  ConfirmDialog,
  DataState,
  DataTable,
  FilterBar,
  IconButton,
  PageHeader,
  SearchInput,
  Select,
  StatCard,
  useToast,
} from "../../components/common";

import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";

import { buildPath, PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";

import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

const STATUS_OPTIONS = [
  { value: "", label: "All Status" },
  { value: "Open", label: "Active" },
  { value: "Draft", label: "Draft" },
  { value: "Closed", label: "Closed" },
];

const MODE_OPTIONS = [
  { value: "", label: "All Modes" },
  { value: "onsite", label: "Onsite" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
];

const MODE_STYLES = {
  onsite: "bg-tint-blue-chip text-tint-blue-icon",
  remote: "bg-tint-purple-chip text-tint-purple-icon",
  hybrid: "bg-tint-green-chip text-tint-green-icon",
};

const STATUS_STYLES = {
  Open: "bg-tint-green-chip text-tint-green-icon",
  Draft: "bg-tint-purple-chip text-tint-purple-icon",
  Closed: "bg-surface-alt text-muted",
};

export default function ManageOpportunities() {
  const navigate = useNavigate();
  const toast = useToast();

  const pg = usePagination(5);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState("");
  const [closing, setClosing] = useState(null);
  const [busyId, setBusyId] = useState(null);

  // Dashboard statistics from backend
  const dashboard = useFetch(
    () => companyService.getCompanyDashboard()
  );

  // Opportunities from backend
  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(
    () =>
      companyService.listMyOpportunities({
        ...(status ? { status } : {}),
        page: pg.page,
        limit: pg.limit,
      }),
    [status, pg.page]
  );

  const opportunities = asItems(data);

  // Local search and mode filtering
  const filteredRows = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return opportunities
      .filter((row) => {
        const matchesSearch =
          !keyword ||
          String(row.title || "")
            .toLowerCase()
            .includes(keyword) ||
          String(idOf(row) || "")
            .toLowerCase()
            .includes(keyword);

        const matchesMode =
          !mode ||
          String(row.mode || "").toLowerCase() === mode;

        return matchesSearch && matchesMode;
      })
      .map((row, index) => ({
        ...row,
        displayNumber:
          (pg.page - 1) * pg.limit + index + 1,
      }));
  }, [opportunities, search, mode, pg.page, pg.limit]);

  // Status counts from backend dashboard
  const counts =
    dashboard.data?.opportunitiesByStatus || {};

  const total =
    Number(counts.Draft || 0) +
    Number(counts.Open || 0) +
    Number(counts.Closed || 0);

  const handleStatusChange = (event) => {
    setStatus(event.target.value);
    pg.reset();
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    pg.reset();
  };

  const handleModeChange = (event) => {
    setMode(event.target.value);
    pg.reset();
  };

  // Publish a Draft opportunity
  const handlePublish = async (row) => {
    const id = idOf(row);

    if (!id || busyId) return;

    setBusyId(id);

    try {
      await companyService.publishOpportunity(id);

      toast.success("Opportunity published successfully.");

      await Promise.all([
        reload(),
        dashboard.reload(),
      ]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  // Close an active opportunity
  const handleClose = async () => {
    if (!closing) return;

    const id = idOf(closing);

    if (!id || busyId) return;

    setBusyId(id);

    try {
      await companyService.closeOpportunity(id);

      toast.success("Opportunity closed successfully.");

      setClosing(null);

      await Promise.all([
        reload(),
        dashboard.reload(),
      ]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  // Table columns
  const columns = [
    {
      key: "displayNumber",
      header: "#",
    },
    {
      key: "title",
      header: "Opportunity Title",
      render: (row) => (
        <span className="font-semibold text-heading">
          {row.title || "-"}
        </span>
      ),
    },
    {
      key: "mode",
      header: "Mode",
      render: (row) => {
        const value = String(row.mode || "").toLowerCase();

        return (
          <span
            className={`inline-flex rounded-pill px-3 py-1 text-xs font-bold capitalize ${
              MODE_STYLES[value] ||
              "bg-surface-alt text-body"
            }`}
          >
            {row.mode || "-"}
          </span>
        );
      },
    },
    {
      key: "seats",
      header: "Positions",
      render: (row) => row.seats ?? 0,
    },
    {
      key: "applicantCount",
      header: "Applications",
      render: (row) => row.applicantCount ?? 0,
    },
    {
      key: "postedOn",
      header: "Posted On",
      render: (row) => formatDateOnly(row.postedOn),
    },
    {
      key: "lastDate",
      header: "Deadline",
      render: (row) => formatDateOnly(row.lastDate),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={`inline-flex rounded-pill px-3 py-1 text-xs font-bold ${
            STATUS_STYLES[row.status] ||
            "bg-surface-alt text-body"
          }`}
        >
          {row.status === "Open"
            ? "Active"
            : row.status || "-"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      render: (row) => (
        <div className="flex items-center gap-2">
          {/* View: no separate opportunity-detail endpoint/page is defined */}
          <IconButton
            icon={Eye}
            label="Opportunity details are not available"
            disabled
            className="bg-tint-blue-bg text-tint-blue-icon opacity-60"
          />

          {/* Edit */}
          {(row.status === "Draft" ||
            row.status === "Open") && (
            <IconButton
              icon={Pencil}
              label={`Edit ${row.title}`}
              disabled={Boolean(busyId)}
              className="bg-surface-alt text-heading hover:bg-tint-blue-bg"
              onClick={() =>
                navigate(
                  buildPath(
                    PATHS.COMPANY.EDIT_OPPORTUNITY,
                    { id: idOf(row) }
                  )
                )
              }
            />
          )}

          {/* Close active opportunity */}
          {row.status === "Open" && (
            <IconButton
              icon={XCircle}
              label={`Close ${row.title}`}
              disabled={Boolean(busyId)}
              className="bg-tint-pink-bg text-tint-pink-icon"
              onClick={() => setClosing(row)}
            />
          )}

          {/* Publish draft */}
          {row.status === "Draft" && (
            <IconButton
              icon={Send}
              label={`Publish ${row.title}`}
              disabled={Boolean(busyId)}
              className="bg-tint-green-bg text-tint-green-icon"
              onClick={() => handlePublish(row)}
            />
          )}

          {/* Delete is unavailable in the backend */}
          <IconButton
            icon={Trash2}
            label="Deletion is unavailable"
            disabled
            className="bg-tint-pink-bg text-tint-pink-icon opacity-60"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Page title */}
      <PageHeader
        title="Manage Opportunities"
        subtitle="Create, edit and track your internship opportunities."
        actions={
          <Button
            icon={Plus}
            onClick={() =>
              navigate(PATHS.COMPANY.POST_OPPORTUNITY)
            }
          >
            Post Opportunity
          </Button>
        }
      />

      {/* Statistics cards */}
      <DataState
        loading={dashboard.loading}
        error={dashboard.error}
        onRetry={dashboard.reload}
        empty={!dashboard.data}
        emptyTitle="Dashboard statistics unavailable"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            tone="blue"
            icon={Briefcase}
            label="Total Opportunities"
            value={total}
          />

          <StatCard
            tone="green"
            icon={CheckCircle2}
            label="Active"
            value={counts.Open ?? 0}
          />

          <StatCard
            tone="purple"
            icon={FileEdit}
            label="Draft"
            value={counts.Draft ?? 0}
          />

          <StatCard
            tone="pink"
            icon={Clock3}
            label="Closed"
            value={counts.Closed ?? 0}
          />
        </div>
      </DataState>

      {/* Search, filters and table */}
      <Card>
        <FilterBar>
          <SearchInput
            value={search}
            onChange={handleSearchChange}
            placeholder="Search by title or ID..."
            label="Search opportunities"
          />

          <div className="w-full sm:w-44">
            <Select
              aria-label="Filter by status"
              value={status}
              onChange={handleStatusChange}
              options={STATUS_OPTIONS}
            />
          </div>

          <div className="w-full sm:w-44">
            <Select
              aria-label="Filter by mode"
              value={mode}
              onChange={handleModeChange}
              options={MODE_OPTIONS}
            />
          </div>
        </FilterBar>

        {/* Opportunities table */}
        <DataTable
          columns={columns}
          rows={filteredRows}
          loading={loading}
          error={error}
          onRetry={reload}
          page={data?.page ?? pg.page}
          limit={data?.limit ?? pg.limit}
          total={data?.total ?? 0}
          onPageChange={
            search.trim() || mode
              ? undefined
              : pg.setPage
          }
          emptyTitle="No opportunities found"
          emptyText={
            search || mode
              ? "No opportunities match your current filters on this page."
              : "Post your first opportunity to start receiving applications."
          }
        />
      </Card>

      {/* Close opportunity confirmation */}
      <ConfirmDialog
        open={Boolean(closing)}
        title="Close Opportunity"
        danger
        confirmLabel="Close Opportunity"
        message={`Students will no longer be able to apply to "${closing?.title}". Existing applications will remain unchanged.`}
        onConfirm={handleClose}
        onClose={() => setClosing(null)}
      />
    </div>
  );
}
