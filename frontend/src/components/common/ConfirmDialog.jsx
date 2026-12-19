import { useState } from "react";
import Modal from "./Modal.jsx";
import Button from "./Button.jsx";
import { Textarea } from "./Field.jsx";

// Confirm an action. needReason = true shows a required reason box (rejects, terminate, suspend: rule R12).
// onConfirm(reason) may be async; the button shows a spinner while it runs.
export default function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", danger = false, needReason = false, onConfirm, onClose }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (needReason && reason.trim().length < 3) return setError("Please enter a reason (at least 3 characters).");
    setBusy(true);
    try {
      await onConfirm(reason.trim());
      setReason("");
      setError("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title={title} onClose={onClose}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant={danger ? "danger" : "primary"} loading={busy} onClick={submit}>{confirmLabel}</Button>
      </>}>
      {message && <p className="mt-0 text-sm text-body">{message}</p>}
      {needReason && <Textarea label="Reason" required value={reason} onChange={(e) => setReason(e.target.value)} error={error} />}
    </Modal>
  );
}
