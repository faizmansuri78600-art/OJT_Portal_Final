import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Briefcase, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Info, Play, Save, Send, User } from "lucide-react";
import { AlertBanner, Avatar, Button, Card, ConfirmDialog, DataState, DataTable, IconButton, Input, SearchInput, StatusBadge, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { cn } from "../../utils/cn.js";
import { asItems, idOf } from "../../utils/data.js";

// OWNER: Hafsa | Route: /company/evaluation  (?ojtId=AJxxx selects the placement) | Reference: evaluation.jpeg
// API (unchanged):
//   GET  /company/ojt?status=Ongoing            -> placements to evaluate (listPlacements)
//   GET  /company/evaluations/:ojtId            -> { evaluation{...}|null, placementStatus, approvedHours, requiredHours, hoursMarks, canEvaluate }
//   PUT  /company/evaluations/:ojtId            { performanceMarks 0-20, punctualityMarks 0-10 } step 0.5  (Save Draft)
//   POST /company/evaluations/:ojtId/submit     read-only afterwards
// hoursMarks is computed by the server. The browser never calculates marks or totals.

const PAGE_SIZE = 5;
const isHalfStep = (n) => (n * 2) % 1 === 0;

async function loadOngoing() {
  const first = await companyService.listPlacements({ status: "Ongoing", page: 1, limit: 100 });
  let items = asItems(first);
  const total = first?.total ?? items.length;
  for (let page = 2; items.length < total && page <= 20; page += 1) {
    const more = asItems(await companyService.listPlacements({ status: "Ongoing", page, limit: 100 }));
    if (!more.length) break;
    items = items.concat(more);
  }
  return items;
}

function ReadOnlyField({ icon: Icon, label, value }) {
  return (
    <div className="mb-4">
      <label className="label">{label}</label>
      <div className="relative">
        <Icon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input className="input pl-10" value={value || "-"} readOnly disabled aria-label={label} />
      </div>
    </div>
  );
}

function EvaluationForm({ ojtId, data, placement, onChanged }) {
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
    <Card title="Evaluation Form" actions={ev?.companyStatus ? <StatusBadge status={ev.companyStatus} /> : null}>
      <div className="mb-4 flex items-start gap-3 rounded-md border border-tint-blue-chip bg-tint-blue-bg p-3 text-sm text-body">
        <Info size={18} className="mt-0.5 flex-none text-link" aria-hidden="true" />
        <p className="m-0">Fill in the marks below for the selected student placement. Hours are calculated automatically based on attendance records.</p>
      </div>
      {submitted && <AlertBanner tone="success" className="mb-4">You submitted this evaluation. It is read-only now.</AlertBanner>}
      {!submitted && !data.canEvaluate && (
        <AlertBanner tone="info" className="mb-4">
          {data.placementStatus === "Ongoing"
            ? "Evaluation opens when the approved hours reach the requirement or the end date has passed."
            : `Evaluation is only possible while the placement is Ongoing (now: ${data.placementStatus}).`}
        </AlertBanner>
      )}

      <ReadOnlyField icon={User} label="Student" value={placement?.student?.name} />
      <ReadOnlyField icon={Briefcase} label="Opportunity" value={placement?.opportunity?.title} />

      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input label="Performance Marks" required type="number" min={0} max={20} step={0.5} value={performance} onChange={(e) => setPerformance(e.target.value)} error={errors.performanceMarks} disabled={locked} hint="(0 – 20)" />
        <Input label="Punctuality Marks" required type="number" min={0} max={10} step={0.5} value={punctuality} onChange={(e) => setPunctuality(e.target.value)} error={errors.punctualityMarks} disabled={locked} hint="(0 – 10, in 0.5 increments)" />
      </div>

      <div className="grid gap-x-4 sm:grid-cols-3">
        <Input label="Hours Marks" value={data.hoursMarks ?? ""} readOnly disabled hint="(auto-calculated)" />
        <Input label="Approved Hours" value={data.approvedHours ?? ""} readOnly disabled hint="(read-only)" />
        <Input label="Required Hours" value={data.requiredHours ?? ""} readOnly disabled hint="(read-only)" />
      </div>

      <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-4">
        <Button variant="secondary" icon={Save} loading={saving} disabled={locked} onClick={saveDraft}>Save Draft</Button>
        <Button icon={Send} disabled={locked || saving} onClick={() => validate() && setConfirming(true)}>Submit Evaluation</Button>
      </div>

      <ConfirmDialog open={confirming} title="Submit Evaluation" confirmLabel="Confirm Submit"
        message="Are you sure you want to submit this evaluation? You won't be able to edit it after submission."
        onConfirm={submit} onClose={() => setConfirming(false)} />
    </Card>
  );
}

export default function Evaluation() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const ojtId = params.get("ojtId") || "";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const list = useFetch(loadOngoing, []);
  const detail = useFetch(() => companyService.getCompanyEvaluation(ojtId), [ojtId], { enabled: Boolean(ojtId) });

  const all = list.data || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all.filter((r) => [r.student?.name, r.student?.rollNumber, r.opportunity?.title].some((v) => String(v || "").toLowerCase().includes(q)));
  }, [all, search]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const from = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(from, from + PAGE_SIZE).map((r, i) => ({ ...r, _no: from + i + 1 }));
  const firstShown = filtered.length ? from + 1 : 0;
  const lastShown = from + rows.length;
  const windowStart = Math.max(1, Math.min(current - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => windowStart + i);
  const selectedPlacement = all.find((r) => idOf(r) === ojtId);

  const columns = [
    { key: "_no", header: "#" },
    { key: "student", header: "Student", render: (r) => (
      <span className="flex items-center gap-2.5">
        <Avatar name={r.student?.name || ""} size={32} />
        <span className="min-w-0">
          <span className="block font-semibold text-heading">{r.student?.name || "-"}</span>
          <span className="block text-caption text-muted">{r.student?.rollNumber || ""}</span>
        </span>
      </span>
    ) },
    { key: "opportunity", header: "Opportunity", render: (r) => r.opportunity?.title || "-" },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} label={<><Play size={12} aria-hidden="true" />{r.status}</>} /> },
    { key: "actions", header: "Action", render: (r) => (
      <Button size="sm" variant={idOf(r) === ojtId ? "primary" : "secondary"} onClick={() => setParams({ ojtId: idOf(r) }, { replace: true })}>
        {idOf(r) === ojtId ? "Selected" : "Select"}<ChevronDown size={14} aria-hidden="true" />
      </Button>
    ) },
  ];

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <IconButton icon={ArrowLeft} label="Back" className="mt-1 flex-none" onClick={() => navigate(PATHS.COMPANY.DASHBOARD)} />
          <div className="min-w-0">
            <h1 className="m-0">Evaluation</h1>
            <p className="mb-0 mt-1 text-sm text-muted">Review and submit student performance evaluation for ongoing placements.</p>
          </div>
        </div>
        <div className="flex max-w-sm items-start gap-3 rounded-md border border-tint-blue-chip bg-tint-blue-bg p-3 text-sm text-body">
          <Info size={18} className="mt-0.5 flex-none text-link" aria-hidden="true" />
          <p className="m-0">Evaluation is disabled if the placement is not eligible. Once submitted, it becomes read-only.</p>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card title="Ongoing Student Placements" actions={<span className="rounded-pill bg-tint-blue-chip px-3 py-1 text-caption font-semibold text-tint-blue-icon">{list.loading || list.error ? "-" : all.length} placements</span>}>
          <div className="mb-4">
            <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by student or opportunity..." label="Search placements" />
          </div>
          <DataTable columns={columns} rows={rows} loading={list.loading} error={list.error} onRetry={list.reload}
            emptyTitle={all.length ? "No placements match your search" : "No ongoing students"}
            emptyText={all.length ? "Try a different search." : "Students appear here once their joining is confirmed."} />
          {!list.loading && !list.error && filtered.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="m-0 text-sm text-body">Showing {firstShown}&ndash;{lastShown} of {filtered.length} placements</p>
              {pages > 1 && (
                <nav className="flex items-center gap-1.5" aria-label="Pagination">
                  <button type="button" className="page-btn" disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
                  {numbers.map((n) => (
                    <button key={n} type="button" className={cn("page-btn", n === current && "page-btn-active")} aria-current={n === current ? "page" : undefined} onClick={() => setPage(n)}>{n}</button>
                  ))}
                  <button type="button" className="page-btn" disabled={current >= pages} onClick={() => setPage(current + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
                </nav>
              )}
            </div>
          )}
        </Card>

        {ojtId ? (
          <DataState loading={detail.loading} error={detail.error} onRetry={detail.reload} empty={!detail.data}>
            {detail.data && <EvaluationForm key={`${ojtId}-${detail.data.evaluation?.companyStatus || "none"}`} ojtId={ojtId} data={detail.data} placement={selectedPlacement} onChanged={detail.reload} />}
          </DataState>
        ) : (
          <Card title="Evaluation Form"><DataState empty emptyIcon={ClipboardList} emptyTitle="Select a student" emptyText="Choose a student on the left to open the evaluation form." /></Card>
        )}
      </div>
    </div>
  );
}