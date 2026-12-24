import { useEffect, useState } from "react";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { Card, DataState, PageHeader } from "../../components/common";
import { getAdminReports } from "../../services/adminService.js";

const title = (k) => k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
const show = (v) => (v && typeof v === "object" ? `${v.entries} entries, ${v.hours} hours` : v ?? "—");

export default function Reports() {
  const { data, loading, error, reload } = useFetch(() => getAdminReports(), []);
  const groups = Object.entries(data || {}).filter(([, v]) => v && typeof v === "object");
  return (<>
    <PageHeader title="System Reports" subtitle={data ? `Average final marks: ${data.averageFinalMarks ?? "—"} (${data.finalizedEvaluations} finalized)` : ""} />
    <DataState loading={loading} error={error} onRetry={reload} empty={!data}>
      <div className="grid gap-4 md:grid-cols-2">
        {groups.map(([key, rows]) => <Card key={key} title={title(key)}>
          <table className="table"><tbody>{Object.entries(rows).map(([k, v]) => <tr key={k}><td>{k}</td><td className="text-right">{show(v)}</td></tr>)}</tbody></table>
        </Card>)}
      </div>
    </DataState>
  </>);
}
