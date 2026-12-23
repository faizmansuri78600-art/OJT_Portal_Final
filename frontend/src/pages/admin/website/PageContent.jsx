import { useCallback, useEffect, useState } from "react";
import usePublicContent from "../../../hooks/usePublicContent.js";
import { listPages, listMedia, savePageDraft, publishPage, rollbackPage } from "../../../services/websiteService.js";
import { getApiError } from "../../../utils/apiError.js";
import { formatTimestampIST } from "../../../utils/formatDate.js";
import { WEB_SECTIONS, SECTION_LABELS } from "../../../constants/statuses.js";
import Loader from "../../../components/common/Loader.jsx";
import ErrorState from "../../../components/common/ErrorState.jsx";
import Notice from "../../../components/common/Notice.jsx";
import ConfirmDialog from "../../../components/common/ConfirmDialog.jsx";
import MediaPicker from "../../../components/common/MediaPicker.jsx";

// OWNER: Faizan
// Route: /admin/website/pages   W4 to W7: edit the fixed sections of Home, About and Contact.
// Save Draft keeps the public site unchanged (S51). Publish makes the Draft live (S52). Rollback goes one step back (S53).
// Every save sends the version the admin saw; a stale version returns 409 and nothing is overwritten (S67, WM5).
const PAGE_LABELS = { home: "Home", about: "About", contact: "Contact" };

// The form always has every section of the page, in the fixed order.
const toForm = (page) => {
  const source = new Map(((page.draft || page.published).sections || []).map((s) => [s.key, s]));
  return WEB_SECTIONS[page.pageKey].map((key) => {
    const s = source.get(key) || {};
    return { key, title: s.title || "", body: s.body || "", imageMediaId: s.imageMediaId || null };
  });
};

export default function PageContent() {
  const { data, loading, error, reload } = usePublicContent(() => listPages(), []);
  const { data: media } = usePublicContent(() => listMedia(), []);
  const [pages, setPages] = useState([]);
  const [active, setActive] = useState("home");
  const [sections, setSections] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [conflict, setConflict] = useState(false);

  const page = pages.find((p) => p.pageKey === active);

  const load = useCallback((list, key) => {
    const p = list.find((x) => x.pageKey === key);
    if (p) { setSections(toForm(p)); setDirty(false); }
  }, []);

  useEffect(() => { if (data) { setPages(data); setConflict(false); load(data, active); } }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!page) return <ErrorState message="Page content is missing. Import the website data first." onRetry={reload} />;

  const mediaById = media ? Object.fromEntries(media.map((m) => [m._id, m])) : {};
  const replace = (after) => setPages((list) => list.map((p) => (p.pageKey === after.pageKey ? after : p)));

  const switchTab = (key) => {
    if (dirty) { setMessage({ type: "error", text: "Save the draft before you switch to another page, or reload to discard your changes." }); return; }
    setActive(key);
    setMessage({ type: "", text: "" });
    load(pages, key);
  };

  const run = async (action, okText) => {
    setBusy(true);
    setMessage({ type: "", text: "" });
    try {
      const after = await action();
      replace(after);
      setSections(toForm(after));
      setDirty(false);
      setMessage({ type: "success", text: okText });
    } catch (err) {
      const e = getApiError(err);
      if (e.status === 409 && e.code === "VERSION_CONFLICT") setConflict(true);
      setMessage({ type: "error", text: e.message });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const change = (key, field, value) => {
    setSections((list) => list.map((s) => (s.key === key ? { ...s, [field]: value } : s)));
    setDirty(true);
  };

  const saveDraft = () => run(() => savePageDraft(page.pageKey, { version: page.version, sections }), "Draft saved. The public site still shows the old text until you publish.");
  const doPublish = () => run(() => publishPage(page.pageKey, page.version), "Page published. The public site shows the new text within a minute.");
  const doRollback = () => run(() => rollbackPage(page.pageKey, page.version), "Rolled back to the previous version.");

  return (
    <div className="stack" style={{ maxWidth: 820 }}>
      <h1>Page content</h1>

      <div className="tabs" role="tablist">
        {Object.keys(PAGE_LABELS).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={k === active} className={k === active ? "active" : ""} onClick={() => switchTab(k)}>
            {PAGE_LABELS[k]}
          </button>
        ))}
      </div>

      <div className="row">
        <span className="badge badge-success">Published v{page.version}</span>
        {page.draft && <span className="badge badge-warning">Draft pending</span>}
        {dirty && <span className="badge badge-info">Unsaved changes</span>}
        <span className="muted">Published on {formatTimestampIST(page.published.publishedOn)}</span>
      </div>

      <Notice type={message.type || "info"}>{message.text}</Notice>
      {conflict && (
        <Notice type="error">
          Someone else changed this page. <button type="button" className="btn btn-small" onClick={reload}>Reload the page content</button>
        </Notice>
      )}

      {sections.map((s) => (
        <section key={s.key} className="card">
          <h3>{SECTION_LABELS[s.key] || s.key}</h3>
          <div className="field">
            <label htmlFor={`t-${s.key}`}>Title</label>
            <input id={`t-${s.key}`} value={s.title} maxLength={150} onChange={(e) => change(s.key, "title", e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`b-${s.key}`}>Text</label>
            <textarea id={`b-${s.key}`} value={s.body} maxLength={10000} onChange={(e) => change(s.key, "body", e.target.value)} />
            <span className="hint">Plain text. Leave a blank line between paragraphs. HTML tags are removed when you save.</span>
          </div>
          <MediaPicker label="Image" value={s.imageMediaId} mediaById={mediaById} onChange={(id) => change(s.key, "imageMediaId", id)} />
        </section>
      ))}

      <div className="row">
        <button type="button" className="btn btn-primary" disabled={busy || conflict || !dirty} onClick={saveDraft}>Save draft</button>
        <button type="button" className="btn" disabled={busy || conflict || dirty || !page.draft} onClick={() => setConfirm("publish")}
          title={dirty ? "Save the draft first" : !page.draft ? "There is no draft to publish" : ""}>Publish</button>
        <button type="button" className="btn" disabled={busy || conflict || !page.previous} onClick={() => setConfirm("rollback")}
          title={!page.previous ? "No previous version stored" : ""}>Rollback</button>
      </div>
      <p className="hint">Rollback goes one step back. Pressing it again swaps back (only one previous version is stored).</p>

      {confirm === "publish" && (
        <ConfirmDialog open title="Publish this page?" message="The draft becomes the live text on the public website." confirmLabel="Publish" busy={busy} onConfirm={doPublish} onClose={() => setConfirm(null)} />
      )}
      {confirm === "rollback" && (
        <ConfirmDialog open title="Roll back this page?" message="The previous published version becomes live again." confirmLabel="Rollback" danger busy={busy} onConfirm={doRollback} onClose={() => setConfirm(null)} />
      )}
    </div>
  );
}
