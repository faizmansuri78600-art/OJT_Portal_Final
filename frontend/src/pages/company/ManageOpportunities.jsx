import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Pencil, Plus, Send, XCircle } from "lucide-react";
import { Button, Card, ConfirmDialog, DataTable, PageHeader, StatusBadge, Tabs, useToast } from "../../components/common";
import useFetch from "../../hooks/useFetch.js";
import usePagination from "../../hooks/usePagination.js";
import { buildPath, PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import { asItems, idOf } from "../../utils/data.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Hafsa | Route: /company/opportunities  (optional ?tab=Draft|Open|Closed)
// Real backend: GET /company/opportunities?status&page&limit -> { items, page, limit, total };
// item = raw opportunity doc { _id, title, status, seats, seatsFilled, lastDate, postedOn, ... } + applicantCount.
// Rule S18: there is no delete button anywhere. Draft -> Publish, Open -> Close.
const TABS = [{ key: "Draft", label: "Draft" }, { key: "Open", label: "Open" }, { key: "Closed", label: "Closed" }];

export default function ManageOpportunities() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get("tab")) ? params.get("tab") : "Open";
  const pg = usePagination(10);
  const [closing, setClosing] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const { data, loading, error, reload } = useFetch(
    () => companyService.listMyOpportunities({ status: tab, page: pg.page, limit: pg.limit }),
    [tab, pg.page]
  );

  const changeTab = (key) => { pg.reset(); setParams({ tab: key }, { replace: true }); };

  const publish = async (row) => {
    setBusyId(idOf(row));
    try {
      await companyService.publishOpportunity(idOf(row));
      toast.success("Opportunity published");
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const close = async () => {
    try {
      await companyService.closeOpportunity(idOf(closing));
      toast.success("Opportunity closed. Existing applications are not affected.");
      setClosing(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    { key: "title", header: "Title", render: (r) => <span className="font-semibold text-heading">{r.title}</span> },
    { key: "seats", header: "Seats (filled / total)", render: (r) => `${r.seatsFilled ?? 0} / ${r.seats ?? 0}` },
    { key: "lastDate", header: "Last date", render: (r) => formatDateOnly(r.lastDate) },
    { key: "applicantCount", header: "Applicants", render: (r) => r.applicantCount ?? 0 },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "actions", header: "Actions", render: (r) => (
      <div className="flex flex-wrap gap-2">
        {(r.status === "Draft" || r.status === "Open") && (
          <Button size="sm" variant="secondary" icon={Pencil} onClick={() => navigate(buildPath(PATHS.COMPANY.EDIT_OPPORTUNITY, { id: idOf(r) }))}>Edit</Button>
        )}
        {r.status === "Draft" && <Button size="sm" icon={Send} loading={busyId === idOf(r)} onClick={() => publish(r)}>Publish</Button>}
        {r.status === "Open" && <Button size="sm" variant="secondary" icon={XCircle} onClick={() => setClosing(r)}>Close</Button>}
      </div>
    ) },
  ];

  return (
    <div>
      <PageHeader title="Manage Opportunities" subtitle="Create, publish and close your OJT opportunities."
        actions={<Button icon={Plus} onClick={() => navigate(PATHS.COMPANY.POST_OPPORTUNITY)}>Post opportunity</Button>} />
      <Card>
        <Tabs tabs={TABS} active={tab} onChange={changeTab} />
        <DataTable columns={columns} rows={asItems(data)} loading={loading} error={error} onRetry={reload}
          page={data?.page} limit={data?.limit} total={data?.total} onPageChange={pg.setPage}
          emptyTitle={`No ${tab.toLowerCase()} opportunities`} emptyText={tab === "Draft" ? "Drafts you save will appear here." : tab === "Open" ? "Publish an opportunity to start receiving applications." : "Closed opportunities will appear here."} />
      </Card>
      <ConfirmDialog open={Boolean(closing)} title="Close opportunity" danger confirmLabel="Close opportunity"
        message={`Students will no longer be able to apply to "${closing?.title}". Existing applications stay as they are.`}
        onConfirm={close} onClose={() => setClosing(null)} />
    </div>
  );
}
