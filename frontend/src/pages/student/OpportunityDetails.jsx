import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Clock3,
  MapPin,
  Users,
  Wallet,
  ExternalLink,
} from "lucide-react";
import {
  Button,
  Card,
  ConfirmDialog,
  DataState,
  PageHeader,
  StatusBadge,
  Textarea,
  useToast,
} from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import * as studentService from "../../services/studentService.js";
import { getErrorMessage } from "../../services/api.js";
import { formatDateOnly } from "../../utils/formatDate.js";

function displayMode(mode) {
  if (!mode) return "";
  return mode.charAt(0).toUpperCase() + mode.slice(1);
}

export default function OpportunityDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [coverNote, setCoverNote] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    data: opportunity,
    loading,
    error,
    reload,
  } = useFetch(() => studentService.getOpportunity(id), [id]);

  const apply = opportunity?.apply;
  const reasons = Array.isArray(apply?.reasons) ? apply.reasons : [];
  const existingApplication = apply?.myApplication;
  const canApply = apply?.canApply === true && !existingApplication;

  async function submitApplication() {
    setSubmitting(true);

    try {
      const body = { opportunityId: id };
      if (coverNote.trim()) body.coverNote = coverNote.trim();

      await studentService.applyToOpportunity(body);
      toast.success("Your application was submitted.");
      setConfirmOpen(false);
      navigate(PATHS.STUDENT.MY_APPLICATIONS);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={opportunity?.title || "Opportunity Details"}
        subtitle={
          opportunity?.company?.name
            ? `Opportunity at ${opportunity.company.name}`
            : "Review the opportunity details before applying."
        }
        actions={
          <Link
            to={PATHS.STUDENT.BROWSE_OPPORTUNITIES}
            className="btn btn-secondary"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to opportunities
          </Link>
        }
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!opportunity}
        emptyTitle="Opportunity not found"
        emptyText="This opportunity may no longer be available."
      >
        <div className="grid gap-5">
          <Card title="Opportunity details">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="m-0 text-h2 text-heading">{opportunity.title}</h2>
                <p className="mb-0 mt-2 flex items-center gap-2 text-body">
                  <Building2
                    size={18}
                    className="shrink-0 text-link"
                    aria-hidden="true"
                  />
                  <span>{opportunity.company?.name}</span>
                </p>
              </div>

              {opportunity.status && (
                <StatusBadge status={opportunity.status} />
              )}
            </div>

            {opportunity.description && (
              <p className="mb-0 mt-5 whitespace-pre-line text-body">
                {opportunity.description}
              </p>
            )}

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {opportunity.location && (
                <div className="flex items-start gap-2 text-sm text-body">
                  <MapPin
                    size={17}
                    className="mt-0.5 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                  <span>{opportunity.location}</span>
                </div>
              )}

              {opportunity.mode && (
                <div className="flex items-start gap-2 text-sm text-body">
                  <Building2
                    size={17}
                    className="mt-0.5 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                  <span>{displayMode(opportunity.mode)}</span>
                </div>
              )}

              {opportunity.duration && (
                <div className="flex items-start gap-2 text-sm text-body">
                  <Clock3
                    size={17}
                    className="mt-0.5 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                  <span>{opportunity.duration}</span>
                </div>
              )}

              {opportunity.lastDate && (
                <div className="flex items-start gap-2 text-sm text-body">
                  <CalendarDays
                    size={17}
                    className="mt-0.5 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                  <span>Apply by {formatDateOnly(opportunity.lastDate)}</span>
                </div>
              )}

              {Number.isFinite(opportunity.seatsLeft) && (
                <div className="flex items-start gap-2 text-sm text-body">
                  <Users
                    size={17}
                    className="mt-0.5 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                  <span>
                    {opportunity.seatsLeft}{" "}
                    {opportunity.seatsLeft === 1 ? "seat" : "seats"} left
                  </span>
                </div>
              )}

              {typeof opportunity.isPaid === "boolean" && (
                <div className="flex items-start gap-2 text-sm text-body">
                  <Wallet
                    size={17}
                    className="mt-0.5 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                  <span>{opportunity.isPaid ? "Paid" : "Unpaid"}</span>
                </div>
              )}
            </div>

            {Array.isArray(opportunity.skills) &&
              opportunity.skills.length > 0 && (
                <div className="mt-5">
                  <h3 className="mb-2 text-h3 text-heading">Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {opportunity.skills.map((skill, index) => (
                      <span
                        key={`${skill}-${index}`}
                        className="rounded-pill border border-line bg-surface-alt px-3 py-1.5 text-sm text-body"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
          </Card>

          <Card title="About the company">
            <p className="m-0 text-base font-semibold text-heading">
              {opportunity.company?.name}
            </p>

            {(opportunity.company?.city || opportunity.company?.state) && (
              <p className="mb-0 mt-2 flex items-center gap-2 text-sm text-body">
                <MapPin size={16} className="text-muted" aria-hidden="true" />
                {[opportunity.company.city, opportunity.company.state]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            )}

            {opportunity.company?.description && (
              <p className="mb-0 mt-3 whitespace-pre-line text-sm text-body">
                {opportunity.company.description}
              </p>
            )}

            {opportunity.company?.website && (
              <a
                href={opportunity.company.website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-link"
              >
                Visit company website
                <ExternalLink size={15} aria-hidden="true" />
              </a>
            )}
          </Card>

          <Card title="Apply">
            {existingApplication && (
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <p className="m-0 text-sm text-body">
                  You already have an application for this opportunity.
                </p>
                <StatusBadge status={existingApplication.status} />
                <Link
                  to={PATHS.STUDENT.MY_APPLICATIONS}
                  className="font-semibold text-link"
                >
                  View my applications
                </Link>
              </div>
            )}

            {!canApply && !existingApplication && (
              <div
                className="mb-4 rounded-md border border-warning-dot bg-warning-bg p-4 text-sm text-warning-text"
                role="status"
              >
                <p className="mb-2 font-semibold">
                  You cannot apply for this opportunity yet:
                </p>

                {reasons.length > 0 ? (
                  <ul className="mb-0 mt-0 list-disc space-y-1 pl-5">
                    {reasons.map((reason, index) => (
                      <li key={`${reason.code}-${index}`}>
                        {reason.message}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mb-0">
                    The server has not confirmed that you can apply.
                  </p>
                )}
              </div>
            )}

            <Textarea
              label="Cover note (optional)"
              value={coverNote}
              onChange={(event) => setCoverNote(event.target.value)}
              maxLength={500}
              rows={4}
              hint={`${coverNote.length}/500 characters`}
              disabled={!canApply || submitting}
            />

            <Button
              onClick={() => setConfirmOpen(true)}
              disabled={!canApply || submitting}
              loading={submitting}
            >
              Apply Now
            </Button>
          </Card>
        </div>
      </DataState>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit your application?"
        message={`Your application for ${opportunity?.title || "this opportunity"} will be sent to the company.`}
        confirmLabel="Submit application"
        onClose={() => setConfirmOpen(false)}
        onConfirm={submitApplication}
      />
    </div>
  );
}