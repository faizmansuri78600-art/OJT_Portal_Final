import { useState } from "react";
import { Archive, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { Button, Card, ConfirmDialog, DataTable, IconButton, Input, Modal, PageHeader, Select, StatusBadge, Tabs, Textarea, useToast } from "../common";
import DatePicker from "../coordinator/DatePicker.jsx";
import MediaPicker from "./MediaPicker.jsx";
import { ROLES } from "../../constants/roles.js";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { changeNewsStatus, createNews, deleteNews, listNews, updateNews } from "../../services/websiteService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly, todayIST } from "../../utils/formatDate.js";

// OWNER: Ayesha. ONE component for the Admin page (/admin/website/news) and the Coordinator page (/coordinator/news).
// Props: { role } = ROLES.ADMIN | ROLES.COORDINATOR. Both roles see ALL news items.
// Data: GET /website/news?category=News|Event|Notice -> plain array of { _id, title, summary, body, category, status (Draft|Published|Archived), eventDate, coverMediaId, expiresOn, publishedOn, isExpired }
// Actions: POST /website/news | PUT /website/news/:id | PATCH /website/news/:id/status { action: publish|archive } | DELETE /website/news/:id (Draft only)
// Rules: title 3-150, summary 3-300, body 3-10000; an Event needs an event date; expiry cannot be before today; new items start as Draft.

const TABS = [
  { key: "News", label: "News" },
  { key: "Event", label: "Events" },
  { key: "Notice", label: "Notices" },
];
const CATEGORIES = [
  { value: "News", label: "News" },
  { value: "Event", label: "Event" },
  { value: "Notice", label: "Notice" },
];

function NewsModal({ item, defaultCategory, onSubmit, onClose }) {
  const editing = Boolean(item);
  const [form, setForm] = useState({
    title: item?.title ?? "",
    summary: item?.summary ?? "",
    body: item?.body ?? "",
    category: item?.category ?? defaultCategory,
    eventDate: item?.eventDate ?? "",
    coverMediaId: item?.coverMediaId ?? "",
    expiresOn: item?.expiresOn ?? "",
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setValue = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    const next = {};
    const title = form.title.trim();
    const summary = form.summary.trim();
    const body = form.body.trim();
    if (title.length < 3 || title.length > 150) next.title = "Title must be 3 to 150 characters.";
    if (summary.length < 3 || summary.length > 300) next.summary = "Summary must be 3 to 300 characters.";
    if (body.length < 3 || body.length > 10000) next.body = "Details must be 3 to 10000 characters.";
    if (form.category === "Event" && !form.eventDate) next.eventDate = "Choose the event date.";
    if (form.expiresOn && form.expiresOn !== item?.expiresOn && form.expiresOn < todayIST()) next.expiresOn = "Expiry date cannot be before today.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const values = {
      title,
      summary,
      body,
      category: form.category,
      eventDate: form.eventDate || null,
      coverMediaId: form.coverMediaId.trim() || null,
      expiresOn: form.expiresOn || null,
    };
    // When editing, send only what changed (an unchanged, already-passed expiry date would be refused by the server).
    const payload = editing ? Object.fromEntries(Object.entries(values).filter(([k, v]) => (item[k] ?? null) !== v)) : values;
    if (editing && Object.keys(payload).length === 0) return onClose();

    setBusy(true);
    try {
      await onSubmit(payload);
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
      title={editing ? "Edit News or Event" : "Create News or Event"}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={busy} onClick={submit}>{editing ? "Save Changes" : "Save as Draft"}</Button>
        </>
      }
    >
      <Input label="Title" required value={form.title} onChange={set("title")} maxLength={150} error={errors.title} />
      <Textarea label="Short summary" required value={form.summary} onChange={set("summary")} maxLength={300} error={errors.summary} />
      <Textarea label="Details" required value={form.body} onChange={set("body")} maxLength={10000} error={errors.body} className="min-h-[160px]" />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Select label="Category" required value={form.category} onChange={set("category")} options={CATEGORIES} />
        <DatePicker label={form.category === "Event" ? "Event date" : "Event date (optional)"} required={form.category === "Event"} value={form.eventDate} onChange={setValue("eventDate")} clearable error={errors.eventDate} />
        <DatePicker label="Expiry date (optional)" value={form.expiresOn} onChange={setValue("expiresOn")} min={todayIST()} clearable error={errors.expiresOn} />
        <MediaPicker label="Cover image (optional)" value={form.coverMediaId} onChange={setValue("coverMediaId")} />
      </div>
      {!editing && <p className="hint-text mt-0">New items are saved as a draft. Publish them from the list when they are ready.</p>}
      {errors.form && <p className="error-text" role="alert">{errors.form}</p>}
    </Modal>
  );
}

export default function NewsEventsManager({ role }) {
  const toast = useToast();
  const [tab, setTab] = useState("News");
  const [editor, setEditor] = useState(null); // null = closed, {} = create, item = edit
  const [statusChange, setStatusChange] = useState(null); // { item, action }
  const [removing, setRemoving] = useState(null);

  const list = useFetch(() => listNews({ category: tab }), [tab]);
  const rows = asItems(list.data);

  const save = async (payload) => {
    const editing = Boolean(editor && idOf(editor));
    if (editing) await updateNews(idOf(editor), payload);
    else await createNews(payload);
    toast.success(editing ? "Changes saved." : "Saved as a draft.");
    setEditor(null);
    list.reload();
  };

  const applyStatus = async () => {
    const { item, action } = statusChange;
    try {
      await changeNewsStatus(idOf(item), { action });
      toast.success(action === "publish" ? "Published on the website." : "Archived.");
      setStatusChange(null);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async () => {
    try {
      await deleteNews(idOf(removing));
      toast.success("Deleted.");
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
        <div className="min-w-[220px]">
          <p className="m-0 font-semibold text-heading">{row.title}</p>
          <p className="m-0 line-clamp-2 text-caption font-normal text-muted">{row.summary}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.isExpired ? "Expired" : row.status} />,
    },
    ...(tab === "Event" ? [{ key: "eventDate", header: "Event Date", className: "whitespace-nowrap", render: (row) => formatDateOnly(row.eventDate) }] : []),
    { key: "expiresOn", header: "Expires", className: "whitespace-nowrap", render: (row) => (row.expiresOn ? formatDateOnly(row.expiresOn) : "Never") },
    { key: "publishedOn", header: "Published", className: "whitespace-nowrap", render: (row) => (row.publishedOn ? formatDateOnly(row.publishedOn) : "-") },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "whitespace-nowrap",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <IconButton icon={Pencil} label="Edit" onClick={() => setEditor(row)} />
          {row.status !== "Published" && <IconButton icon={Send} label="Publish" onClick={() => setStatusChange({ item: row, action: "publish" })} />}
          {row.status === "Published" && <IconButton icon={Archive} label="Archive" onClick={() => setStatusChange({ item: row, action: "archive" })} />}
          {row.status === "Draft" && <IconButton icon={Trash2} label="Delete draft" onClick={() => setRemoving(row)} />}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="News & Events"
        subtitle={role === ROLES.ADMIN ? "Manage all news and events for the AISC website." : "Manage website news and events for the AISC community."}
        actions={<Button icon={Plus} onClick={() => setEditor({})}>Create News or Event</Button>}
      />

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      <Card>
        <DataTable
          columns={columns}
          rows={rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyTitle="No news or events yet"
          emptyText="Create an update to share with the AISC community."
        />
      </Card>

      {editor && <NewsModal key={idOf(editor) ?? "new"} item={idOf(editor) ? editor : null} defaultCategory={tab} onSubmit={save} onClose={() => setEditor(null)} />}

      <ConfirmDialog
        open={Boolean(statusChange)}
        title={statusChange?.action === "publish" ? "Publish to the website" : "Archive"}
        message={
          statusChange?.action === "publish"
            ? `Publish "${statusChange?.item?.title}"? It becomes visible to everyone on the public website.`
            : `Archive "${statusChange?.item?.title}"? It will be removed from the public website.`
        }
        confirmLabel={statusChange?.action === "publish" ? "Publish" : "Archive"}
        onConfirm={applyStatus}
        onClose={() => setStatusChange(null)}
      />

      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete draft"
        message={`Delete "${removing?.title ?? "this draft"}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
