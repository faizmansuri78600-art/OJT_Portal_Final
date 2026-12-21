import { useState } from "react";
import usePublicContent from "../../../hooks/usePublicContent.js";
import { listMedia, uploadMedia, deleteMedia } from "../../../services/websiteService.js";
import { assetUrl } from "../../../services/api.js";
import { errorMessage } from "../../../utils/apiError.js";
import Loader from "../../../components/common/Loader.jsx";
import ErrorState from "../../../components/common/ErrorState.jsx";
import EmptyState from "../../../components/common/EmptyState.jsx";
import Notice from "../../../components/common/Notice.jsx";
import ConfirmDialog from "../../../components/common/ConfirmDialog.jsx";

// OWNER: Junaid
// Route: /admin/website/media   W23 to W25. JPG, PNG, WebP up to 2 MB. Files go to public-media/ only (R23).
const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED = /\.(jpe?g|png|webp)$/i;

export function checkFile(file) {
  if (!file) return "Choose an image file.";
  if (!ALLOWED.test(file.name)) return "Only JPG, PNG or WebP images are allowed.";
  if (file.size > MAX_BYTES) return "The image is larger than 2 MB.";
  return "";
}

const kb = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function usageText(u) {
  if (!u || !u.total) return "Not used";
  const parts = [];
  if (u.site) parts.push("site logo");
  if (u.pages) parts.push(`${u.pages} page section${u.pages > 1 ? "s" : ""}`);
  if (u.news) parts.push(`${u.news} news`);
  if (u.stories) parts.push(`${u.stories} stor${u.stories > 1 ? "ies" : "y"}`);
  if (u.partners) parts.push(`${u.partners} partner${u.partners > 1 ? "s" : ""}`);
  return `Used by: ${parts.join(", ")}`;
}

export default function MediaLibrary() {
  const { data, loading, error, reload } = usePublicContent(() => listMedia(), []);
  const [file, setFile] = useState(null);
  const [alt, setAlt] = useState("");
  const [fileKey, setFileKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const upload = async (e) => {
    e.preventDefault();
    const problem = checkFile(file);
    if (problem) { setMessage({ type: "error", text: problem }); return; }
    setUploading(true);
    setMessage({ type: "", text: "" });
    try {
      await uploadMedia(file, alt);
      setFile(null); setAlt(""); setFileKey((k) => k + 1);
      setMessage({ type: "success", text: "Image uploaded." });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await deleteMedia(toDelete._id);
      setMessage({ type: "success", text: "Image deleted." });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  return (
    <div className="stack">
      <h1>Media library</h1>

      <form className="card" onSubmit={upload} noValidate>
        <h3>Upload an image</h3>
        <div className="field">
          <label htmlFor="media-file">Image (JPG, PNG or WebP, max 2 MB)</label>
          <input key={fileKey} id="media-file" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0] || null)} />
        </div>
        <div className="field">
          <label htmlFor="media-alt">Alt text (describes the image for screen readers)</label>
          <input id="media-alt" value={alt} maxLength={200} onChange={(e) => setAlt(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary" disabled={uploading}>{uploading ? "Uploading..." : "Upload"}</button>
      </form>

      <Notice type={message.type || "info"}>{message.text}</Notice>

      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && !data.length && <EmptyState text="No images yet." />}
      {data && data.length > 0 && (
        <div className="auto-grid">
          {data.map((m) => (
            <div key={m._id} className="card media-card">
              <img src={assetUrl(m.url)} alt={m.altText || ""} />
              <p><strong>{m._id}</strong> <span className="muted">{kb(m.sizeBytes)}</span></p>
              <p className="muted" style={{ margin: 0 }}>{m.altText || "No alt text"}</p>
              <p className="hint">{usageText(m.usage)}</p>
              <button type="button" className="btn btn-danger btn-small" onClick={() => setToDelete(m)}>Delete</button>
            </div>
          ))}
        </div>
      )}

      {toDelete && (
        <ConfirmDialog title="Delete this image?" message={`${toDelete._id} will be removed from the library and the server.`} confirmLabel="Delete" danger busy={deleting} onConfirm={remove} onCancel={() => setToDelete(null)} />
      )}
    </div>
  );
}
