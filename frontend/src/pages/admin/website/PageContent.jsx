import { useEffect, useState } from "react";
import { Home, Info, Mail, Image as ImageIcon, Layers, Workflow, Save, Upload, RotateCcw, UploadCloud, FileText } from "lucide-react";
import { Button, Card, ConfirmDialog, DataState, Input, Textarea, Notice, PageHeader, useToast } from "../../../components/common";
import useFetch from "../../../hooks/useFetch.js";
import { getErrorMessage, assetUrl } from "../../../services/api.js";
import { listPages, listMedia, uploadMedia, savePageDraft, publishPage, rollbackPage } from "../../../services/websiteService.js";
import { WEB_SECTIONS, SECTION_LABELS } from "../../../constants/statuses.js";
import { asItems, idOf } from "../../../utils/data.js";

const TABS = [["home", "Home", Home], ["about", "About", Info], ["contact", "Contact", Mail]];
const ICONS = { hero: ImageIcon, highlights: Layers, process: Workflow };
const MAX = 2 * 1024 * 1024; // backend limit

const toForm = (page) => WEB_SECTIONS[page.pageKey].map((key) => {
  const s = (page.draft || page.published)?.sections?.find((x) => x.key === key) || {};
  return { key, title: s.title || "", body: s.body || "", imageMediaId: s.imageMediaId || null };
});

export default function PageContent() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useFetch(() => listPages(), []);
  const media = useFetch(() => listMedia(), []);
  const [active, setActive] = useState("home");
  const [form, setForm] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [confirm, setConfirm] = useState("");
  const [conflict, setConflict] = useState(false);
  const [tried, setTried] = useState(false);
  const page = asItems(data).find((p) => p.pageKey === active);

  const reset = (p) => { setForm(p ? toForm(p) : []); setDirty(false); setTried(false); };
  useEffect(() => { reset(page); setConflict(false); }, [data, active]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (key, patch) => { setForm((f) => f.map((s) => (s.key === key ? { ...s, ...patch } : s))); setDirty(true); };

  const run = async (name, action, message) => {
    setBusy(name);
    try {
      const after = await action();
      setData((list) => asItems(list).map((p) => (p.pageKey === after.pageKey ? after : p)));
      toast.success(message);
    } catch (err) {
      if (err?.response?.status === 409 && err.response.data?.code === "VERSION_CONFLICT") setConflict(true);
      toast.error(getErrorMessage(err));
    } finally { setBusy(""); setConfirm(""); }
  };

  const save = () => {
    setTried(true);
    if (form.some((s) => !s.title.trim() || !s.body.trim())) return toast.error("Fill in every title and body.");
    return run("save", () => savePageDraft(active, { version: page.version, sections: form }), "Draft saved");
  };
  const askPublish = () => {
    setTried(true);
    if (form.some((s) => !s.imageMediaId)) return toast.error("Add an image to every section, then save the draft.");
    return setConfirm("publish");
  };

  const upload = async (key, file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > MAX) return toast.error("Use a JPG, PNG or WEBP image up to 2 MB.");
    const body = new FormData();
    body.append("file", file);
    body.append("altText", file.name.slice(0, 200));
    setBusy(key);
    try {
      const saved = await uploadMedia(body);
      await media.reload();
      change(key, { imageMediaId: idOf(saved) });
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(""); }
  };

  const locked = Boolean(busy) || conflict || !page;
  return (
    <>
      <PageHeader title="Page Content" subtitle="Manage website pages and published content." actions={
        <div className="flex flex-wrap items-center gap-3">
          {page?.draft && <span className="inline-flex items-center gap-2 text-sm font-semibold text-heading"><FileText size={16} /> Draft pending</span>}
          <Button variant="secondary" icon={Save} loading={busy === "save"} disabled={locked || !dirty} onClick={save}>Save Draft</Button>
          <Button icon={Upload} disabled={locked || dirty || !page?.draft} onClick={askPublish}>Publish</Button>
          <Button variant="secondary" icon={RotateCcw} disabled={locked || !page?.previous} onClick={() => setConfirm("rollback")}>Rollback</Button>
        </div>} />

      <div className="mb-4 inline-flex flex-wrap gap-2 rounded-lg border border-line bg-surface p-1" role="tablist">
        {TABS.map(([key, label, Icon]) => (
          <Button key={key} role="tab" aria-selected={active === key} variant={active === key ? "primary" : "secondary"} icon={Icon}
            onClick={() => (dirty ? toast.error("Save the draft before switching pages.") : setActive(key))}>{label}</Button>
        ))}
      </div>

      {conflict && <Notice type="error">Content changed, reload. <Button size="sm" onClick={reload}>Reload</Button></Notice>}

      <DataState loading={loading} error={error} onRetry={reload} empty={!page} emptyTitle="No page content" emptyText="Import the website data first.">
        <p className="mb-4 flex items-center gap-3 rounded-lg bg-surface-alt p-3 text-sm text-body">
          <Info size={18} /> Content is plain text (no HTML). Sections are fixed: {form.map((s) => SECTION_LABELS[s.key] || s.key).join(", ")}.
        </p>
        <div className="space-y-4">
          {form.map((s) => {
            const Icon = ICONS[s.key] || FileText;
            const image = asItems(media.data).find((m) => idOf(m) === s.imageMediaId);
            return (
              <Card key={s.key}>
                <div className="grid gap-4 md:grid-cols-[8rem_1fr] xl:grid-cols-[8rem_1fr_22rem]">
                  <div className="border-line md:border-r">
                    <span className="inline-flex rounded-lg bg-surface-alt p-3 text-link"><Icon size={28} /></span>
                    <h2 className="mt-2 text-lg font-bold text-heading">{SECTION_LABELS[s.key] || s.key}</h2>
                  </div>
                  <div>
                    <Input label="Title" required maxLength={150} value={s.title} placeholder="Enter title"
                      error={tried && !s.title.trim() ? "Title is required" : ""} onChange={(e) => change(s.key, { title: e.target.value })} />
                    <Textarea label="Body" required maxLength={10000} value={s.body} placeholder="Enter body (plain text only)"
                      error={tried && !s.body.trim() ? "Body is required" : ""} onChange={(e) => change(s.key, { body: e.target.value })} />
                  </div>
                  <div className="md:col-start-2 xl:col-start-auto">
                    <p className="label">Image <span className="text-danger-text">*</span></p>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-line p-2 text-center text-sm text-heading focus-within:ring-2"
                        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!busy) upload(s.key, e.dataTransfer.files[0]); }}>
                        <UploadCloud size={24} className="text-link" />
                        {busy === s.key ? "Uploading..." : "Choose Image or Drag & Drop"}
                        <span className="text-muted">JPG, PNG, WEBP (Max 2 MB)</span>
                        <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" disabled={Boolean(busy)}
                          onChange={(e) => { upload(s.key, e.target.files[0]); e.target.value = ""; }} />
                      </label>
                      <div className="flex items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-alt">
                        {image ? <img src={assetUrl(image.url)} alt={image.altText || ""} className="h-28 w-full object-cover" /> : <ImageIcon size={40} className="text-muted" />}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </DataState>

      {confirm && <ConfirmDialog open title={confirm === "publish" ? "Publish this page?" : "Roll back this page?"}
        message={confirm === "publish" ? "The draft becomes live on the public website." : "The previous published version becomes live again."}
        confirmLabel={confirm === "publish" ? "Publish" : "Rollback"} onClose={() => setConfirm("")}
        onConfirm={() => run(confirm, () => (confirm === "publish" ? publishPage : rollbackPage)(active, { version: page.version }), confirm === "publish" ? "Published" : "Rolled back")} />}
    </>
  );
}
