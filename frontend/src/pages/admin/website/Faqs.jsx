import { useMemo, useState } from "react";
import { Archive, Building2, GraduationCap, HelpCircle, Pencil, Plus, Trash2, Upload, Users } from "lucide-react";
import { Button, ConfirmDialog, DataTable, FilterBar, IconButton, Input, Modal, SearchInput, Select, StatusBadge, Textarea, useToast } from "../../../components/common";
import useFetch from "../../../hooks/useFetch.js";
import { getErrorMessage } from "../../../services/api.js";
import { changeFaqStatus, createFaq, deleteFaq, listFaqs, updateFaq } from "../../../services/websiteService.js";
import { asItems, idOf } from "../../../utils/data.js";
import { cn } from "../../../utils/cn.js";

// OWNER: Ayesha | Route: /admin/website/faqs
// Data: GET /admin/website/faqs (plain array), POST, PUT /:id, PATCH /:id/status { action }, DELETE /:id (Draft only).
// The list has no paging on the server, so search, filters and paging work on the loaded list.

const PAGE_SIZE = 5;
const CATEGORIES = {
  General: { icon: GraduationCap, badge: "badge-info" },
  Student: { icon: Users, badge: "badge-accent" },
  Company: { icon: Building2, badge: "badge-warning" },
};
const CATEGORY_OPTIONS = Object.keys(CATEGORIES);

function validate(f) {
  const errors = {};
  const question = f.question.trim(), answer = f.answer.trim();
  if (question.length < 3) errors.question = "Enter the question (at least 3 characters).";
  else if (question.length > 200) errors.question = "Question can be at most 200 characters.";
  if (answer.length < 3) errors.answer = "Enter the answer (at least 3 characters).";
  else if (answer.length > 2000) errors.answer = "Answer can be at most 2000 characters.";
  const order = Number(f.displayOrder);
  if (f.displayOrder === "" || !Number.isInteger(order) || order < 0 || order > 9999) errors.displayOrder = "Enter a whole number from 0 to 9999.";
  return errors;
}

function FaqFormModal({ item, nextOrder, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(item);
  const [f, setF] = useState(() => ({
    question: item?.question || "",
    answer: item?.answer || "",
    category: item?.category || "General",
    displayOrder: item ? String(item.displayOrder ?? 0) : String(nextOrder),
  }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setF((prev) => ({ ...prev, [key]: e.target.value }));

  const save = async () => {
    const found = validate(f);
    setErrors(found);
    if (Object.keys(found).length) return;
    const body = { question: f.question.trim(), answer: f.answer.trim(), category: f.category, displayOrder: Number(f.displayOrder) };
    setSaving(true);
    try {
      if (editing) await updateFaq(idOf(item), body);
      else await createFaq(body);
      toast.success(editing ? "Changes saved." : "Saved as Draft. Publish it when it is ready.");
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open wide title={editing ? "Edit FAQ" : "Add FAQ"} onClose={saving ? undefined : onClose}
      footer={<>
        <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button loading={saving} onClick={save}>{editing ? "Save Changes" : "Save as Draft"}</Button>
      </>}>
      <Input label="Question" required maxLength={200} value={f.question} onChange={set("question")} error={errors.question} />
      <Textarea label="Answer" required rows={6} maxLength={2000} value={f.answer} onChange={set("answer")} error={errors.answer} hint={`${f.answer.length} / 2000. Plain text only.`} />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Select label="Category" required value={f.category} onChange={set("category")} options={CATEGORY_OPTIONS} />
        <Input label="Display order" type="number" min={0} max={9999} step={1} required value={f.displayOrder} onChange={set("displayOrder")} error={errors.displayOrder} hint="Smaller numbers show first within a category." />
      </div>
    </Modal>
  );
}

export default function Faqs() {
  const toast = useToast();
  const faqs = useFetch(() => listFaqs());

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | { item }
  const [confirm, setConfirm] = useState(null); // { kind, item }

  const all = useMemo(() => asItems(faqs.data), [faqs.data]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((x) => (!category || x.category === category) && (!status || x.status === status) && (!q || `${x.question} ${x.answer}`.toLowerCase().includes(q)));
  }, [all, query, category, status]);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((x, i) => ({ ...x, _n: (page - 1) * PAGE_SIZE + i + 1 }));
  const nextOrder = all.reduce((max, x) => Math.max(max, Number(x.displayOrder) || 0), 0) + 1;

  const pick = (setter) => (value) => { setter(value); setPage(1); };

  const runConfirm = async () => {
    const { kind, item } = confirm;
    try {
      if (kind === "delete") await deleteFaq(idOf(item));
      else await changeFaqStatus(idOf(item), { action: kind });
      toast.success(kind === "delete" ? "Deleted." : kind === "publish" ? "Published on the website." : "Archived.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirm(null);
      faqs.reload();
    }
  };

  const columns = [
    { key: "n", header: "#", render: (r) => <span className="text-body">{r._n}</span> },
    {
      key: "question", header: "Question",
      render: (r) => (
        <div className="min-w-[240px]">
          <p className="m-0 font-semibold text-heading">{r.question}</p>
          <p className="m-0 line-clamp-1 text-caption text-muted">{r.answer}</p>
        </div>
      ),
    },
    {
      key: "category", header: "Category",
      render: (r) => {
        const c = CATEGORIES[r.category];
        const Icon = c?.icon || HelpCircle;
        return <span className={cn("badge gap-1.5", c?.badge || "badge-neutral")}><Icon size={14} aria-hidden="true" />{r.category}</span>;
      },
    },
    { key: "displayOrder", header: "Order", render: (r) => r.displayOrder ?? "-" },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions", header: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1">
          <IconButton icon={Pencil} label={`Edit: ${r.question}`} className="bg-tint-blue-chip text-tint-blue-icon" onClick={() => setForm({ item: r })} />
          {r.status !== "Published" && <IconButton icon={Upload} label={`Publish: ${r.question}`} className="bg-success-bg text-success-text" onClick={() => setConfirm({ kind: "publish", item: r })} />}
          {r.status === "Published" && <IconButton icon={Archive} label={`Archive: ${r.question}`} className="bg-warning-bg text-warning-text" onClick={() => setConfirm({ kind: "archive", item: r })} />}
          {r.status === "Draft" && <IconButton icon={Trash2} label={`Delete: ${r.question}`} className="bg-danger-bg text-danger-text" onClick={() => setConfirm({ kind: "delete", item: r })} />}
        </div>
      ),
    },
  ];

  const confirmText = {
    publish: { title: "Publish this FAQ?", message: "It will appear on the public FAQ page straight away.", label: "Publish" },
    archive: { title: "Archive this FAQ?", message: "It will be removed from the public FAQ page. You can publish it again later.", label: "Archive" },
    delete: { title: "Delete this draft?", message: "This cannot be undone.", label: "Delete" },
  }[confirm?.kind || "publish"];

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="m-0 text-heading">FAQs</h1>
          <p className="mb-0 mt-1 text-body">Manage frequently asked questions and their answers for the public website.</p>
        </div>
        <Button icon={Plus} onClick={() => setForm({ item: null })}>Add FAQ</Button>
      </div>

      <FilterBar>
        <SearchInput value={query} onChange={pick(setQuery)} placeholder="Search by question or keyword..." />
        <Select aria-label="Category" fieldClassName="min-w-[160px]" value={category} onChange={(e) => pick(setCategory)(e.target.value)} placeholder="All Categories" options={CATEGORY_OPTIONS} />
        <Select aria-label="Status" fieldClassName="min-w-[150px]" value={status} onChange={(e) => pick(setStatus)(e.target.value)} placeholder="All Status" options={["Draft", "Published", "Archived"]} />
      </FilterBar>

      <DataTable
        columns={columns}
        rows={rows}
        loading={faqs.loading}
        error={faqs.error}
        onRetry={faqs.reload}
        page={page}
        limit={PAGE_SIZE}
        total={filtered.length}
        onPageChange={setPage}
        emptyTitle={all.length ? "Nothing matches" : "No FAQs yet"}
        emptyText={all.length ? "Try another category, status or search." : "Use Add FAQ to create the first question."}
      />
      {!faqs.loading && !faqs.error && filtered.length > 0 && (
        <p className="mt-3 text-sm text-muted">Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} entries</p>
      )}

      {form && <FaqFormModal key={form.item ? idOf(form.item) : "new"} item={form.item} nextOrder={nextOrder} onClose={() => setForm(null)} onSaved={() => { setForm(null); faqs.reload(); }} />}

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirmText.title}
        message={confirm ? `${confirm.item.question} ${confirmText.message}` : ""}
        confirmLabel={confirmText.label}
        danger={confirm?.kind === "delete"}
        onConfirm={runConfirm}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}
