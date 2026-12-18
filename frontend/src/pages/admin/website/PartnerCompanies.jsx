import { useState } from "react";
import {
  Button,
  DataTable,
  Input,
  Modal,
  PageHeader,
  StatusBadge,
  useToast,
} from "../../../components/common";
import MediaPicker from "../../../components/common/MediaPicker.jsx";
import useFetch from "../../../hooks/useFetch.js";
import {
  changePartnerStatus,
  createPartner,
  deletePartner,
  listPartners,
  updatePartner,
} from "../../../services/websiteService.js";
import { assetUrl, getErrorMessage } from "../../../services/api.js";

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  name: "",
  logoMediaId: null,
  website: "",
  displayOrder: "",
  companyId: "",
};

function validateForm(form) {
  const errors = {};

  if (form.name.trim().length < 2 || form.name.trim().length > 150) {
    errors.name = "Enter a partner name between 2 and 150 characters.";
  }

  try {
    const url = new URL(form.website.trim());
    if (url.protocol !== "https:") {
      errors.website = "Enter a valid HTTPS website URL.";
    }
  } catch {
    errors.website = "Enter a valid HTTPS website URL.";
  }

  if (
    form.displayOrder !== "" &&
    (!Number.isInteger(Number(form.displayOrder)) ||
      Number(form.displayOrder) < 0 ||
      Number(form.displayOrder) > 9999)
  ) {
    errors.displayOrder = "Display order must be a whole number from 0 to 9999.";
  }

  if (form.companyId.trim() && !/^C\d{3,}$/.test(form.companyId.trim())) {
    errors.companyId = "Enter a valid company ID, for example C001.";
  }

  return errors;
}

function toPayload(form) {
  return {
    name: form.name.trim(),
    logoMediaId: form.logoMediaId || null,
    website: form.website.trim(),
    ...(form.displayOrder === ""
      ? {}
      : { displayOrder: Number(form.displayOrder) }),
    companyId: form.companyId.trim() || null,
  };
}

function partnerToForm(partner) {
  return {
    name: partner.name || "",
    logoMediaId: partner.logoMediaId || null,
    website: partner.website || "",
    displayOrder:
      partner.displayOrder === null || partner.displayOrder === undefined
        ? ""
        : String(partner.displayOrder),
    companyId: partner.companyId || "",
  };
}

export default function PartnerCompanies() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const partners = useFetch(
    () => listPartners({ page, limit: PAGE_SIZE }),
    [page]
  );

  const openCreate = () => {
    setEditingPartner(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (partner) => {
    setEditingPartner(partner);
    setForm(partnerToForm(partner));
    setFieldErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingPartner(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError("");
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

      if (editingPartner) {
        await updatePartner(editingPartner.id, body);
        toast.success("Partner company updated.");
      } else {
        await createPartner(body);
        toast.success("Partner company created as Draft.");
      }

      closeForm();
      partners.reload();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const askAction = (type, partner) => {
    const messages = {
      publish: {
        title: "Publish this partner?",
        message: "The partner will be marked as Published.",
        confirmLabel: "Publish partner",
      },
      archive: {
        title: "Archive this partner?",
        message: "The partner will be moved to Archived.",
        confirmLabel: "Archive partner",
      },
      delete: {
        title: "Delete this draft?",
        message: "This action permanently deletes the Draft partner.",
        confirmLabel: "Delete draft",
      },
    };

    setPendingAction({ type, partner, ...messages[type] });
  };

  const runAction = async () => {
    if (!pendingAction) return;

    const { type, partner } = pendingAction;
    setActionBusy(true);

    try {
      if (type === "publish" || type === "archive") {
        await changePartnerStatus(partner.id, { action: type });
      } else {
        await deletePartner(partner.id);
      }

      toast.success(
        type === "publish"
          ? "Partner published."
          : type === "archive"
            ? "Partner archived."
            : "Draft deleted."
      );
      setPendingAction(null);
      partners.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionBusy(false);
    }
  };

  const columns = [
    {
      key: "logo",
      header: "Logo",
      render: (partner) =>
        partner.logoUrl ? (
          <img
            src={assetUrl(partner.logoUrl)}
            alt=""
            className="h-12 w-12 rounded-md object-contain"
          />
        ) : (
          <span className="text-sm text-muted">No logo</span>
        ),
    },
    { key: "name", header: "Partner name" },
    {
      key: "website",
      header: "Website",
      render: (partner) => (
        <a
          className="break-all text-link underline"
          href={partner.website}
          target="_blank"
          rel="noreferrer"
        >
          {partner.website}
        </a>
      ),
    },
    {
      key: "company",
      header: "Linked company",
      render: (partner) => (
        <div className="space-y-1">
          <p className="m-0 text-body">
            {partner.company?.name || partner.companyId || "Not linked"}
          </p>
          {partner.companyApprovalStatus && (
            <StatusBadge status={partner.companyApprovalStatus} />
          )}
          {partner.companyId &&
            partner.companyApprovalStatus !== "Approved" && (
              <p className="m-0 text-caption text-muted">
                Hidden on the public site until the company is Approved.
              </p>
            )}
        </div>
      ),
    },
    { key: "displayOrder", header: "Order" },
    {
      key: "status",
      header: "Status",
      render: (partner) => <StatusBadge status={partner.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (partner) => (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => openEdit(partner)}
          >
            Edit
          </Button>

          {partner.status === "Published" ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => askAction("archive", partner)}
            >
              Archive
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => askAction("publish", partner)}
            >
              Publish
            </Button>
          )}

          {partner.status === "Draft" && (
            <Button
              size="sm"
              variant="danger"
              onClick={() => askAction("delete", partner)}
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
        title="Partner Companies"
        subtitle="Manage partner companies displayed on the public website."
        actions={<Button onClick={openCreate}>Create partner</Button>}
      />

      <section className="card">
        <DataTable
          columns={columns}
          rows={partners.data?.items || []}
          loading={partners.loading}
          error={partners.error}
          onRetry={partners.reload}
          emptyTitle="No partner companies"
          emptyText="Partner companies returned by the server will appear here."
          page={partners.data?.page || page}
          limit={partners.data?.limit || PAGE_SIZE}
          total={partners.data?.total || 0}
          onPageChange={setPage}
        />
      </section>

      <Modal
        open={formOpen}
        title={editingPartner ? "Edit partner company" : "Create partner company"}
        onClose={closeForm}
        wide
        footer={
          <>
            <Button variant="secondary" onClick={closeForm} disabled={saving}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="partner-company-form"
              loading={saving}
            >
              {editingPartner ? "Save changes" : "Create draft"}
            </Button>
          </>
        }
      >
        <form id="partner-company-form" onSubmit={submitForm} noValidate>
          {formError && (
            <p
              className="mb-4 rounded-md border border-line bg-surface-alt p-3 text-sm text-body"
              role="alert"
            >
              {formError}
            </p>
          )}

          <Input
            label="Partner name"
            required
            minLength={2}
            maxLength={150}
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            error={fieldErrors.name}
          />

          <MediaPicker
            label="Partner logo"
            value={form.logoMediaId}
            onChange={(value) => updateField("logoMediaId", value)}
          />

          <Input
            label="Website URL"
            type="url"
            required
            placeholder="https://example.com"
            value={form.website}
            onChange={(event) => updateField("website", event.target.value)}
            error={fieldErrors.website}
          />

          <div className="grid gap-4 sm:grid-cols-2">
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

            <Input
              label="Company ID (optional)"
              placeholder="C001"
              value={form.companyId}
              onChange={(event) =>
                updateField("companyId", event.target.value.trimStart())
              }
              error={fieldErrors.companyId}
            />
          </div>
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