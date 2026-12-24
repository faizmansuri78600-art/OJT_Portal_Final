import { useEffect, useState } from "react";
import useFetch from "../../hooks/useFetch.js";
import { getErrorMessage } from "../../services/api.js";
import { Button, Card, DataTable, FilterBar, Input, Modal, PageHeader } from "../../components/common";
import { listAuditLog } from "../../services/adminService.js";
import { formatTimestampIST } from "../../utils/formatDate.js";

export default function AuditLog() {
  const [filter, setFilter] = useState({ action: "", entity: "", from: "", to: "", page: 1 });
  const [open, setOpen] = useState(null);
  const { data, loading, error, reload } = useFetch(
    () => listAuditLog({ ...Object.fromEntries(Object.entries(filter).filter(([, v]) => v)), limit: 20 }), [filter]);
  const field = (k) => ({ value: filter[k], onChange: (e) => setFilter({ ...filter, [k]: e.target.value, page: 1 }) });
  return (<>
    <PageHeader title="Audit Log" />
    <Card>
      <FilterBar><Input label="Action" {...field("action")} /><Input label="Entity" {...field("entity")} /><Input label="From" type="date" {...field("from")} /><Input label="To" type="date" {...field("to")} /></FilterBar>
      <DataTable rows={data?.items || []} rowKey="id" loading={loading} error={error} onRetry={reload}
        page={data?.page} limit={data?.limit} total={data?.total} onPageChange={(page) => setFilter({ ...filter, page })}
        columns={[{ key: "at", header: "When", render: (r) => formatTimestampIST(r.at) }, { key: "actorEmail", header: "Actor" }, { key: "action", header: "Action" },
          { key: "entity", header: "Entity" }, { key: "entityId", header: "ID" }, { key: "reason", header: "Reason" },
          { key: "view", header: "", render: (r) => <Button size="sm" variant="secondary" onClick={() => setOpen(r)}>Details</Button> }]} />
    </Card>
    {open && <Modal open wide title={open.action} onClose={() => setOpen(null)}>
      {["before", "after"].map((k) => <div key={k}><h3 className="text-heading">{k}</h3><pre className="overflow-auto whitespace-pre-wrap text-sm text-body">{open[k] ? JSON.stringify(open[k], null, 2) : "—"}</pre></div>)}
    </Modal>}
  </>);
}
