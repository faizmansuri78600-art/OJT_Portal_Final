import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ClipboardList, Save, Send, Star } from "lucide-react";
import { AlertBanner, Button, Card, ConfirmDialog, DataState, DataTable, Input, PageHeader, StatusBadge, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatHours } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/evaluation  (?ojtId=AJxxx selects the placement)
// Real backend:
//   GET  /company/ojt?status=Ongoing                 -> placements to evaluate
//   GET  /company/evaluations/:ojtId                 -> { evaluation{performanceMarks,punctualityMarks,hoursMarks,companyStatus,resultStatus,...}|null,
//                                                         placementStatus, approvedHours, requiredHours, hoursMarks, canEvaluate }
//   PUT  /company/evaluations/:ojtId                 { performanceMarks 0-20, punctualityMarks 0-10 } (step 0.5)  = save draft
//   POST /company/evaluations/:ojtId/submit          read-only afterwards
// hoursMarks is computed by the server. The browser never calculates marks or totals.
const isHalfStep = (n) => (n * 2) % 1 === 0;

function EvaluationForm({ ojtId, data, onChanged }) {
  const toast = useToast();
  const ev = data.evaluation;
  const submitted = ev?.companyStatus === "Submitted";
  const locked = submitted || !data.canEvaluate;
  const [performance, setPerformance] = useState(ev?.performanceMarks ?? "");
  const [punctuality, setPunctuality] = useState(ev?.punctualityMarks ?? "");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const validate = () => {
    const e = {};
    const p = Number(performance);
    const q = Number(punctuality);
    if (performance === "" || Number.isNaN(p) || p < 0 || p > 20 || !isHalfStep(p)) e.performanceMarks = "Enter marks from 0 to 20 (steps of 0.5).";
    if (punctuality === "" || Number.isNaN(q) || q < 0 || q > 10 || !isHalfStep(q)) e.punctualityMarks = "Enter marks from 0 to 10 (steps of 0.5).";
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const marks = () => ({ performanceMarks: Number(performance), punctualityMarks: Number(punctuality) });

  const saveDraft = async () => {
    if (saving || !validate()) return;
    setSaving(true);
    try {
      await companyService.saveCompanyEvaluation(ojtId, marks());
      toast.success("Draft saved");
      await onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Submit saves the typed marks first so the submitted values are always the ones on screen.
  const submit = async () => {
    if (!validate()) { setConfirming(false); return; }
    try {
      await companyService.saveCompanyEvaluation(ojtId, marks());
      await companyService.submitCompanyEvaluation(ojtId);
      toast.success("Evaluation submitted. It is now read-only.");
      setConfirming(false);
      await onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Card title="Company evaluation" actions={ev?.companyStatus ? <StatusBadge status={ev.companyStatus} /> : null}>
      {submitted && <AlertBanner tone="success" className="mb-4">You submitted this evaluation. It is read-only now.</AlertBanner>}
      {!submitted && !data.canEvaluate && (
        <AlertBanner tone="info" className="mb-4">
          {data.placementStatus === "Ongoing"
            ? "Evaluation opens when the approved hours reach the requirement or the end date has passed."
            : `Evaluation is only possible while the placement is Ongoing (now: ${data.placementStatus}).`}
        </AlertBanner>
      )}
      <Input label="Performance marks (0 to 20)" required type="number" min={0} max={20} step={0.5} value={performance} onChange={(e) => setPerformance(e.target.value)} error={errors.performanceMarks} disabled={locked} />
      <Input label="Punctuality marks (0 to 10)" required type="number" min={0} max={10} step={0.5} value={punctuality} onChange={(e) => setPunctuality(e.target.value)} error={errors.punctualityMarks} disabled={locked} />
      <Input label="Hours marks (calculated by the system)" value={data.hoursMarks ?? ""} readOnly disabled hint={`Approved hours: ${formatHours(data.approvedHours, data.requiredHours)}`} />
      {ev?.resultStatus && <p className="m-0 mb-4 flex items-center gap-2 text-sm text-body">Result: <StatusBadge status={ev.resultStatus} /></p>}
      <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-4">
        <Button variant="secondary" icon={Save} loading={saving} disabled={locked} onClick={saveDraft}>Save draft</Button>
        <Button icon={Send} disabled={locked || saving} onClick={() => validate() && setConfirming(true)}>Submit evaluation</Button>
      </div>
      <ConfirmDialog open={confirming} title="Submit evaluation" confirmLabel="Submit"
        message="After you submit, the marks cannot be changed. Do you want to submit this evaluation?" onConfirm={submit} onClose={() => setConfirming(false)} />
    </Card>
  );
}

export default function Evaluation() {
  const [params, setParams] = useSearchParams();
  const ojtId = params.get("ojtId") || "";
  const pg = usePagination(10);
  const list = useFetch(() => companyService.listPlacements({ status: "Ongoing", page: pg.page, limit: pg.limit }), [pg.page]);
  const detail = useFetch(() => companyService.getCompanyEvaluation(ojtId), [ojtId], { enabled: Boolean(ojtId) });

  const columns = [
    { key: "student", header: "Student", render: (r) => (
      <div><p className="m-0 font-semibold text-heading">{r.student?.name || "-"}</p><p className="m-0 text-caption text-muted">{r.student?.rollNumber || ""}</p></div>
    ) },
    { key: "hours", header: "Approved hours", render: (r) => formatHours(r.approvedHours, r.requiredHours) },
    { key: "actions", header: "Actions", render: (r) => (
      <Button size="sm" variant={idOf(r) === ojtId ? "primary" : "secondary"} icon={Star} onClick={() => setParams({ ojtId: idOf(r) }, { replace: true })}>
        {idOf(r) === ojtId ? "Selected" : "Evaluate"}
      </Button>
    ) },
  ];

  return (
    <div>
      <PageHeader title="Evaluation" subtitle="Rate the performance and punctuality of your ongoing students." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Ongoing students">
          <DataTable columns={columns} rows={asItems(list.data)} loading={list.loading} error={list.error} onRetry={list.reload}
            page={list.data?.page} limit={list.data?.limit} total={list.data?.total} onPageChange={pg.setPage}
            emptyTitle="No ongoing students" emptyText="Students appear here once their joining is confirmed." />
        </Card>
        {ojtId ? (
          <DataState loading={detail.loading} error={detail.error} onRetry={detail.reload} empty={!detail.data}>
            {detail.data && <EvaluationForm key={`${ojtId}-${detail.data.evaluation?.companyStatus || "none"}`} ojtId={ojtId} data={detail.data} onChanged={detail.reload} />}
          </DataState>
        ) : (
          <Card><DataState empty emptyIcon={ClipboardList} emptyTitle="Select a student" emptyText="Choose a student on the left to open the evaluation form." /></Card>
        )}
      </div>
    </div>
  );
}
