import { useEffect, useState } from "react";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { Button, Card, DataState, Input, Select, PageHeader, useToast } from "../../components/common";
import { getSettings, updateSettings, reopenCompany, unlockEvaluation, revokeCertificate } from "../../services/adminService.js";

const NUMBERS = [["requiredHours", "Required hours", 1, 1000], ["dailyMaxHours", "Daily max hours", 1, 8], ["mentorLimit", "Mentor limit", 1, 100],
  ["passMark", "Pass mark", 0, 100], ["offerValidityDays", "Offer validity (days)", 1, 60]];
const OVERRIDES = { company: ["Re-open rejected company (C001)", reopenCompany], evaluation: ["Unlock evaluation (AJ001)", unlockEvaluation], certificate: ["Revoke certificate (CERT-0001)", revokeCertificate] };

export default function Settings() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => getSettings(), []);
  const [form, setForm] = useState({});
  const [reason, setReason] = useState("");
  const [over, setOver] = useState({ type: "company", id: "", reason: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setForm(data); }, [data]);

  const run = async (fn, message, done) => {
    setBusy(true);
    try { await fn(); toast.success(message); done(); }
    catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };
  const save = () => {
    const body = { reason };
    NUMBERS.forEach(([k]) => { if (form[k] !== "" && form[k] != null) body[k] = Number(form[k]); });
    if (form.academicYear) body.academicYear = form.academicYear;
    run(() => updateSettings(body), "Settings saved", () => { setReason(""); reload(); });
  };
  const field = (k) => ({ value: form[k] ?? "", onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (<>
    <PageHeader title="System Settings" subtitle="Changes affect only new OJTs." />
    <DataState loading={loading} error={error} onRetry={reload} empty={!data}>
      <Card title="Settings">
        <div className="grid gap-x-4 sm:grid-cols-2">
          {NUMBERS.map(([k, label, min, max]) => <Input key={k} label={label} type="number" min={min} max={max} hint={`${min} to ${max}`} {...field(k)} />)}
          <Input label="Academic year" placeholder="2026-27" {...field("academicYear")} />
        </div>
        <Input label="Reason for change" required value={reason} onChange={(e) => setReason(e.target.value)} hint="At least 5 characters" />
        <Button loading={busy} disabled={reason.trim().length < 5} onClick={save}>Save settings</Button>
      </Card>
    </DataState>
    <Card title="Overrides" className="mt-4">
      <Select label="Action" options={Object.entries(OVERRIDES).map(([value, [label]]) => ({ value, label }))} value={over.type} onChange={(e) => setOver({ type: e.target.value, id: "", reason: "" })} />
      <Input label="Record ID" value={over.id} onChange={(e) => setOver({ ...over, id: e.target.value.trim() })} />
      <Input label="Reason" value={over.reason} onChange={(e) => setOver({ ...over, reason: e.target.value })} />
      <Button variant="danger" loading={busy} disabled={!over.id || over.reason.trim().length < 5}
        onClick={() => run(() => OVERRIDES[over.type][1](over.id, { reason: over.reason }), "Done", () => setOver({ ...over, id: "", reason: "" }))}>Apply override</Button>
    </Card>
  </>);
}
