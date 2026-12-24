import { useState } from "react";
import { Eye, Upload } from "lucide-react";
import { Button, useToast } from "../common";
import api, { getErrorMessage } from "../../services/api.js";

// OWNER: Hafsa. Upload controls used on the Company Profile page.
export function ProofUpload({ onDone }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const send = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    setBusy(true);
    try {
      await api.post("/companies/me/proof", fd);
      toast.success("Proof letter uploaded");
      await onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <label className="mt-3 block text-sm text-body">
      {busy ? "Uploading..." : "Upload proof letter (PDF, JPG or PNG, max 5 MB)"}
      <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={send} disabled={busy} className="mt-1 block w-full" />
    </label>
  );
}

const FIELDS = [["nameY", "Student name"], ["detailsY", "Training details"], ["footerY", "Certificate ID line"]];

export function CertificateFormat({ company, disabled, onDone }) {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [layout, setLayout] = useState({ nameY: 45, detailsY: 57, footerY: 90, color: "#111111", ...company?.certificateLayout });
  const set = (key) => (e) => setLayout((x) => ({ ...x, [key]: e.target.value }));
  const saved = Boolean(company?.certificateTemplateUrl);

  const save = async () => {
    const fd = new FormData();
    Object.entries(layout).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append("file", file);
    setBusy(true);
    try {
      await api.post("/companies/me/certificate-template", fd);
      toast.success("Certificate format saved");
      setFile(null);
      await onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const showPreview = async () => {
    const tab = window.open("", "_blank");
    try {
      const { data } = await api.get("/companies/me/certificate-template/preview", { responseType: "blob" });
      if (tab) tab.location.href = URL.createObjectURL(data);
    } catch {
      tab?.close();
      toast.error("Could not create the preview. Save your format again.");
    }
  };

  return (
    <div className="flex flex-col gap-3 text-sm text-body">
      <p className="m-0">Upload your blank certificate (PDF, PNG or JPG). Leave empty space where the student details should be printed.</p>
      <input type="file" accept=".pdf,.jpg,.jpeg,.png" aria-label="Certificate format file" disabled={disabled} onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <p className="m-0">Text position, in % from the top:</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {FIELDS.map(([key, label]) => (
          <label key={key}>{label}
            <input type="number" min="5" max="95" className="input" value={layout[key]} onChange={set(key)} disabled={disabled} />
          </label>
        ))}
      </div>
      <label className="flex items-center gap-2">Text colour <input type="color" value={layout.color} onChange={set("color")} disabled={disabled} /></label>
      <div className="flex flex-wrap gap-2">
        <Button icon={Upload} loading={busy} disabled={disabled || (!file && !saved)} onClick={save}>Save format</Button>
        <Button variant="secondary" icon={Eye} disabled={!saved} onClick={showPreview}>Preview certificate</Button>
      </div>
    </div>
  );
}
