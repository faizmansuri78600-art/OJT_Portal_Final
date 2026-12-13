import Modal from "./Modal.jsx";

// Built into the page: window.confirm() does not exist in published pages and is not accessible.
export default function ConfirmDialog({ title = "Are you sure?", message, confirmLabel = "Confirm", danger = false, busy = false, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p>{message}</p>
      <div className="row">
        <button type="button" className={`btn ${danger ? "btn-danger" : "btn-primary"}`} disabled={busy} onClick={onConfirm}>{busy ? "Please wait..." : confirmLabel}</button>
        <button type="button" className="btn" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </Modal>
  );
}
