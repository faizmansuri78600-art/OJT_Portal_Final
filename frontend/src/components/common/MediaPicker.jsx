import { useState } from "react";
import Modal from "./Modal.jsx";
import Loader from "./Loader.jsx";
import ErrorState from "./ErrorState.jsx";
import EmptyState from "./EmptyState.jsx";
import usePublicContent from "../../hooks/usePublicContent.js";
import { listMedia } from "../../services/websiteService.js";
import { assetUrl } from "../../services/api.js";

function PickerList({ value, onPick }) {
  const { data, loading, error, reload } = usePublicContent(() => listMedia(), []);
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) return <EmptyState text="No images yet. Upload one in the Media Library first." />;
  return (
    <div className="picker-grid">
      {data.map((m) => (
        <button type="button" key={m._id} className={m._id === value ? "selected" : ""} onClick={() => onPick(m._id)} title={m.altText || m.fileName}>
          <img src={assetUrl(m.url)} alt={m.altText || ""} />
          <small>{m._id}</small>
        </button>
      ))}
    </div>
  );
}

// value = media id or null. Shows the chosen image and lets the user pick another or remove it.
export default function MediaPicker({ label = "Image", value, onChange, mediaById }) {
  const [open, setOpen] = useState(false);
  const current = value && mediaById ? mediaById[value] : null;
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="row">
        {current && <img className="picker-thumb" src={assetUrl(current.url)} alt={current.altText || ""} />}
        <span className="muted">{value ? value : "No image"}</span>
        <button type="button" className="btn btn-small" onClick={() => setOpen(true)}>{value ? "Change" : "Choose image"}</button>
        {value && <button type="button" className="btn btn-small" onClick={() => onChange(null)}>Remove</button>}
      </div>
      {open && (
        <Modal title="Choose an image" onClose={() => setOpen(false)}>
          <PickerList value={value} onPick={(id) => { onChange(id); setOpen(false); }} />
        </Modal>
      )}
    </div>
  );
}
