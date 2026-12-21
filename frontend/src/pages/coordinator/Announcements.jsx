import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Card, ConfirmDialog, DataTable, IconButton, Input, Modal, PageHeader, Select, Textarea, useToast } from "../../components/common";
import DatePicker from "../../components/coordinator/DatePicker.jsx";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { createAnnouncement, deleteAnnouncement, listAnnouncements, updateAnnouncement } from "../../services/announcementService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly, todayIST } from "../../utils/formatDate.js";

// OWNER: Noziya
// Route: /coordinator/announcements
// Data: GET /announcements -> plain array of { _id, title, message, audience, expiresOn, publishedOn } (coordinators see every audience; expired ones are not returned)
// Actions: POST /announcements { title, message, audience, expiresOn? } | PUT /announcements/:id (any of the same fields) | DELETE /announcements/:id
// Rules: title 3-150, message 3-2000 characters; expiresOn is "YYYY-MM-DD" and cannot be before today.

const AUDIENCES = ["All", "Students", "Companies", "Mentors"];

function AnnouncementModal({ item, onSubmit, onClose }) {
  const editing = Boolean(item);
  const [form, setForm] = useState({
    title: item?.title ?? "",
    message: item?.message ?? "",
    audience: item?.audience ?? "All",
    expiresOn: item?.expiresOn ?? "",
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async () => {
    const next = {};
    const title = form.title.trim();
    const message = form.message.trim();
    if (title.length < 3 || title.length > 150) next.title = "Title must be 3 to 150 characters.";
    if (message.length < 3 || message.length > 2000) next.message = "Message must be 3 to 2000 characters.";
    if (form.expiresOn && form.expiresOn < todayIST()) next.expiresOn = "Expiry date cannot be before today.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await onSubmit({ title, message, audience: form.audience, expiresOn: form.expiresOn || null });
    } catch (err) {
      setErrors({ form: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      wide
      title={editing ? "Edit Announcement" : "Create Announcement"}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={busy} onClick={submit}>{editing ? "Save Changes" : "Publish Announcement"}</Button>
        </>
      }
    >
      <Input label="Title" required value={form.title} onChange={set("title")} placeholder="Enter announcement title..." maxLength={150} error={errors.title} />
      <Textarea label="Message" required value={form.message} onChange={set("message")} placeholder="Type your announcement message..." maxLength={2000} error={errors.message} />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Select label="Audience" required value={form.audience} onChange={set("audience")} options={AUDIENCES} />
        <DatePicker
          label="Expiry Date (Optional)"
          value={form.expiresOn}
          onChange={(d) => setForm((f) => ({ ...f, expiresOn: d }))}
          min={todayIST()}
          placeholder="Select expiry date..."
          clearable
          error={errors.expiresOn}
        />
      </div>
      {errors.form && <p className="error-text" role="alert">{errors.form}</p>}
    </Modal>
  );
}

export default function Announcements() {
  const toast = useToast();
  const list = useFetch(() => listAnnouncements(), []);
  const [editor, setEditor] = useState(null); // null = closed, {} = create, item = edit
  const [removing, setRemoving] = useState(null);

  const rows = asItems(list.data);

  const save = async (body) => {
    const editing = Boolean(editor && idOf(editor));
    if (editing) await updateAnnouncement(idOf(editor), body);
    else await createAnnouncement(body);
    toast.success(editing ? "Announcement updated." : "Announcement published.");
    setEditor(null);
    list.reload();
  };

  const remove = async () => {
    try {
      await deleteAnnouncement(idOf(removing));
      toast.success("Announcement deleted.");
      setRemoving(null);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: "title",
      header: "Title",
      render: (row) => (
        <div className="min-w-[200px]">
          <p className="m-0 font-semibold text-heading">{row.title}</p>
          <p className="m-0 line-clamp-2 text-caption font-normal text-muted">{row.message}</p>
        </div>
      ),
    },
    { key: "audience", header: "Audience", render: (row) => row.audience || "-" },
    { key: "expiresOn", header: "Expires", className: "whitespace-nowrap", render: (row) => (row.expiresOn ? formatDateOnly(row.expiresOn) : "Never") },
    { key: "publishedOn", header: "Published", className: "whitespace-nowrap", render: (row) => formatDateOnly(row.publishedOn) },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "whitespace-nowrap",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <IconButton icon={Pencil} label="Edit announcement" onClick={() => setEditor(row)} />
          <IconButton icon={Trash2} label="Delete announcement" onClick={() => setRemoving(row)} />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Announcements"
        subtitle="Create and manage portal announcements for students, companies, and mentors."
        actions={<Button icon={Plus} onClick={() => setEditor({})}>Create Announcement</Button>}
      />

      <Card>
        <DataTable
          columns={columns}
          rows={rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyTitle="No announcements yet"
          emptyText="Create an announcement to share updates with portal users."
        />
      </Card>

      {editor && <AnnouncementModal key={idOf(editor) ?? "new"} item={idOf(editor) ? editor : null} onSubmit={save} onClose={() => setEditor(null)} />}

      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete announcement"
        message={`Delete "${removing?.title ?? "this announcement"}"? Users will no longer see it.`}
        confirmLabel="Delete"
        danger
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
