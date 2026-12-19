import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, ChevronRight, ClipboardCheck, ExternalLink, MessageSquareWarning } from "lucide-react";
import { Avatar, Button, DataState, Textarea, useToast } from "../../components/common/index.js";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import { listSubmittedDiaries, reviewDiary } from "../../services/mentorService.js";
import { asItems, idOf } from "../../utils/data.js";
import { cn } from "../../utils/cn.js";

// OWNER: Ayesha | Route: /mentor/diary/:id   (:id is the diary id, for example WR12, from the Diary Review list)
// Data: GET /mentor/diary (the API has no single-diary endpoint, so the diary is picked from this list by id)
//       PATCH /mentor/diary/:id/review  { status: "Approved" | "Changes Requested", facultyRemarks }
// Rule: remarks are required (max 1000 characters) when you request changes, and optional when you approve.

const M = PATHS.MENTOR;
const surface = "rounded-lg border border-line bg-surface shadow-card";
const MAX_REMARKS = 1000;

const SECTIONS = [
  { key: "taskAssigned", label: "Task Assigned" },
  { key: "workCompleted", label: "Work Completed" },
  { key: "learnings", label: "Learnings" },
  { key: "challenges", label: "Challenges" },
];

const shown = (value) => {
  const d = new Date(value);
  return value && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString("en-US", { timeZone: "Asia/Kolkata", month: "short", day: "2-digit", year: "numeric" })
    : "-";
};

// Only open real web links or files served by this site.
const safeUrl = (url) => (typeof url === "string" && /^(https?:\/\/|\/)/i.test(url) ? url : "");

function Detail({ id }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => listSubmittedDiaries());
  const [remarks, setRemarks] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [busy, setBusy] = useState("");

  const diary = asItems(data).find((d) => idOf(d) === id);
  const link = diary ? safeUrl(diary.attachmentUrl) : "";

  const submit = async (status) => {
    const text = remarks.trim();
    if (status === "Changes Requested" && !text) {
      setFieldError("Please tell the student what needs to change.");
      return;
    }
    setFieldError("");
    setBusy(status);
    try {
      await reviewDiary(id, { status, facultyRemarks: text });
      toast.success(status === "Approved" ? "Diary approved." : "Changes requested. The student has been notified.");
      navigate(M.DIARY_REVIEW);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy("");
    }
  };

  return (
    <div>
      <header className="mb-4">
        <h1 className="m-0 text-[34px] font-extrabold leading-tight">Diary Review</h1>
        <nav aria-label="Breadcrumb" className="mt-1 flex flex-wrap items-center gap-2 text-lg">
          <Link to={M.DIARY_REVIEW} className="font-medium text-link no-underline hover:underline">Diary Review</Link>
          <ChevronRight size={18} className="text-muted" aria-hidden="true" />
          <span className="text-heading" aria-current="page">{diary ? `Week ${diary.weekNumber} Diary` : "Diary"}</span>
        </nav>
      </header>

      <DataState loading={loading} error={error} onRetry={reload} empty={!diary} emptyIcon={ClipboardCheck}
        emptyTitle="Diary not found" emptyText="It may already be reviewed. Go back to the list to see the diaries still waiting for you.">
        {diary && (
          <>
            <section className={cn(surface, "mb-5 flex flex-col gap-5 p-6 sm:flex-row sm:items-center")} aria-label="Diary summary">
              <Avatar name={diary.studentName} size={72} />
              <div className="min-w-0 flex-1">
                <h2 className="m-0 text-[26px] font-extrabold leading-tight">{diary.studentName || "Student"}</h2>
                <p className="m-0 mt-1 text-[17px] text-body">Roll No: <span className="font-semibold text-heading">{diary.rollNumber || "-"}</span></p>
              </div>
              <dl className="m-0 flex flex-wrap gap-x-8 gap-y-2 text-[17px]">
                <div><dt className="text-sm text-muted">Week</dt><dd className="m-0 font-semibold text-heading">Week {diary.weekNumber}</dd></div>
                <div><dt className="text-sm text-muted">Submitted On</dt><dd className="m-0 font-semibold text-heading">{shown(diary.submittedOn)}</dd></div>
                <div>
                  <dt className="text-sm text-muted">Status</dt>
                  <dd className="m-0 flex items-center gap-2">
                    <span className="badge badge-warning px-3 py-1 text-sm font-semibold before:hidden">Pending</span>
                    {diary.isLate && <span className="badge badge-danger px-2.5 py-1 text-xs font-semibold before:hidden">Late</span>}
                  </dd>
                </div>
              </dl>
            </section>

            <section className={cn(surface, "mb-5 p-6")} aria-labelledby="diary-content">
              <h3 id="diary-content" className="m-0 mb-4 text-h2">Diary Entry</h3>
              <div className="flex flex-col gap-5">
                {SECTIONS.map(({ key, label }) => (
                  <div key={key}>
                    <h4 className="m-0 mb-1 text-base font-bold text-heading">{label}</h4>
                    <p className="m-0 whitespace-pre-wrap break-words text-[17px] leading-relaxed text-body">{diary[key] || "Not provided."}</p>
                  </div>
                ))}
                {link && (
                  <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-2 font-bold text-link no-underline hover:underline">
                    <ExternalLink size={18} aria-hidden="true" /> View attachment
                  </a>
                )}
              </div>
            </section>

            <section className={cn(surface, "p-6")} aria-labelledby="diary-feedback">
              <h3 id="diary-feedback" className="m-0 mb-3 text-h2">Your Feedback</h3>
              <Textarea label="Remarks" rows={4} maxLength={MAX_REMARKS} value={remarks} error={fieldError}
                hint={`Required if you request changes. ${remarks.length}/${MAX_REMARKS}`} placeholder="Write feedback for the student..."
                onChange={(e) => { setRemarks(e.target.value); if (fieldError) setFieldError(""); }} />
              <div className="flex flex-wrap justify-end gap-3">
                <Button variant="secondary" onClick={() => navigate(M.DIARY_REVIEW)} disabled={Boolean(busy)}>Back</Button>
                <Button variant="danger" icon={MessageSquareWarning} loading={busy === "Changes Requested"} disabled={Boolean(busy)} onClick={() => submit("Changes Requested")}>Request Changes</Button>
                <Button icon={CheckCircle2} loading={busy === "Approved"} disabled={Boolean(busy)} onClick={() => submit("Approved")}>Approve</Button>
              </div>
            </section>
          </>
        )}
      </DataState>
    </div>
  );
}

export default function DiaryDetail() {
  const { id } = useParams();
  return <Detail key={id} id={id} />;
}
