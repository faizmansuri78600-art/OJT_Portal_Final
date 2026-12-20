import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  Building2,
  CalendarDays,
  Clock3,
  MapPin,
  Users,
} from "lucide-react";
import {
  Button,
  Card,
  DataState,
  FilterBar,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  StatusBadge,
} from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { PATHS, buildPath } from "../../routes/paths.js";
import * as studentService from "../../services/studentService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

const EMPTY_FILTERS = {
  keyword: "",
  location: "",
  mode: "",
  duration: "",
  skills: "",
};

const EMPTY_TEXT_FILTERS = {
  keyword: "",
  location: "",
  duration: "",
  skills: "",
};

const MODE_OPTIONS = [
  { value: "onsite", label: "Onsite" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
];

function displayMode(mode) {
  if (!mode) return "";
  return mode.charAt(0).toUpperCase() + mode.slice(1);
}

export default function BrowseOpportunities() {
  const pagination = usePagination(10);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedTextFilters, setDebouncedTextFilters] =
    useState(EMPTY_TEXT_FILTERS);

  // Debounce text filters so each keystroke does not call the backend.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedTextFilters({
        keyword: filters.keyword.trim(),
        location: filters.location.trim(),
        duration: filters.duration.trim(),
        skills: filters.skills.trim(),
      });
    }, 400);

    return () => window.clearTimeout(timer);
  }, [filters.keyword, filters.location, filters.duration, filters.skills]);

  const requestParams = useMemo(() => {
    const params = {
      page: pagination.page,
      limit: pagination.limit,
    };

    for (const [key, value] of Object.entries(debouncedTextFilters)) {
      if (value) params[key] = value;
    }

    if (filters.mode) params.mode = filters.mode;

    return params;
  }, [debouncedTextFilters, filters.mode, pagination.page, pagination.limit]);

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(
    () => studentService.listOpportunities(requestParams),
    [requestParams]
  );

  const opportunities = asItems(data);

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
    pagination.setPage(1);
  }

  function clearFilters() {
    setFilters({ ...EMPTY_FILTERS });
    setDebouncedTextFilters({ ...EMPTY_TEXT_FILTERS });
    pagination.setPage(1);
  }

  const hasFilters = Object.values(filters).some((value) => value !== "");

  return (
    <div>
      <PageHeader
        title="Browse OJT"
        subtitle="Explore available on-the-job training opportunities."
      />

      <Card>
        <FilterBar>
          <SearchInput
            label="Search opportunities"
            placeholder="Search by title, description, or skill"
            value={filters.keyword}
            onChange={(value) => updateFilter("keyword", value)}
          />

          <Input
            label="Location"
            placeholder="Enter a location"
            value={filters.location}
            onChange={(event) => updateFilter("location", event.target.value)}
            fieldClassName="w-full sm:w-44"
          />

          <Select
            label="Mode"
            value={filters.mode}
            onChange={(event) => updateFilter("mode", event.target.value)}
            options={MODE_OPTIONS}
            placeholder="All modes"
            fieldClassName="w-full sm:w-40"
          />

          <Input
            label="Duration"
            placeholder="e.g. 2 months"
            value={filters.duration}
            onChange={(event) => updateFilter("duration", event.target.value)}
            fieldClassName="w-full sm:w-40"
          />

          <Input
            label="Skills"
            placeholder="e.g. React, Java"
            hint="Separate skills with commas."
            value={filters.skills}
            onChange={(event) => updateFilter("skills", event.target.value)}
            fieldClassName="w-full sm:w-48"
          />

          <Button
            variant="secondary"
            size="sm"
            onClick={clearFilters}
            disabled={!hasFilters}
          >
            Clear filters
          </Button>
        </FilterBar>

        {!loading && !error && data && (
          <p className="mb-4 text-sm text-muted" aria-live="polite">
            {data.total} {data.total === 1 ? "opportunity" : "opportunities"} found
          </p>
        )}

        <DataState
          loading={loading}
          error={error}
          onRetry={reload}
          empty={opportunities.length === 0}
          emptyIcon={Briefcase}
          emptyTitle="No opportunities match your filters"
          emptyText="Try changing or clearing your search filters."
          emptyAction={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null
          }
        >
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {opportunities.map((opportunity) => (
              <Card
                key={idOf(opportunity)}
                hover
                className="flex h-full flex-col"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="m-0 text-h3 text-heading">
                      {opportunity.title}
                    </h2>
                    <p className="mb-0 mt-1 flex items-center gap-1.5 text-sm text-body">
                      <Building2
                        size={16}
                        className="shrink-0 text-link"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {opportunity.company?.name}
                        {opportunity.company?.city
                          ? ` · ${opportunity.company.city}`
                          : ""}
                      </span>
                    </p>
                  </div>

                  {opportunity.myApplication?.status && (
                    <StatusBadge status={opportunity.myApplication.status} />
                  )}
                </div>

                <div className="my-4 grid gap-2 text-sm text-body">
                  {opportunity.location && (
                    <p className="m-0 flex items-center gap-2">
                      <MapPin
                        size={16}
                        className="shrink-0 text-muted"
                        aria-hidden="true"
                      />
                      <span>{opportunity.location}</span>
                    </p>
                  )}

                  {opportunity.mode && (
                    <p className="m-0 flex items-center gap-2">
                      <Briefcase
                        size={16}
                        className="shrink-0 text-muted"
                        aria-hidden="true"
                      />
                      <span>{displayMode(opportunity.mode)}</span>
                    </p>
                  )}

                  {opportunity.duration && (
                    <p className="m-0 flex items-center gap-2">
                      <Clock3
                        size={16}
                        className="shrink-0 text-muted"
                        aria-hidden="true"
                      />
                      <span>{opportunity.duration}</span>
                    </p>
                  )}

                  {opportunity.lastDate && (
                    <p className="m-0 flex items-center gap-2">
                      <CalendarDays
                        size={16}
                        className="shrink-0 text-muted"
                        aria-hidden="true"
                      />
                      <span>Apply by {formatDateOnly(opportunity.lastDate)}</span>
                    </p>
                  )}

                  {Number.isFinite(opportunity.seatsLeft) && (
                    <p className="m-0 flex items-center gap-2">
                      <Users
                        size={16}
                        className="shrink-0 text-muted"
                        aria-hidden="true"
                      />
                      <span>
                        {opportunity.seatsLeft}{" "}
                        {opportunity.seatsLeft === 1 ? "seat" : "seats"} left
                      </span>
                    </p>
                  )}
                </div>

                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="badge badge-info">
                    {opportunity.isPaid ? "Paid" : "Unpaid"}
                  </span>

                  {(Array.isArray(opportunity.skills)
                    ? opportunity.skills.slice(0, 4)
                    : []
                  ).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-pill border border-line bg-surface-alt px-2.5 py-1 text-caption text-body"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="mt-auto border-t border-line pt-4">
                  <Link
                    to={buildPath(PATHS.STUDENT.OPPORTUNITY_DETAILS, {
                      id: idOf(opportunity),
                    })}
                    className="inline-flex min-h-11 items-center font-semibold text-link"
                  >
                    View details
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </DataState>

        {data && !loading && !error && (
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            onChange={pagination.setPage}
          />
        )}
      </Card>
    </div>
  );
}