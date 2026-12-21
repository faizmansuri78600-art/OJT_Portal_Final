import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  MapPin,
  Send,
  Users,
  Wallet,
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
  if (mode.toLowerCase() === "onsite") return "On-site";
  return mode.charAt(0).toUpperCase() + mode.slice(1);
}

function DetailTile({ icon: Icon, label, value }) {
  if (value === null || value === undefined || value === "") return null;

  return (
    <div className="flex min-w-0 items-start gap-3 rounded-md bg-surface-alt p-3">
      <Icon
        size={20}
        className="mt-0.5 shrink-0 text-link"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="m-0 text-caption font-semibold text-muted">{label}</p>
        <p className="mb-0 mt-1 break-words text-sm font-semibold text-heading">
          {value}
        </p>
      </div>
    </div>
  );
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

  async function submitApplication() {
    if (!id || !opportunity) return;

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

  if (loading) {
    return (
      <div>
        <PageHeader
          title="Opportunity Details"
          subtitle="Loading opportunity information."
        />
        <DataState loading />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader
          title="Opportunity Details"
          subtitle="Review the opportunity before applying."
          actions={
            <Link
              to={PATHS.STUDENT.BROWSE_OPPORTUNITIES}
              className="btn btn-secondary"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to Browse OJT
            </Link>
          }
        />
        <DataState error={error} onRetry={reload} />
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div>
        <PageHeader
          title="Opportunity not found"
          subtitle="This opportunity may no longer be available."
          actions={
            <Link
              to={PATHS.STUDENT.BROWSE_OPPORTUNITIES}
              className="btn btn-secondary"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to Browse OJT
            </Link>
          }
        />
        <DataState
          empty
          emptyTitle="Opportunity not found"
          emptyText="Return to Browse OJT and choose an available opportunity."
        />
      </div>
    );
  }

  const apply = opportunity.apply;
  const reasons = Array.isArray(apply?.reasons) ? apply.reasons : [];
  const existingApplication = apply?.myApplication;
  const canApply = apply?.canApply === true;
  const skills = Array.isArray(opportunity.skills)
    ? opportunity.skills.filter(Boolean)
    : [];

  const companyLocation = [
    opportunity.company?.city,
    opportunity.company?.state,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div>
      <PageHeader
        title="Opportunity Details"
        subtitle="View complete details and apply for this OJT opportunity."
        actions={
          <Link
            to={PATHS.STUDENT.BROWSE_OPPORTUNITIES}
            className="btn btn-secondary"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Browse OJT
          </Link>
        }
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)]">
        <div className="grid gap-5">
          <Card className="overflow-hidden p-0">
            <div className="flex flex-wrap items-center gap-4 border-b border-line bg-surface-alt p-5 sm:p-6">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-link">
                <Building2 size={38} aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="m-0 break-words text-xl font-bold text-heading sm:text-2xl">
                  {opportunity.title || "OJT opportunity"}
                </h2>
                <p className="mb-0 mt-1 text-base text-body">
                  {opportunity.company?.name || "Company"}
                </p>
              </div>

              {opportunity.status && (
                <StatusBadge status={opportunity.status} />
              )}
            </div>

            <div className="p-5 sm:p-6">
              <h3 className="mb-2 mt-0 text-base font-bold text-heading">
                Description
              </h3>
              <p className="m-0 whitespace-pre-line text-sm leading-6 text-body">
                {opportunity.description ||
                  "No description has been provided for this opportunity."}
              </p>

              <div className="mt-6">
                <h3 className="mb-3 mt-0 text-base font-bold text-heading">
                  Skills required
                </h3>
                {skills.length > 0 ? (
                  <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                    {skills.map((skill, index) => (
                      <li
                        key={`${skill}-${index}`}
                        className="rounded-pill bg-tint-blue-chip px-3 py-1.5 text-sm font-semibold text-heading"
                      >
                        {skill}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 text-sm text-muted">
                    No specific skills were listed for this opportunity.
                  </p>
                )}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <DetailTile
                  icon={BriefcaseBusiness}
                  label="Mode"
                  value={displayMode(opportunity.mode)}
                />
                <DetailTile
                  icon={MapPin}
                  label="Location"
                  value={opportunity.location}
                />
                <DetailTile
                  icon={Clock3}
                  label="Duration"
                  value={opportunity.duration}
                />
                <DetailTile
                  icon={Wallet}
                  label="Stipend"
                  value={
                    typeof opportunity.isPaid === "boolean"
                      ? opportunity.isPaid
                        ? "Paid"
                        : "Unpaid"
                      : ""
                  }
                />
                <DetailTile
                  icon={Users}
                  label="Seats available"
                  value={
                    Number.isFinite(opportunity.seatsLeft)
                      ? String(opportunity.seatsLeft)
                      : ""
                  }
                />
                <DetailTile
                  icon={CalendarDays}
                  label="Last date to apply"
                  value={
                    opportunity.lastDate
                      ? formatDateOnly(opportunity.lastDate)
                      : ""
                  }
                />
              </div>
            </div>
          </Card>

          <Card>
            <div className="mb-4 flex items-center gap-2 rounded-md bg-section-head px-4 py-3">
              <Building2 size={20} className="text-link" aria-hidden="true" />
              <h2 className="m-0 text-base font-bold text-heading">
                About the Company
              </h2>
            </div>

            <h3 className="m-0 text-lg font-bold text-heading">
              {opportunity.company?.name || "Company"}
            </h3>

            {companyLocation && (
              <p className="mb-0 mt-2 flex items-center gap-2 text-sm text-body">
                <MapPin size={17} className="text-link" aria-hidden="true" />
                {companyLocation}
              </p>
            )}

            {opportunity.company?.description && (
              <p className="mb-0 mt-3 whitespace-pre-line text-sm leading-6 text-body">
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
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}

            {!companyLocation &&
              !opportunity.company?.description &&
              !opportunity.company?.website && (
                <p className="mb-0 mt-2 text-sm text-muted">
                  Additional company information is not available.
                </p>
              )}
          </Card>
        </div>

        <aside className="grid gap-5 xl:sticky xl:top-4">
          <Card>
            <div className="mb-4 flex items-center gap-2 rounded-md bg-section-head px-4 py-3">
              <CheckCircle2
                size={20}
                className="text-link"
                aria-hidden="true"
              />
              <h2 className="m-0 text-base font-bold text-heading">
                Application Eligibility
              </h2>
            </div>

            {existingApplication ? (
              <div className="rounded-md border border-info-dot/30 bg-info-bg p-4">
                <p className="mb-3 mt-0 text-sm text-info-text">
                  You already have an application for this opportunity.
                </p>
                <StatusBadge status={existingApplication.status} />
                <Link
                  to={PATHS.STUDENT.MY_APPLICATIONS}
                  className="mt-3 inline-flex min-h-10 items-center font-semibold text-link"
                >
                  View my applications
                </Link>
              </div>
            ) : canApply ? (
              <div className="flex items-start gap-3 rounded-md border border-success-dot/30 bg-success-bg p-4 text-sm text-success-text">
                <CheckCircle2
                  size={19}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <p className="m-0">You can apply for this opportunity.</p>
              </div>
            ) : (
              <div
                className="rounded-md border border-warning-dot/30 bg-warning-bg p-4 text-sm text-warning-text"
                role="status"
              >
                <p className="mb-2 font-semibold">You cannot apply yet:</p>
                {reasons.length > 0 ? (
                  <ul className="m-0 list-disc space-y-1 pl-5">
                    {reasons.map((reason, index) => (
                      <li key={`${reason.code || "reason"}-${index}`}>
                        {reason.message}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0">
                    The server has not confirmed your eligibility.
                  </p>
                )}
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-4 flex items-center gap-2 rounded-md bg-section-head px-4 py-3">
              <FileText size={20} className="text-link" aria-hidden="true" />
              <h2 className="m-0 text-base font-bold text-heading">
                Apply for this Opportunity
              </h2>
            </div>

            <Textarea
              label="Cover note (optional)"
              value={coverNote}
              onChange={(event) => setCoverNote(event.target.value)}
              maxLength={500}
              rows={5}
              hint={`${coverNote.length}/500 characters`}
              disabled={!canApply || Boolean(existingApplication) || submitting}
              placeholder="Write a short note about your interest in this opportunity."
            />

            <Button
              type="button"
              icon={Send}
              className="w-full"
              onClick={() => setConfirmOpen(true)}
              disabled={!canApply || Boolean(existingApplication) || submitting}
              loading={submitting}
            >
              Apply Now
            </Button>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit your application?"
        message={`Your application for ${
          opportunity.title || "this opportunity"
        } will be sent to the company.`}
        confirmLabel="Submit application"
        onClose={() => setConfirmOpen(false)}
        onConfirm={submitApplication}
      />
    </div>
  );
}