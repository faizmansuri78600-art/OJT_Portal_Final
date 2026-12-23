import { useMemo, useState } from "react";
import { Archive, CalendarDays, Image as ImageIcon, Megaphone, Newspaper, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { Button, ConfirmDialog, DataTable, FilterBar, IconButton, Input, MediaPicker, Modal, Select, SearchInput, StatusBadge, Textarea, useToast } from "../../../components/common";
import { ROLES } from "../../../constants/roles.js";
import useFetch from "../../../hooks/useFetch.js";
import { assetUrl, getErrorMessage } from "../../../services/api.js";
import { changeNewsStatus, createNews, deleteNews, listMedia, listNews, updateNews } from "../../../services/websiteService.js";
import { asItems, idOf } from "../../../utils/data.js";
import { formatDateIST, formatDateOnly, todayIST } from "../../../utils/formatDate.js";
import { cn } from "../../../utils/cn.js";

// OWNER: Ayesha | Route: /admin/website/news (Administrator)
// Data: GET /website/news (plain array), POST /website/news, PUT /website/news/:id,
//       PATCH /website/news/:id/status { action }, DELETE /website/news/:id (Draft only).
// The list has no paging on the server, so tabs, search, status filter and paging work on the loaded list.
// Cover thumbnails come from GET /admin/website/media (Administrator only). For other roles the thumbnail is just an icon.

const PAGE_SIZE = 5;
const CATEGORIES = [
  { key: "News", label: "News", icon: Newspaper, badge: "badge-info" },
  { key: "Event", label: "Events", icon: CalendarDays, badge: "badge-accent" },
  { key: "Notice", label: "Notices", icon: Megaphone, badge: "badge-warning" },
];
const CATEGORY_BY_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));
const STATUS_OPTIONS = [{ value: "", label: "All Status" }, { value: "Draft", label: "Draft" }, { value: "Published", label: "Published" }, { value: "Archived", label: "Archived" }];

const dateOnly = (value) => (value ? String(value).slice(0, 10) : "");

function Thumb({ url, alt }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-md bg-tint-blue-chip text-tint-blue-icon">
        <ImageIcon size={20} aria-hidden="true" />
      </span>
    );
  }
  return <img src={url} alt={alt} loading="lazy" onError={() => setFailed(true)} className="h-12 w-16 shrink-0 rounded-md object-cover" />;
}

function validate(f, original) {
  const errors = {};
  const title = f.title.trim(), summary = f.summary.trim(), body = f.body.trim();
  if (title.length < 3) errors.title = "Enter a title (at least 3 characters).";
  else if (title.length > 150) errors.title = "Title can be at most 150 characters.";
  if (summary.length < 3) errors.summary = "Enter a short summary (at least 3 characters).";
  else if (summary.length > 300) errors.summary = "Summary can be at most 300 characters.";
  if (body.length < 3) errors.body = "Enter the full text (at least 3 characters).";
  else if (body.length > 10000) errors.body = "Text can be at most 10,000 characters.";
  if (f.category === "Event" && !f.eventDate) errors.eventDate = "Event date is required for an Event.";
  const expiryChanged = !original || f.expiresOn !== dateOnly(original.expiresOn);
  if (f.expiresOn && expiryChanged && f.expiresOn < todayIST()) errors.expiresOn = "Expiry date cannot be before today.";
  return errors;
}

function NewsFormModal({ item, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(item);
  const [f, setF] = useState(() => ({
    title: item?.title || "",
    category: item?.category || "News",
    eventDate: dateOnly(item?.eventDate),
    summary: item?.summary || "",
    body: item?.body || "",
    coverMediaId: item?.coverMediaId || "",
    expiresOn: dateOnly(item?.expiresOn),
  }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setF((prev) => ({ ...prev, [key]: e.target.value }));

  const save = async () => {
    const found = validate(f, item);
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = {
      title: f.title.trim(),
      summary: f.summary.trim(),
      body: f.body.trim(),
      category: f.category,
      eventDate: f.category === "Event" ? f.eventDate : null,
      coverMediaId: f.coverMediaId.trim() || null,
    };
    if (!editing || f.expiresOn !== dateOnly(item.expiresOn)) body.expiresOn = f.expiresOn || null;

    setSaving(true);
    try {
      if (editing) await updateNews(idOf(item), body);
      else await createNews(body);
      toast.success(editing ? "Changes saved." : "Saved as Draft. Publish it when it is ready.");
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open wide title={editing ? "Edit News / Event" : "Add News / Event"} onClose={saving ? undefined : onClose}
      footer={<>
        <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button loading={saving} onClick={save}>{editing ? "Save Changes" : "Save as Draft"}</Button>
      </>}>
      <Input label="Title" required maxLength={150} value={f.title} onChange={set("title")} error={errors.title} />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Select label="Type" required value={f.category} onChange={set("category")} options={CATEGORIES.map((c) => ({ value: c.key, label: c.key }))} />
        {f.category === "Event" && <Input label="Event date" type="date" required value={f.eventDate} onChange={set("eventDate")} error={errors.eventDate} />}
      </div>
      <Textarea label="Summary" required rows={2} maxLength={300} value={f.summary} onChange={set("summary")} error={errors.summary} hint={`${f.summary.length} / 300`} />
      <Textarea label="Full text" required rows={6} maxLength={10000} value={f.body} onChange={set("body")} error={errors.body} hint={`${f.body.length} / 10,000. Plain text only.`} />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <MediaPicker label="Cover image" value={f.coverMediaId} onChange={(id) => setF((prev) => ({ ...prev, coverMediaId: id }))} />
        <Input label="Expiry date (optional)" type="date" min={todayIST()} value={f.expiresOn} onChange={set("expiresOn")} error={errors.expiresOn} hint="Hidden from the public site after this date." />
      </div>
    </Modal>
  );
}

export default function NewsEvents() {
  const role = ROLES.ADMIN;
  const toast = useToast();
  const news = useFetch(() => listNews());
  // Thumbnails are optional: a failure (for example a 403 for the coordinator) just means no pictures.
  const media = useFetch(() => listMedia().catch(() => []));

  const [tab, setTab] = useState("News");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | { item }
  const [confirm, setConfirm] = useState(null); // { kind, item }

  const all = useMemo(() => asItems(news.data), [news.data]);
  const urlById = useMemo(() => {
    const map = {};
    asItems(media.data).forEach((m) => { if (m?.url) map[idOf(m)] = assetUrl(m.url); });
    return map;
  }, [media.data]);

  const counts = useMemo(() => CATEGORIES.reduce((acc, c) => ({ ...acc, [c.key]: all.filter((n) => n.category === c.key).length }), {}), [all]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((n) => n.category === tab && (!status || n.status === status) && (!q || `${n.title} ${n.summary}`.toLowerCase().includes(q)));
  }, [all, tab, status, query]);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((n, i) => ({ ...n, _n: (page - 1) * PAGE_SIZE + i + 1 }));

  const changeTab = (key) => { setTab(key); setPage(1); };
  const pick = (setter) => (value) => { setter(value); setPage(1); };

  const runConfirm = async () => {
    const { kind, item } = confirm;
    try {
      if (kind === "delete") await deleteNews(idOf(item));
      else await changeNewsStatus(idOf(item), { action: kind });
      toast.success(kind === "delete" ? "Deleted." : kind === "publish" ? "Published on the website." : "Archived.");
      setConfirm(null);
      news.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setConfirm(null);
      news.reload();
    }
  };

  const columns = [
    { key: "n", header: "#", render: (r) => <span className="text-body">{r._n}</span> },
    {
      key: "title", header: "Title",
      render: (r) => (
        <div className="flex min-w-[220px] items-center gap-3">
          <Thumb url={urlById[r.coverMediaId]} alt="" />
          <div className="min-w-0">
            <p className="m-0 font-semibold text-heading">{r.title}</p>
            {r.summary && <p className="m-0 line-clamp-1 text-caption text-muted">{r.summary}</p>}
          </div>
        </div>
      ),
    },
    {
      key: "category", header: "Type",
      render: (r) => {
        const c = CATEGORY_BY_KEY[r.category];
        const Icon = c?.icon || Newspaper;
        return <span className={cn("badge gap-1.5", c?.badge || "badge-neutral")}><Icon size={14} aria-hidden="true" />{r.category}</span>;
      },
    },
    {
      key: "date", header: tab === "Event" ? "Event Date" : "Published On",
      render: (r) => <span className="whitespace-nowrap">{tab === "Event" && r.eventDate ? formatDateOnly(dateOnly(r.eventDate)) : r.publishedOn ? formatDateIST(r.publishedOn) : "-"}</span>,
    },
    {
      key: "status", header: "Status",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={r.status} />
          {r.isExpired && <StatusBadge status="Expired" />}
        </div>
      ),
    },
    {
      key: "actions", header: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1">
          <IconButton icon={Pencil} label={`Edit ${r.title}`} className="bg-tint-blue-chip text-tint-blue-icon" onClick={() => setForm({ item: r })} />
          {r.status !== "Published" && <IconButton icon={Upload} label={`Publish ${r.title}`} className="bg-success-bg text-success-text" onClick={() => setConfirm({ kind: "publish", item: r })} />}
          {r.status === "Published" && <IconButton icon={Archive} label={`Archive ${r.title}`} className="bg-warning-bg text-warning-text" onClick={() => setConfirm({ kind: "archive", item: r })} />}
          {r.status === "Draft" && <IconButton icon={Trash2} label={`Delete ${r.title}`} className="bg-danger-bg text-danger-text" onClick={() => setConfirm({ kind: "delete", item: r })} />}
        </div>
      ),
    },
  ];

  const confirmText = {
    publish: { title: "Publish this item?", message: "It will appear on the public website straight away.", label: "Publish" },
    archive: { title: "Archive this item?", message: "It will be removed from the public website. You can publish it again later.", label: "Archive" },
    delete: { title: "Delete this draft?", message: "This cannot be undone.", label: "Delete" },
  }[confirm?.kind || "publish"];

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="m-0 text-heading">News &amp; Events</h1>
          <p className="mb-0 mt-1 text-body">{role === ROLES.ADMIN ? "Manage college news and events displayed on the public website." : "Publish news and events for the public website."}</p>
        </div>
        <Button icon={Plus} onClick={() => setForm({ item: null })}>Add News / Event</Button>
      </div>

      <div className="mb-4 flex flex-wrap gap-1 border-b border-line" role="tablist">
        {CATEGORIES.map((c) => {
          const Icon = c.icon;
          const on = tab === c.key;
          return (
            <button key={c.key} type="button" role="tab" aria-selected={on} onClick={() => changeTab(c.key)}
              className={cn("-mb-px inline-flex items-center gap-2 border-b-2 px-4 pb-2.5 pt-2 text-sm font-semibold", on ? "border-link text-link" : "border-transparent text-muted hover:text-heading")}>
              <Icon size={16} aria-hidden="true" />{c.label} ({counts[c.key] || 0})
            </button>
          );
        })}
      </div>

      <FilterBar>
        <SearchInput value={query} onChange={pick(setQuery)} placeholder="Search by title or summary..." />
        <Select aria-label="Status" fieldClassName="min-w-[170px]" value={status} onChange={(e) => pick(setStatus)(e.target.value)} options={STATUS_OPTIONS} />
      </FilterBar>

      <DataTable
        columns={columns}
        rows={rows}
        loading={news.loading}
        error={news.error}
        onRetry={news.reload}
        page={page}
        limit={PAGE_SIZE}
        total={filtered.length}
        onPageChange={setPage}
        emptyTitle={all.length ? "Nothing matches" : "No news or events yet"}
        emptyText={all.length ? "Try another tab, status or search." : "Use Add News / Event to create the first one."}
      />
      {!news.loading && !news.error && filtered.length > 0 && (
        <p className="mt-3 text-sm text-muted">Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} entries</p>
      )}

      {form && <NewsFormModal key={form.item ? idOf(form.item) : "new"} item={form.item} onClose={() => setForm(null)} onSaved={() => { setForm(null); news.reload(); }} />}

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirmText.title}
        message={confirm ? `${confirm.item.title}. ${confirmText.message}` : ""}
        confirmLabel={confirmText.label}
        danger={confirm?.kind === "delete"}
        onConfirm={runConfirm}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}
