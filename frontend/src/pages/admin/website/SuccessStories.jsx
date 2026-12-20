import { useState } from "react";
import {
  Button,
  Checkbox,
  DataTable,
  Input,
  Modal,
  PageHeader,
  StatusBadge,
  Tabs,
  Textarea,
  useToast,
} from "../../../components/common";
import MediaPicker from "../../../components/common/MediaPicker.jsx";
import PlainTextView from "../../../components/common/PlainTextView.jsx";
import useFetch from "../../../hooks/useFetch.js";
import {
  changeStoryStatus,
  createStory,
  deleteStory,
  listStories,
  updateStory,
} from "../../../services/websiteService.js";
import { assetUrl, getErrorMessage } from "../../../services/api.js";

const STATUSES = ["Draft", "Published", "Archived"];
const PAGE_SIZE = 10;

const EMPTY_FORM = {
  studentName: "",
  department: "",
  batchYear: "",
  companyName: "",
  quote: "",
  photoMediaId: null,
  displayOrder: "",
  consentConfirmed: false,
};

function validateForm(form) {
  const errors = {};

  if (form.studentName.trim().length < 2 || form.studentName.trim().length > 100) {
    errors.studentName = "Enter a student name between 2 and 100 characters.";
  }

  if (form.department.trim().length < 2 || form.department.trim().length > 100) {
    errors.department = "Enter a department between 2 and 100 characters.";
  }

  if (!/^\d{4}$/.test(form.batchYear)) {
    errors.batchYear = "Enter a four-digit batch year.";
  }

  if (form.companyName.trim().length < 2 || form.companyName.trim().length > 150) {
    errors.companyName = "Enter a company name between 2 and 150 characters.";
  }

  if (form.quote.trim().length < 10 || form.quote.trim().length > 500) {
    errors.quote = "Enter a quote between 10 and 500 characters.";
  }

  if (
    form.displayOrder !== "" &&
    (!Number.isInteger(Number(form.displayOrder)) ||
      Number(form.displayOrder) < 0 ||
      Number(form.displayOrder) > 9999)
  ) {
    errors.displayOrder = "Display order must be a whole number from 0 to 9999.";
  }

  return errors;
}

function toPayload(form) {
  return {
    studentName: form.studentName.trim(),
    department: form.department.trim(),
    batchYear: form.batchYear,
    companyName: form.companyName.trim(),
    quote: form.quote.trim(),
    photoMediaId: form.photoMediaId || null,
    ...(form.displayOrder === ""
      ? {}
      : { displayOrder: Number(form.displayOrder) }),
    consentConfirmed: form.consentConfirmed,
  };
}

function storyToForm(story) {
  return {
    studentName: story.studentName || "",
    department: story.department || "",
    batchYear: String(story.batchYear || ""),
    companyName: story.companyName || "",
    quote: story.quote || "",
    photoMediaId: story.photoMediaId || null,
    displayOrder:
      story.displayOrder === null || story.displayOrder === undefined
        ? ""
        : String(story.displayOrder),
    consentConfirmed: Boolean(story.consentConfirmed),
  };
}

export default function SuccessStories() {
  const toast = useToast();
  const [activeStatus, setActiveStatus] = useState("Draft");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingStory, setEditingStory] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const stories = useFetch(
    () => listStories({ status: activeStatus, page, limit: PAGE_SIZE }),
    [activeStatus, page]
  );

  const resetForm = () => {
    setFormOpen(false);
    setEditingStory(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError("");
  };

  const openCreate = () => {
    setEditingStory(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (story) => {
    setEditingStory(story);
    setForm(storyToForm(story));
    setFieldErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    resetForm();
  };

  const updateField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  };

  const submitForm = async (event) => {
    event.preventDefault();

    const errors = validateForm(form);
    setFieldErrors(errors);
    setFormError("");

    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const body = toPayload(form);

      if (editingStory) {
        await updateStory(editingStory.id, body);
        toast.success("Success story updated.");
      } else {
        await createStory(body);
        toast.success("Success story created as Draft.");
      }

      resetForm();
      stories.reload();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const askAction = (type, story) => {
    const messages = {
      publish: {
        title: "Publish this story?",
        message:
          "The story will be published. The server will verify that student consent is recorded.",
        confirmLabel: "Publish story",
      },
      archive: {
        title: "Archive this story?",
        message: "The story will be moved to Archived.",
        confirmLabel: "Archive story",
      },
      delete: {
        title: "Delete this draft?",
        message: "This action permanently deletes the Draft story.",
        confirmLabel: "Delete draft",
      },
    };

    setPendingAction({ type, story, ...messages[type] });
  };

  const runAction = async () => {
    if (!pendingAction) return;

    const { type, story } = pendingAction;
    setActionBusy(true);

    try {
      if (type === "publish" || type === "archive") {
        await changeStoryStatus(story.id, { action: type });
      } else {
        await deleteStory(story.id);
      }

      toast.success(
        type === "publish"
          ? "Success story published."
          : type === "archive"
            ? "Success story archived."
            : "Draft deleted."
      );
      setPendingAction(null);
      stories.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionBusy(false);
    }
  };

  const columns = [
    {
      key: "photo",
      header: "Photo",
      render: (story) =>
        story.photoUrl ? (
          <img
            src={assetUrl(story.photoUrl)}
            alt=""
            className="h-12 w-12 rounded-md object-cover"
          />
        ) : (
          <span className="text-sm text-muted">No photo</span>
        ),
    },
    { key: "studentName", header: "Student" },
    {
      key: "department",
      header: "Department / Batch",
      render: (story) => (
        <span>
          {story.department || "—"} / {story.batchYear || "—"}
        </span>
      ),
    },
    { key: "companyName", header: "Company" },
    {
      key: "quote",
      header: "Quote",
      render: (story) => (
        <PlainTextView text={story.quote} className="max-w-sm text-sm" />
      ),
    },
    { key: "displayOrder", header: "Order" },
    {
      key: "consentConfirmed",
      header: "Consent",
      render: (story) =>
        story.consentConfirmed ? (
          <span className="font-semibold text-success-text">Yes</span>
        ) : (
          <span className="text-muted">No</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (story) => <StatusBadge status={story.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (story) => (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => openEdit(story)}
          >
            Edit
          </Button>

          {story.status === "Published" ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => askAction("archive", story)}
            >
              Archive
            </Button>
          ) : (
            <Button size="sm" onClick={() => askAction("publish", story)}>
              Publish
            </Button>
          )}

          {story.status === "Draft" && (
            <Button
              size="sm"
              variant="danger"
              onClick={() => askAction("delete", story)}
            >
              Delete
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Success Stories"
        subtitle="Manage student stories shown on the public website."
        actions={<Button onClick={openCreate}>Create story</Button>}
      />

      <Tabs
        tabs={STATUSES.map((status) => ({ key: status, label: status }))}
        active={activeStatus}
        onChange={(status) => {
          setActiveStatus(status);
          setPage(1);
        }}
      />

      <section className="card">
        <DataTable
          columns={columns}
          rows={stories.data?.items || []}
          loading={stories.loading}
          error={stories.error}
          onRetry={stories.reload}
          emptyTitle={`No ${activeStatus.toLowerCase()} stories`}
          emptyText="Stories returned by the server will appear here."
          page={stories.data?.page || page}
          limit={stories.data?.limit || PAGE_SIZE}
          total={stories.data?.total || 0}
          onPageChange={setPage}
        />
      </section>

      <Modal
        open={formOpen}
        title={editingStory ? "Edit success story" : "Create success story"}
        onClose={closeForm}
        wide
        footer={
          <>
            <Button variant="secondary" onClick={closeForm} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="success-story-form" loading={saving}>
              {editingStory ? "Save changes" : "Create draft"}
            </Button>
          </>
        }
      >
        <form id="success-story-form" onSubmit={submitForm} noValidate>
          {formError && (
            <p
              className="mb-4 rounded-md border border-line bg-surface-alt p-3 text-sm text-body"
              role="alert"
            >
              {formError}
            </p>
          )}

          <Input
            label="Student name"
            required
            minLength={2}
            maxLength={100}
            value={form.studentName}
            onChange={(event) => updateField("studentName", event.target.value)}
            error={fieldErrors.studentName}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Department"
              required
              minLength={2}
              maxLength={100}
              value={form.department}
              onChange={(event) => updateField("department", event.target.value)}
              error={fieldErrors.department}
            />

            <Input
              label="Batch year"
              required
              inputMode="numeric"
              maxLength={4}
              value={form.batchYear}
              onChange={(event) =>
                updateField(
                  "batchYear",
                  event.target.value.replace(/\D/g, "").slice(0, 4)
                )
              }
              error={fieldErrors.batchYear}
            />
          </div>

          <Input
            label="Company name"
            required
            minLength={2}
            maxLength={150}
            value={form.companyName}
            onChange={(event) => updateField("companyName", event.target.value)}
            error={fieldErrors.companyName}
          />

          <Textarea
            label="Student quote"
            required
            minLength={10}
            maxLength={500}
            rows={4}
            hint="Plain text only. Maximum 500 characters."
            value={form.quote}
            onChange={(event) => updateField("quote", event.target.value)}
            error={fieldErrors.quote}
          />

          <MediaPicker
            label="Student photo"
            value={form.photoMediaId}
            onChange={(value) => updateField("photoMediaId", value)}
          />

          <Input
            label="Display order"
            type="number"
            min="0"
            max="9999"
            step="1"
            hint="Leave blank to let the server assign the next order."
            value={form.displayOrder}
            onChange={(event) =>
              updateField("displayOrder", event.target.value)
            }
            error={fieldErrors.displayOrder}
          />

          <Checkbox
            label="Student gave written consent"
            checked={form.consentConfirmed}
            onChange={(event) =>
              updateField("consentConfirmed", event.target.checked)
            }
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(pendingAction)}
        title={pendingAction?.title || ""}
        onClose={() => !actionBusy && setPendingAction(null)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPendingAction(null)}
              disabled={actionBusy}
            >
              Cancel
            </Button>
            <Button
              variant={pendingAction?.type === "delete" ? "danger" : "primary"}
              loading={actionBusy}
              onClick={runAction}
            >
              {pendingAction?.confirmLabel}
            </Button>
          </>
        }
      >
        <p className="m-0 text-sm text-body">{pendingAction?.message}</p>
      </Modal>
    </div>
  );
}