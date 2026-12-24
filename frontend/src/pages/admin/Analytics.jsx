import { useEffect, useState } from "react";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { Card, DataState, PageHeader, StatCard } from "../../components/common";
import { getAnalytics } from "../../services/adminService.js";

function Bars({ title, rows, name }) {
  const max = Math.max(1, ...rows.map((r) => r.placements));
  return (<Card title={title} className="mt-4">
    {rows.length === 0 && <p className="text-muted">No data yet.</p>}
    {rows.map((r) => <div key={r[name]} className="mb-3">
      <p className="mb-1 text-sm text-body">{r[name]}: {r.placements} placements, {r.completed} completed</p>
      <div className="h-2 rounded bg-surface-alt"><div className="h-2 rounded bg-primary" style={{ width: `${(r.placements / max) * 100}%` }} /></div>
    </div>)}
  </Card>);
}

export default function Analytics() {
  const { data: d, loading, error, reload } = useFetch(() => getAnalytics(), []);
  return (<>
    <PageHeader title="Analytics" />
    <DataState loading={loading} error={error} onRetry={reload} empty={!d}>
      {d && <>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Object.entries(d.totals).map(([k, v]) => <StatCard key={k} label={k.replace(/([A-Z])/g, " $1").toLowerCase()} value={v} />)}
          <StatCard label="Placements per application" value={d.placementToApplicationRatio} />
        </div>
        <Bars title="Department-wise" rows={d.departmentWise} name="department" />
        <Bars title="Company-wise" rows={d.companyWise} name="companyName" />
      </>}
    </DataState>
  </>);
}
