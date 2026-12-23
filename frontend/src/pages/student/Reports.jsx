
import { useRef, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  UploadCloud,
  Eye,
  AlertCircle,
  Send,
} from "lucide-react";

import {
  Button,
  Card,
  DataState,
  EmptyState,
  PageHeader,
  ProgressBar,
  StatCard,
  StatusBadge,
  useToast,
} from "../../components/common/index.js";

import useFetch from "../../hooks/useFetch.js";

import {
  getMyFinalReport,
  uploadFinalReport,
} from "../../services/studentActivityService.js";

import { getMyOjt } from "../../services/studentService.js";

import {
  getErrorMessage,
  assetUrl,
} from "../../services/api.js";

import { formatDateOnly } from "../../utils/formatDate.js";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const ALLOWED_EXTENSIONS = [".pdf", ".docx"];

async function getReportPageData() {
  const [reportData, ojtData] = await Promise.all([
    getMyFinalReport(),
    getMyOjt(),
  ]);

  return {
    ...reportData,
    ojt: ojtData?.current ?? null,
  };
}

function formatHours(value) {
  return `${Number(value || 0).toFixed(1)} h`;
}

function getProgress(approved, required) {
  if (!required) return 0;

  return Math.min(
    100,
    Math.round((approved / required) * 100)
  );
}

function getReportStep(status) {
  if (!status) return 1;

  if (status === "Submitted") return 2;

  if (status === "Approved") return 4;

  if (status === "Changes Requested") return 4;

  return 1;
}

function SubmissionTimeline({ status }) {
  const currentStep = getReportStep(status);

  const steps = [
    {
      number: 1,
      title: "Draft",
      description: "Ready for submission",
    },
    {
      number: 2,
      title: "Submitted",
      description: "Sent for review",
    },
    {
      number: 3,
      title: "Under Review",
      description: "By mentor",
    },
    {
      number: 4,
      title: "Final",
      description:
        status === "Changes Requested"
          ? "Revisions requested"
          : status === "Approved"
            ? "Approved"
            : "Awaiting decision",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {steps.map((step) => {
        const completed = step.number < currentStep;
        const active = step.number === currentStep;

        return (
          <div
            key={step.number}
            className="flex flex-col items-center gap-2 text-center"
          >
            <div
              className={[
                "flex h-10 w-10 items-center justify-center rounded-full border-2",
                completed
                  ? "border-success-border bg-success-bg text-success-text"
                  : active
                    ? "border-primary bg-primary text-primary-fg"
                    : "border-line bg-surface-alt text-muted",
              ].join(" ")}
            >
              {completed ? (
                <CheckCircle2 size={22} />
              ) : (
                <span className="font-bold">
                  {step.number}
                </span>
              )}
            </div>

            <div>
              <p className="m-0 text-sm font-bold text-heading">
                {step.title}
              </p>

              <p className="m-0 text-xs text-muted">
                {step.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Reports() {
  const toast = useToast();

  const fileInputRef = useRef(null);

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(getReportPageData);

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [uploading, setUploading] = useState(false);

  const report = data?.report ?? null;
  const hours = data?.hours ?? null;
  const placement = data?.placement ?? null;
  const ojt = data?.ojt ?? null;

  const approvedHours = Number(
    hours?.approved ?? 0
  );

  const requiredHours = Number(
    hours?.required ?? 0
  );

  const progress = getProgress(
    approvedHours,
    requiredHours
  );

  const canUpload = Boolean(data?.canUpload);

  const reportStatus = report?.status ?? null;

  const isChangesRequested =
    reportStatus === "Changes Requested";

  const hasExistingReport = Boolean(report);

  const validateFile = (file) => {
    if (!file) {
      return "Please select a report file.";
    }

    const extension = file.name
      .toLowerCase()
      .slice(file.name.lastIndexOf("."));

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return "Only PDF and DOCX files are allowed.";
    }

    if (
      file.type &&
      !ALLOWED_TYPES.includes(file.type)
    ) {
      return "Unsupported file format.";
    }

    if (file.size > MAX_FILE_SIZE) {
      return "File size must not exceed 10 MB.";
    }

    if (file.size === 0) {
      return "The selected file is empty.";
    }

    return "";
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setSelectedFile(null);
      setFileError("");
      return;
    }

    const validationError = validateFile(file);

    if (validationError) {
      setSelectedFile(null);
      setFileError(validationError);
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    setFileError("");
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setFileError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    const validationError = validateFile(selectedFile);

    if (validationError) {
      setFileError(validationError);
      return;
    }

    if (!canUpload) {
      toast.error(
        data?.reason ||
          "You are not currently eligible to upload the final report."
      );
      return;
    }

    const formData = new FormData();

    // Backend requires the exact field name: file.
    formData.append("file", selectedFile);

    setUploading(true);

    try {
      await uploadFinalReport(formData);

      toast.success(
        "Final report submitted successfully."
      );

      setSelectedFile(null);
      setFileError("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const fileSize = (bytes) => {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="grid gap-5">

      {/* Page Header */}
      <PageHeader
        title="Final Report"
        subtitle="Create, submit and track your final OJT report."
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!data}
        emptyIcon={FileText}
        emptyTitle="Report information unavailable"
        emptyText="Your final report information could not be loaded."
      >

        {!placement ? (
          <Card>
            <EmptyState
              icon={FileText}
              title="No OJT placement found"
              text="Your final report will become available after an OJT placement is assigned."
            />
          </Card>
        ) : (
          <>

            {/* OJT Statistics */}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

              <StatCard
                label="Required Hours"
                value={formatHours(requiredHours)}
                icon={Clock3}
                tone="blue"
              />

              <StatCard
                label="Approved Hours"
                value={formatHours(approvedHours)}
                icon={CheckCircle2}
                tone="green"
              />

              <StatCard
                label="Remaining Hours"
                value={formatHours(
                  Math.max(0, requiredHours - approvedHours)
                )}
                icon={CalendarDays}
                tone="purple"
              />

              <StatCard
                label="Progress"
                value={`${progress}%`}
                icon={Clock3}
                tone="pink"
              />

            </div>

            {/* OJT Period */}
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="flex items-center gap-3">
                  <CalendarDays
                    size={22}
                    className="text-muted"
                  />

                  <div>
                    <p className="m-0 text-sm text-muted">
                      OJT Period
                    </p>

                    <p className="m-0 font-semibold text-heading">
                      {ojt?.startDate
                        ? `${formatDateOnly(ojt.startDate)} – ${formatDateOnly(ojt.endDate)}`
                        : "Dates unavailable"}
                    </p>
                  </div>
                </div>

                <StatusBadge status={placement.status} />

              </div>

              <div className="mt-4">
                <ProgressBar
                  value={approvedHours}
                  max={requiredHours || 1}
                  label="Approved OJT Hours"
                />
              </div>
            </Card>

            {/* Report Submission Timeline */}
            <Card title="Report Submission">

              <SubmissionTimeline
                status={reportStatus}
              />

              {reportStatus && (
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <span className="text-sm text-muted">
                    Current report status:
                  </span>

                  <StatusBadge status={reportStatus} />
                </div>
              )}

            </Card>

            {/* Upload Section */}
            <Card title="Final Report Submission">

              <div className="grid gap-5 lg:grid-cols-2">

                {/* Report Information */}
                <div>
                  <div className="mb-4 flex items-center gap-2">
                    <FileText
                      size={21}
                      className="text-heading"
                    />

                    <h3 className="m-0 font-bold text-heading">
                      Final Report Details
                    </h3>
                  </div>

                  {report ? (
                    <div className="grid gap-4">

                      <div>
                        <p className="m-0 text-sm text-muted">
                          Submission Date
                        </p>

                        <p className="m-0 mt-1 font-semibold text-heading">
                          {formatDateOnly(report.submittedOn)}
                        </p>
                      </div>

                      <div>
                        <p className="m-0 text-sm text-muted">
                          Report Status
                        </p>

                        <div className="mt-2">
                          <StatusBadge
                            status={report.status}
                          />
                        </div>
                      </div>

                      {report.facultyRemarks && (
                        <div className="rounded-lg border border-line bg-surface-alt p-3">
                          <p className="mb-1 text-sm font-semibold text-heading">
                            Mentor Feedback
                          </p>

                          <p className="m-0 whitespace-pre-wrap text-sm text-body">
                            {report.facultyRemarks}
                          </p>
                        </div>
                      )}

                    </div>
                  ) : (
                    <div className="rounded-lg border border-line bg-surface-alt p-4">
                      <p className="m-0 font-semibold text-heading">
                        No final report submitted yet
                      </p>

                      <p className="mb-0 mt-2 text-sm text-muted">
                        Once you complete your required approved OJT hours, you can upload your final report.
                      </p>
                    </div>
                  )}
                </div>

                {/* File Upload */}
                <div>

                  <div className="mb-4 flex items-center gap-2">
                    <UploadCloud
                      size={22}
                      className="text-heading"
                    />

                    <h3 className="m-0 font-bold text-heading">
                      Upload Report
                    </h3>
                  </div>

                  {!canUpload && (
                    <div className="mb-4 flex items-start gap-2 rounded-lg border border-line bg-surface-alt p-3">
                      <AlertCircle
                        size={19}
                        className="mt-0.5 shrink-0 text-muted"
                      />

                      <p className="m-0 text-sm text-body">
                        {data?.reason ||
                          "Report upload is currently unavailable."}
                      </p>
                    </div>
                  )}

                  {isChangesRequested && (
                    <div className="mb-4 rounded-lg border border-line bg-surface-alt p-3 text-sm text-body">
                      Your mentor has requested changes. Upload the revised report to resubmit.
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleFileChange}
                    disabled={!canUpload || uploading}
                    className="hidden"
                    id="final-report-file"
                  />

                  <label
                    htmlFor="final-report-file"
                    className={[
                      "flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-surface-alt p-5 text-center transition-colors",
                      canUpload
                        ? "hover:border-primary"
                        : "cursor-not-allowed opacity-60",
                    ].join(" ")}
                  >
                    <UploadCloud
                      size={36}
                      className="mb-3 text-link"
                    />

                    <span className="font-semibold text-heading">
                      Choose File or Drag &amp; Drop
                    </span>

                    <span className="mt-2 text-sm text-muted">
                      PDF or DOCX, maximum 10 MB
                    </span>
                  </label>

                  {selectedFile && (
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3">

                      <div className="flex min-w-0 items-center gap-3">
                        <FileText
                          size={23}
                          className="shrink-0 text-link"
                        />

                        <div className="min-w-0">
                          <p className="m-0 truncate text-sm font-semibold text-heading">
                            {selectedFile.name}
                          </p>

                          <p className="m-0 text-xs text-muted">
                            {fileSize(selectedFile.size)}
                          </p>
                        </div>
                      </div>

                      <Button
                        variant="danger"
                        size="sm"
                        disabled={uploading}
                        onClick={removeSelectedFile}
                      >
                        Remove
                      </Button>

                    </div>
                  )}

                  {fileError && (
                    <p
                      className="mt-2 text-sm text-danger-text"
                      role="alert"
                    >
                      {fileError}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap justify-end gap-3">

                    <Button
                      icon={Send}
                      loading={uploading}
                      disabled={
                        !canUpload ||
                        !selectedFile ||
                        uploading
                      }
                      onClick={handleUpload}
                    >
                      {isChangesRequested
                        ? "Resubmit Report"
                        : "Submit Report"}
                    </Button>

                  </div>

                </div>

              </div>

            </Card>

            {/* Submission History */}
            <Card title="Submission History">

              {!report ? (
                <EmptyState
                  icon={FileText}
                  title="No submission history"
                  text="Your report submission history will appear here after your first submission."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] border-collapse text-left">

                    <thead>
                      <tr className="bg-surface-alt">
                        <th className="border-b border-line p-3 text-sm font-semibold text-heading">
                          #
                        </th>

                        <th className="border-b border-line p-3 text-sm font-semibold text-heading">
                          Report
                        </th>

                        <th className="border-b border-line p-3 text-sm font-semibold text-heading">
                          Submitted On
                        </th>

                        <th className="border-b border-line p-3 text-sm font-semibold text-heading">
                          Status
                        </th>

                        <th className="border-b border-line p-3 text-sm font-semibold text-heading">
                          Mentor Feedback
                        </th>

                        <th className="border-b border-line p-3 text-sm font-semibold text-heading">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      <tr>
                        <td className="border-b border-line p-3 text-sm text-body">
                          1
                        </td>

                        <td className="border-b border-line p-3 text-sm font-semibold text-heading">
                          Final OJT Report
                        </td>

                        <td className="border-b border-line p-3 text-sm text-body">
                          {formatDateOnly(report.submittedOn)}
                        </td>

                        <td className="border-b border-line p-3">
                          <StatusBadge
                            status={report.status}
                          />
                        </td>

                        <td className="border-b border-line p-3 text-sm text-body">
                          {report.facultyRemarks || "—"}
                        </td>

                        <td className="border-b border-line p-3">
                          {report.fileUrl ? (
                            <a
                              href={assetUrl(report.fileUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 text-sm font-semibold text-link no-underline hover:underline"
                            >
                              <Eye size={16} />
                              View
                            </a>
                          ) : (
                            <span className="text-sm text-muted">
                              Unavailable
                            </span>
                          )}
                        </td>
                      </tr>
                    </tbody>

                  </table>
                </div>
              )}

            </Card>

          </>
        )}

      </DataState>

    </div>
  );
}
