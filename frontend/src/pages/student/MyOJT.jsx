import { Link } from "react-router-dom";
import {
  Briefcase,
  Building2,
  CalendarDays,
  Clock3,
  GraduationCap,
  MapPin,
  UserRound,
} from "lucide-react";
import {
  Card,
  DataState,
  DataTable,
  EmptyState,
  PageHeader,
  ProgressRing,
  StatusBadge,
} from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import * as studentService from "../../services/studentService.js";
import { formatDateOnly } from "../../utils/formatDate.js";

function personLink(person) {
  if (!person) {
    return <span className="text-muted">Not assigned</span>;
  }

  if (person.email) {
    return (
      <a href={`mailto:${person.email}`} className="text-link">
        {person.name || person.email}
      </a>
    );
  }

  return <span className="text-body">{person.name || "—"}</span>;
}

function dateOrLabel(value) {
  return value ? formatDateOnly(value) : "Not set";
}

export default function MyOJT() {
  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() => studentService.getMyOjt());

  const current = data?.current;
  const awaitingAssignment = data?.awaitingAssignment;
  const pastPlacements = Array.isArray(data?.past) ? data.past : [];
  const hours = current?.hours;

  const pastColumns = [
    {
      key: "opportunity",
      header: "Opportunity",
      render: (placement) => placement.opportunity?.title || "—",
    },
    {
      key: "company",
      header: "Company",
      render: (placement) => placement.company?.name || "—",
    },
    {
      key: "period",
      header: "Period",
      render: (placement) => (
        <span>
          {dateOrLabel(placement.startDate)} – {dateOrLabel(placement.endDate)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (placement) => <StatusBadge status={placement.status} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="My OJT"
        subtitle="View your placement details and training hours."
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!data}
        emptyTitle="OJT information unavailable"
        emptyText="Your placement information could not be loaded."
      >
        <div className="grid gap-5">
          {current ? (
            <>
              <div className="grid gap-5 lg:grid-cols-2">
                <Card title="Current placement">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="m-0 text-lg font-bold text-heading">
                        {current.opportunity?.title || "OJT placement"}
                      </p>
                      <p className="mb-0 mt-1 flex items-center gap-2 text-sm text-body">
                        <Building2
                          size={16}
                          className="shrink-0 text-link"
                          aria-hidden="true"
                        />
                        <span>{current.company?.name || "—"}</span>
                      </p>
                    </div>

                    <StatusBadge status={current.status} />
                  </div>

                  {(current.opportunity?.location ||
                    current.opportunity?.mode) && (
                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-body">
                      {current.opportunity?.location && (
                        <span className="inline-flex items-center gap-2">
                          <MapPin
                            size={16}
                            className="text-muted"
                            aria-hidden="true"
                          />
                          {current.opportunity.location}
                        </span>
                      )}

                      {current.opportunity?.mode && (
                        <span className="inline-flex items-center gap-2">
                          <Briefcase
                            size={16}
                            className="text-muted"
                            aria-hidden="true"
                          />
                          {current.opportunity.mode}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="mb-1 flex items-center gap-2 text-caption font-semibold text-muted">
                        <GraduationCap size={16} aria-hidden="true" />
                        Mentor
                      </p>
                      <p className="m-0 text-sm">{personLink(current.mentor)}</p>
                      {current.mentor?.department && (
                        <p className="mb-0 mt-1 text-caption text-muted">
                          {current.mentor.department}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="mb-1 flex items-center gap-2 text-caption font-semibold text-muted">
                        <UserRound size={16} aria-hidden="true" />
                        Supervisor
                      </p>
                      <p className="m-0 text-sm">
                        {personLink(current.supervisor)}
                      </p>
                      {current.supervisor?.designation && (
                        <p className="mb-0 mt-1 text-caption text-muted">
                          {current.supervisor.designation}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="mb-1 flex items-center gap-2 text-caption font-semibold text-muted">
                        <CalendarDays size={16} aria-hidden="true" />
                        Start date
                      </p>
                      <p className="m-0 text-sm text-body">
                        {dateOrLabel(current.startDate)}
                      </p>
                    </div>

                    <div>
                      <p className="mb-1 flex items-center gap-2 text-caption font-semibold text-muted">
                        <CalendarDays size={16} aria-hidden="true" />
                        End date
                      </p>
                      <p className="m-0 text-sm text-body">
                        {dateOrLabel(current.endDate)}
                      </p>
                    </div>
                  </div>

                  {current.status === "Terminated" &&
                    current.terminateReason && (
                      <div className="mt-5 rounded-md border border-danger-dot bg-danger-bg p-4">
                        <p className="mb-1 text-sm font-semibold text-danger-text">
                          Termination reason
                        </p>
                        <p className="m-0 text-sm text-danger-text">
                          {current.terminateReason}
                        </p>
                      </div>
                    )}

                  <div className="mt-5 flex flex-wrap gap-3 border-t border-line pt-4">
                    <Link
                      to={PATHS.STUDENT.ATTENDANCE}
                      className="btn btn-secondary"
                    >
                      View attendance
                    </Link>
                    <Link
                      to={PATHS.STUDENT.WEEKLY_DIARY}
                      className="btn btn-secondary"
                    >
                      View weekly diary
                    </Link>
                  </div>
                </Card>

                <Card title="Training hours">
                  {hours ? (
                    <div className="flex flex-wrap items-center gap-6">
                      <ProgressRing
                        value={hours.approved}
                        max={hours.required}
                        caption="approved"
                      />

                      <div className="grid gap-3 text-sm text-body">
                        <p className="m-0">
                          <span className="font-semibold text-heading">
                            Approved:
                          </span>{" "}
                          {hours.approved} / {hours.required} hours
                        </p>
                        <p className="m-0 flex items-center gap-2">
                          <Clock3
                            size={16}
                            className="text-muted"
                            aria-hidden="true"
                          />
                          <span>
                            <span className="font-semibold text-heading">
                              Pending:
                            </span>{" "}
                            {hours.pending} hours
                          </span>
                        </p>
                        <p className="m-0">
                          <span className="font-semibold text-heading">
                            Remaining:
                          </span>{" "}
                          {hours.remaining} hours
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="m-0 text-sm text-muted">
                      Training hour information is not available yet.
                    </p>
                  )}
                </Card>
              </div>
            </>
          ) : awaitingAssignment ? (
            <Card title="Waiting for mentor assignment">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="m-0 font-semibold text-heading">
                    {awaitingAssignment.opportunity?.title || "Accepted offer"}
                  </p>
                  {awaitingAssignment.company?.name && (
                    <p className="mb-0 mt-1 text-sm text-body">
                      {awaitingAssignment.company.name}
                    </p>
                  )}
                  <p className="mb-0 mt-3 text-sm text-body">
                    {awaitingAssignment.message}
                  </p>
                </div>

                <StatusBadge status={awaitingAssignment.status} />
              </div>
            </Card>
          ) : (
            <Card>
              <EmptyState
                icon={Briefcase}
                title="No placement yet"
                text="Once you are assigned to an OJT, the details will appear here."
              />
            </Card>
          )}

          <Card title="Past placements">
            <DataTable
              columns={pastColumns}
              rows={pastPlacements}
              emptyTitle="No past placements"
              emptyText="Completed or previous placements will appear here."
            />
          </Card>
        </div>
      </DataState>
    </div>
  );
}