
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  Clock,
  Code2,
  Download,
  FileText,
  GraduationCap,
  Info,
  Phone,
  Play,
  Star,
  Users,
  XCircle,
} from "lucide-react";

import {
  Avatar,
  Button,
  Card,
  DataState,
  StatusBadge,
  useToast,
} from "../../components/common";

import { openCompanyFile } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { cn } from "../../utils/cn.js";
import { formatDateOnly, todayIST } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/applications/:id
// GET   /company/applications/:id -> application + student{...} + opportunity{...}
// PATCH /company/applications/:id/status  { status: "Under Review" | "Selected" | "Rejected", reason? }
// Allowed moves: Applied -> Under Review | Rejected, Under Review -> Selected | Rejected

const ALLOWED = {
  Applied: ["Under Review", "Rejected"],
  "Under Review": ["Selected", "Rejected"],
};

function opportunityView(opp) {
  if (opp?.status === "Open") {
    return opp.lastDate && opp.lastDate < todayIST()
      ? "Expired"
      : "Active";
  }
  return opp?.status;
}

function InfoRow({ icon: Icon, label, children, className }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-surface-alt text-link">
        <Icon size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="m-0 text-sm font-bold text-heading">{label}</p>
        <p className="m-0 text-sm text-body">{children || "-"}</p>
      </div>
    </div>
  );
}

function DetailLine({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
      <Icon size={18} className="flex-none text-body" aria-hidden="true" />
      <span className="w-40 flex-none text-sm font-bold text-heading">
        {label}
      </span>
      <span className="min-w-0 flex-1 text-sm text-body">
        {children || "-"}
      </span>
    </div>
  );
}

export default function ApplicantDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const {
    data: app,
    loading,
    error,
    reload,
  } = useFetch(() => companyService.getApplication(id), [id]);

  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [busy, setBusy] = useState(null);

  const student = app?.student;
  const opp = app?.opportunity;
  const allowed = ALLOWED[app?.status] || [];
  const seatsFull = opp
    ? (opp.seatsFilled ?? 0) >= (opp.seats ?? 0)
    : false;
  const oppView = opportunityView(opp);

  const move = async (status) => {
    const body = { status };

    if (status === "Rejected") {
      const text = reason.trim();

      if (text.length < 3) {
        return setReasonError(
          "Enter a reason (at least 3 characters) to reject."
        );
      }

      if (text.length > 500) {
        return setReasonError(
          "The reason can be at most 500 characters."
        );
      }

      body.reason = text;
    }

    setReasonError("");
    setBusy(status);

    try {
      await companyService.changeApplicationStatus(id, body);

      toast.success(
        status === "Rejected"
          ? "Application rejected"
          : status === "Selected"
            ? "Student selected. The offer has been sent."
            : "Moved to Under Review"
      );

      setReason("");
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }

    return undefined;
  };

  const openResume = async () => {
    try {
      await openCompanyFile(student?.resumeUrl);
    } catch (err) {
      toast.error(
        getErrorMessage(err, "Could not open the resume.")
      );
    }
  };

  const goBack = () => navigate(PATHS.COMPANY.APPLICATIONS);

  return (
    <div>
      {/* Header: title left, Back button right */}
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="m-0">Applicant Detail</h1>
          <p className="mb-0 mt-1 text-sm text-muted">
            View the student's profile, application details, and take an action.
          </p>
        </div>

        <Button
          variant="secondary"
          icon={ArrowLeft}
          onClick={goBack}
          className="flex-none"
        >
          Back to Applications
        </Button>
      </div>

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!app}
        emptyIcon={FileText}
        emptyTitle="Application not found"
        emptyText="It may have been removed, or it belongs to another company."
      >
        {app && (
          <div className="flex flex-col gap-5">
            <div className="grid gap-5 lg:grid-cols-2">
              <Card title="Student Profile">
                <div className="flex flex-wrap items-start gap-4">
                  <Avatar name={student?.name || ""} size={88} />

                  <div className="min-w-0 flex-1">
                    <h2 className="m-0 text-h3 text-heading">
                      {student?.name || "-"}
                    </h2>

                    <p className="m-0 mt-1 text-sm text-body">
                      {[student?.department, student?.year]
                        .filter(Boolean)
                        .join(" – ") || "-"}
                    </p>

                    {student?.rollNumber && (
                      <span className="mt-2 inline-flex rounded-pill bg-tint-blue-chip px-3 py-1 text-caption font-semibold text-tint-blue-icon">
                        Roll No: {student.rollNumber}
                      </span>
                    )}
                  </div>

                  <Button
                    variant="secondary"
                    icon={Download}
                    disabled={!student?.resumeUrl}
                    onClick={openResume}
                  >
                    View Resume
                  </Button>
                </div>

                <div className="mt-5 grid gap-x-6 gap-y-4 border-t border-line pt-4 sm:grid-cols-2">
                  <InfoRow icon={GraduationCap} label="Department">
                    {student?.department}
                  </InfoRow>

                  <InfoRow icon={Calendar} label="Year">
                    {student?.year}
                  </InfoRow>

                  <InfoRow icon={Star} label="CGPA">
                    {student?.cgpa}
                  </InfoRow>

                  <InfoRow icon={Phone} label="Phone">
                    {student?.phone}
                  </InfoRow>
                </div>

                <div className="mt-4 flex items-start gap-3 border-t border-line pt-4">
                  <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-surface-alt text-link">
                    <Code2 size={20} aria-hidden="true" />
                  </span>

                  <div className="min-w-0">
                    <p className="m-0 text-sm font-bold text-heading">
                      Skills
                    </p>

                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {(student?.skills || []).map((s) => (
                        <span
                          key={s}
                          className="rounded-pill bg-tint-blue-chip px-3 py-1 text-caption text-tint-blue-icon"
                        >
                          {s}
                        </span>
                      ))}

                      {!student?.skills?.length && (
                        <span className="text-sm text-muted">
                          No skills listed.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Card>

              <Card title="Application">
                <DetailLine icon={Briefcase} label="Applied Opportunity">
                  {opp?.title}
                </DetailLine>

                <DetailLine icon={Users} label="Seats">
                  <span className="flex flex-wrap items-center gap-x-8 gap-y-1">
                    <span>{opp?.seats ?? "-"}</span>
                    <span>
                      <span className="mr-3 font-bold text-heading">
                        Seats Filled
                      </span>
                      {opp?.seatsFilled ?? 0}
                    </span>
                  </span>
                </DetailLine>

                <DetailLine icon={Play} label="Opportunity Status">
                  {oppView && (
                    <StatusBadge
                      status={oppView === "Active" ? "Open" : oppView}
                      label={oppView}
                    />
                  )}
                </DetailLine>

                <DetailLine icon={Calendar} label="Last Date">
                  {formatDateOnly(opp?.lastDate)}
                </DetailLine>

                <div className="pt-3">
                  <p className="m-0 mb-2 flex items-center gap-3 text-sm font-bold text-heading">
                    <FileText
                      size={18}
                      className="text-body"
                      aria-hidden="true"
                    />
                    Cover Note
                  </p>

                  <div className="whitespace-pre-line rounded-md border border-line bg-surface-alt p-3 text-sm text-body">
                    {app.coverNote ||
                      "The student did not add a cover note."}
                  </div>
                </div>
              </Card>
            </div>

            <Card>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="m-0 flex flex-wrap items-center gap-3 text-h3 text-heading">
                    Status Actions
                    <StatusBadge status={app.status} />
                  </h2>

                  <p className="mb-0 mt-1 text-sm text-muted">
                    Review the application and update its status.
                  </p>
                </div>

                <p className="m-0 inline-flex items-center gap-2 rounded-pill bg-info-bg px-4 py-2 text-sm text-info-text">
                  <Info size={16} aria-hidden="true" />
                  Selection is unavailable when all seats are filled.
                </p>
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
                <div>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="secondary"
                      icon={Clock}
                      loading={busy === "Under Review"}
                      disabled={
                        !allowed.includes("Under Review") ||
                        Boolean(busy)
                      }
                      className="border-info-dot/40 bg-info-bg text-info-text hover:bg-info-bg"
                      onClick={() => move("Under Review")}
                    >
                      Under Review
                    </Button>

                    <Button
                      variant="secondary"
                      icon={Check}
                      loading={busy === "Selected"}
                      disabled={
                        !allowed.includes("Selected") ||
                        seatsFull ||
                        Boolean(busy)
                      }
                      title={
                        seatsFull ? "All seats are filled" : undefined
                      }
                      className="border-success-dot/40 bg-success-bg text-success-text hover:bg-success-bg"
                      onClick={() => move("Selected")}
                    >
                      Select
                    </Button>

                    <Button
                      variant="secondary"
                      icon={XCircle}
                      loading={busy === "Rejected"}
                      disabled={
                        !allowed.includes("Rejected") ||
                        Boolean(busy)
                      }
                      className="border-danger-dot/40 bg-danger-bg text-danger-text hover:bg-danger-bg"
                      onClick={() => move("Rejected")}
                    >
                      Reject
                    </Button>
                  </div>

                  {allowed.length === 0 && (
                    <p className="mb-0 mt-3 text-sm text-muted">
                      No further action is possible. This application is{" "}
                      {app.status}.
                    </p>
                  )}

                  {app.rejectReason && (
                    <p className="mb-0 mt-3 text-sm text-body">
                      <span className="font-bold text-heading">
                        Reject reason:
                      </span>{" "}
                      {app.rejectReason}
                    </p>
                  )}
                </div>

                <div className="lg:border-l lg:border-line lg:pl-6">
                  <label htmlFor="reject-reason" className="label">
                    Reject Reason{" "}
                    <span className="text-danger-text">*</span>
                  </label>

                  <input
                    id="reject-reason"
                    className={cn(
                      "input",
                      reasonError && "input-error"
                    )}
                    value={reason}
                    maxLength={500}
                    disabled={!allowed.includes("Rejected")}
                    placeholder="Enter reason for rejection..."
                    onChange={(e) => {
                      setReason(e.target.value);
                      if (reasonError) setReasonError("");
                    }}
                  />

                  {reasonError ? (
                    <p className="error-text" role="alert">
                      {reasonError}
                    </p>
                  ) : (
                    <p className="mb-0 mt-2 flex items-center gap-2 text-caption text-muted">
                      <Info size={14} aria-hidden="true" />
                      A reason is required when rejecting an application.
                    </p>
                  )}
                </div>
              </div>
            </Card>
          </div>
        )}
      </DataState>
    </div>
  );
}
