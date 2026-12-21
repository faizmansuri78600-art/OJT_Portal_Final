
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Save,
  Send,
} from "lucide-react";

import {
  Button,
  Card,
  ConfirmDialog,
  DataState,
  EmptyState,
  PageHeader,
  StatusBadge,
  Textarea,
  useToast,
} from "../../components/common/index.js";

import useFetch from "../../hooks/useFetch.js";

import {
  getMyDiaries,
  updateDiary,
  submitDiary,
} from "../../services/studentActivityService.js";

import { getErrorMessage } from "../../services/api.js";
import { idOf } from "../../utils/data.js";
import { PATHS } from "../../routes/paths.js";
import { formatDateOnly } from "../../utils/formatDate.js";

const INITIAL_FORM = {
  taskAssigned: "",
  workCompleted: "",
  learnings: "",
  challenges: "",
};

const MAX_LENGTHS = {
  taskAssigned: 1000,
  workCompleted: 500,
  learnings: 300,
  challenges: 300,
};

export default function DiaryEntry() {
  const { weekNo } = useParams();
  const toast = useToast();

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() => getMyDiaries());

  const [form, setForm] = useState(INITIAL_FORM);
  const [initializedId, setInitializedId] = useState(null);

  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const diaries = Array.isArray(data?.items)
    ? data.items
    : [];

  const diary = diaries.find(
    (item) => Number(item.weekNumber) === Number(weekNo)
  );

  const placement = data?.placement ?? null;

  // Populate form when the requested diary is loaded.
  if (
    diary &&
    idOf(diary) &&
    initializedId !== idOf(diary)
  ) {
    setForm({
      taskAssigned: diary.taskAssigned || "",
      workCompleted: diary.workCompleted || "",
      learnings: diary.learnings || "",
      challenges: diary.challenges || "",
    });

    setInitializedId(idOf(diary));
  }

  const editableStatuses = [
    "Draft",
    "Changes Requested",
  ];

  const isEditable =
    Boolean(diary?.canEdit) &&
    editableStatuses.includes(diary?.status) &&
    placement?.status === "Ongoing";

  const isChangesRequested =
    diary?.status === "Changes Requested";

  const approvedHours = Number(
    diary?.approvedHours || 0
  );

  const validate = (values, forSubmit = false) => {
    const errors = {};

    if (values.taskAssigned.trim().length < 3) {
      errors.taskAssigned =
        "Task assigned must contain at least 3 characters.";
    }

    if (
      values.taskAssigned.length >
      MAX_LENGTHS.taskAssigned
    ) {
      errors.taskAssigned =
        `Maximum ${MAX_LENGTHS.taskAssigned} characters allowed.`;
    }

    if (
      values.workCompleted.length >
      MAX_LENGTHS.workCompleted
    ) {
      errors.workCompleted =
        `Maximum ${MAX_LENGTHS.workCompleted} characters allowed.`;
    }

    if (
      values.learnings.length >
      MAX_LENGTHS.learnings
    ) {
      errors.learnings =
        `Maximum ${MAX_LENGTHS.learnings} characters allowed.`;
    }

    if (
      values.challenges.length >
      MAX_LENGTHS.challenges
    ) {
      errors.challenges =
        `Maximum ${MAX_LENGTHS.challenges} characters allowed.`;
    }

    if (
      forSubmit &&
      values.workCompleted.trim().length < 10
    ) {
      errors.workCompleted =
        "Work completed must contain at least 10 characters.";
    }

    return errors;
  };

  const handleChange = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    if (fieldErrors[field]) {
      setFieldErrors((previous) => ({
        ...previous,
        [field]: "",
      }));
    }
  };

  // Save diary as draft.
  const handleSaveDraft = async () => {
    if (!diary || !isEditable) return;

    const errors = validate(form);

    setFieldErrors(errors);

    if (Object.keys(errors).some((key) => errors[key])) {
      return;
    }

    setSaving(true);

    try {
      await updateDiary(idOf(diary), {
        taskAssigned: form.taskAssigned.trim(),
        workCompleted: form.workCompleted.trim(),
        learnings: form.learnings.trim(),
        challenges: form.challenges.trim(),
      });

      toast.success("Diary draft saved successfully.");

      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Validate before opening confirmation.
  const handleOpenSubmit = () => {
    if (!diary || !isEditable) return;

    const errors = validate(form, true);

    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      toast.error("Please correct the required fields.");
      return;
    }

    setConfirmOpen(true);
  };

  // Submit diary after confirmation.
  const handleSubmit = async () => {
    if (!diary || !isEditable) return;

    setSaving(true);

    try {
      // Save latest form content before submission.
      await updateDiary(idOf(diary), {
        taskAssigned: form.taskAssigned.trim(),
        workCompleted: form.workCompleted.trim(),
        learnings: form.learnings.trim(),
        challenges: form.challenges.trim(),
      });

      await submitDiary(idOf(diary));

      setConfirmOpen(false);

      toast.success(
        "Weekly diary submitted successfully."
      );

      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-5">

      {/* Page header */}
      <PageHeader
        title="Diary Entry"
        subtitle={`Record your weekly work, learnings and progress for Week ${weekNo}.`}
      />

      {/* Back navigation */}
      <div>
        <Link
          to={PATHS.STUDENT.WEEKLY_DIARY}
          className="inline-flex items-center gap-2 text-sm font-semibold text-link no-underline hover:underline"
        >
          <ArrowLeft size={17} />
          Back to Weekly Diary
        </Link>
      </div>

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={!data}
        emptyIcon={FileText}
        emptyTitle="Diary information unavailable"
        emptyText="Unable to load your weekly diary information."
      >

        {!diary ? (
          <Card>
            <EmptyState
              icon={FileText}
              title="Diary entry not found"
              text={`No diary entry was found for Week ${weekNo}. Please return to Weekly Diary.`}
            />

            <div className="mt-4 flex justify-center">
              <Link
                to={PATHS.STUDENT.WEEKLY_DIARY}
                className="text-sm font-semibold text-link no-underline"
              >
                Back to Weekly Diary
              </Link>
            </div>
          </Card>
        ) : (
          <>

            {/* Week information cards */}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

              <InfoCard
                title="Week"
                value={`Week ${diary.weekNumber}`}
                icon={CalendarDays}
              />

              <InfoCard
                title="OJT Period"
                value={
                  placement?.startDate
                    ? formatDateOnly(placement.startDate)
                    : "—"
                }
                icon={CalendarDays}
              />

              <InfoCard
                title="Status"
                value={
                  <StatusBadge status={diary.status} />
                }
                icon={CheckCircle2}
              />

              <InfoCard
                title="Approved Hours"
                value={`${approvedHours.toFixed(1)} h`}
                icon={Clock3}
              />

            </div>

            {/* Mentor remarks */}
            {isChangesRequested && diary.facultyRemarks && (
              <Card
                title="Mentor Feedback"
                className="border border-line bg-surface-alt"
              >
                <div className="flex items-start gap-3">
                  <Clock3
                    size={20}
                    className="mt-1 shrink-0 text-muted"
                  />

                  <div>
                    <p className="mb-1 font-semibold text-heading">
                      Changes Requested
                    </p>

                    <p className="m-0 whitespace-pre-wrap text-sm text-body">
                      {diary.facultyRemarks}
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {/* Diary form */}
            <Card title="Weekly Diary Entry">

              {!isEditable && (
                <div className="mb-5 rounded-lg border border-line bg-surface-alt p-3 text-sm text-body">
                  This diary is currently read-only because its status is{" "}
                  <strong>{diary.status}</strong>.
                </div>
              )}

              <div className="grid gap-4">

                <Textarea
                  label="Task Assigned"
                  required
                  rows={3}
                  maxLength={MAX_LENGTHS.taskAssigned}
                  placeholder="Describe the task assigned by your company or mentor..."
                  value={form.taskAssigned}
                  error={fieldErrors.taskAssigned}
                  disabled={!isEditable || saving}
                  hint={`${form.taskAssigned.length}/${MAX_LENGTHS.taskAssigned} characters`}
                  onChange={(event) =>
                    handleChange(
                      "taskAssigned",
                      event.target.value
                    )
                  }
                />

                <Textarea
                  label="Work Done This Week"
                  required
                  rows={4}
                  maxLength={MAX_LENGTHS.workCompleted}
                  placeholder="Describe the tasks, activities and work you completed this week..."
                  value={form.workCompleted}
                  error={fieldErrors.workCompleted}
                  disabled={!isEditable || saving}
                  hint={`${form.workCompleted.length}/${MAX_LENGTHS.workCompleted} characters`}
                  onChange={(event) =>
                    handleChange(
                      "workCompleted",
                      event.target.value
                    )
                  }
                />

                <Textarea
                  label="Learnings"
                  required
                  rows={3}
                  maxLength={MAX_LENGTHS.learnings}
                  placeholder="Write what you learned, including tools, concepts and processes..."
                  value={form.learnings}
                  error={fieldErrors.learnings}
                  disabled={!isEditable || saving}
                  hint={`${form.learnings.length}/${MAX_LENGTHS.learnings} characters`}
                  onChange={(event) =>
                    handleChange(
                      "learnings",
                      event.target.value
                    )
                  }
                />

                <Textarea
                  label="Challenges Faced"
                  rows={3}
                  maxLength={MAX_LENGTHS.challenges}
                  placeholder="Mention any challenges or issues you faced and how you handled them..."
                  value={form.challenges}
                  error={fieldErrors.challenges}
                  disabled={!isEditable || saving}
                  hint={`${form.challenges.length}/${MAX_LENGTHS.challenges} characters`}
                  onChange={(event) =>
                    handleChange(
                      "challenges",
                      event.target.value
                    )
                  }
                />

              </div>

              {/* Notes */}
              <div className="mt-4 rounded-lg border border-line bg-surface-alt p-4">
                <div className="mb-2 flex items-center gap-2">
                  <FileText
                    size={18}
                    className="text-muted"
                  />

                  <h4 className="m-0 font-semibold text-heading">
                    Notes
                  </h4>
                </div>

                <ul className="m-0 space-y-1 pl-5 text-sm text-body">
                  <li>
                    Fill in Task Assigned and Work Completed before submitting.
                  </li>

                  <li>
                    You can save your diary as a draft and continue later.
                  </li>

                  <li>
                    Once submitted, you cannot edit unless your mentor requests changes.
                  </li>

                  <li>
                    Submission deadline and late status are calculated by the backend.
                  </li>
                </ul>
              </div>

              {/* Form actions */}
              {isEditable && (
                <div className="mt-6 flex flex-col-reverse justify-between gap-3 border-t border-line pt-5 sm:flex-row">

                  <Button
                    variant="secondary"
                    icon={Save}
                    loading={saving}
                    disabled={saving}
                    onClick={handleSaveDraft}
                  >
                    Save as Draft
                  </Button>

                  <Button
                    icon={Send}
                    loading={saving}
                    disabled={saving}
                    onClick={handleOpenSubmit}
                  >
                    Submit Diary Entry
                  </Button>

                </div>
              )}

            </Card>

          </>
        )}

      </DataState>

      {/* Submit confirmation */}
      <ConfirmDialog
        open={confirmOpen}
        title="Submit Weekly Diary?"
        message={`Are you sure you want to submit Week ${weekNo} diary? You will not be able to edit it unless your mentor requests changes.`}
        confirmLabel="Yes, Submit Diary"
        onClose={() => {
          if (!saving) setConfirmOpen(false);
        }}
        onConfirm={handleSubmit}
      />

    </div>
  );
}

// Small information card.
function InfoCard({ title, value, icon: Icon }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface p-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-tint-blue-chip text-tint-blue-icon">
        <Icon size={22} />
      </div>

      <div className="min-w-0">
        <p className="m-0 text-sm text-muted">
          {title}
        </p>

        <div className="mt-1 font-bold text-heading">
          {value}
        </div>
      </div>
    </div>
  );
}
