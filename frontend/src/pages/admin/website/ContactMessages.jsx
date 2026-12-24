import { useState } from "react";
import { Mail, Eye, Reply, RotateCcw, Download } from "lucide-react";
import { Button, Card, DataTable, Input, Select, Textarea, Modal, PageHeader, StatusBadge, useToast } from "../../../components/common";
import useFetch from "../../../hooks/useFetch.js";
import { getErrorMessage } from "../../../services/api.js";
import { listMessages, getMessage, updateMessage } from "../../../services/websiteService.js";
import { formatTimestampIST } from "../../../utils/formatDate.js";

const LIMIT = 10;
const NO_FILTER = { status: "", from: "", to: "" };

// The API has no date filter, stats or export, so load every message once (100 per request).
async function loadAll() {
  const first = await listMessages({ page: 1, limit: 100 });
  const items = [...first.items];
  for (let page = 2; page <= first.pages; page += 1) items.push(...(await listMessages({ page, limit: 100 })).items);
  return items;
}

const istDay = (value) => new Date(new Date(value).getTime() + 19800000).toISOString().slice(0, 10);
// Leading quote stops Excel from running visitor text as a formula.
const csvCell = (value) => {
  const text = String(value ?? "");
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

export default function ContactMessages() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(loadAll, []);
  const [filter, setFilter] = useState(NO_FILTER);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const all = data || [];
  const rows = all.filter((m) => (!filter.status || m.status === filter.status)
    && (!filter.from || istDay(m.createdAt) >= filter.from) && (!filter.to || istDay(m.createdAt) <= filter.to))
    .map((m, i) => ({ ...m, no: i + 1 }));
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / LIMIT)));
  const count = (...statuses) => (data ? all.filter((m) => statuses.includes(m.status)).length : "—");
  const set = (key) => (e) => { setFilter({ ...filter, [key]: e.target.value }); setPage(1); };

  const view = async (row) => {
    try {
      const message = await getMessage(row._id);
      setOpen(message);
      setNote(message.internalNote || "");
      if (row.status === "New") reload();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const save = async (status) => {
    setBusy(true);
    try {
      await updateMessage(open._id, { internalNote: note, ...(status && { status }) });
      toast.success("Message updated");
      setOpen(null);
      reload();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  const exportCsv = () => {
    const head = ["name", "email", "phone", "subject", "message", "status", "createdAt"];
    const csv = [head, ...rows.map((m) => head.map((k) => m[k]))].map((line) => line.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: "contact-messages.csv" }).click();
    URL.revokeObjectURL(url);
  };

  const cards = [
    ["Total Messages", data ? all.length : "—", "text-link"], ["New", count("New"), "text-success-text"],
    ["In Progress", count("Read"), "text-warning-text"], ["Resolved", count("Replied", "Closed"), "text-info-text"],
  ];

  return (
    <>
      <PageHeader title="Contact Messages" subtitle="View and manage messages submitted through the website contact form." />
      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value, tone]) => (
          <Card key={label}>
            <div className="flex items-center gap-4">
              <span className={`inline-flex rounded-lg bg-surface-alt p-3 ${tone}`}><Mail size={28} aria-hidden="true" /></span>
              <div><p className="m-0 text-sm font-semibold text-heading">{label}</p><p className="m-0 text-2xl font-bold text-heading">{value}</p></div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mb-4">
        <div className="grid items-end gap-4 md:grid-cols-[1fr_1fr_1fr_auto]">
          <Select label="Status" placeholder="All Statuses" options={["New", "Read", "Replied", "Closed"]} value={filter.status} onChange={set("status")} />
          <Input label="From date" type="date" value={filter.from} onChange={set("from")} />
          <Input label="To date" type="date" value={filter.to} onChange={set("to")} />
          <Button className="mb-4" variant="secondary" icon={RotateCcw} onClick={() => { setFilter(NO_FILTER); setPage(1); }}>Reset</Button>
        </div>
      </Card>

      <Card title="Contact Messages" actions={<Button variant="secondary" icon={Download} disabled={!rows.length} onClick={exportCsv}>Export</Button>}>
        <DataTable rows={rows.slice((current - 1) * LIMIT, current * LIMIT)} rowKey="_id" loading={loading} error={error} onRetry={reload}
          page={current} limit={LIMIT} total={rows.length} onPageChange={setPage} emptyTitle="No messages found"
          columns={[
            { key: "no", header: "#" }, { key: "name", header: "Name" }, { key: "email", header: "Email" }, { key: "subject", header: "Subject" },
            { key: "message", header: "Message (Preview)", render: (m) => <span className="block max-w-48 truncate">{m.message}</span> },
            { key: "createdAt", header: "Date (IST)", render: (m) => formatTimestampIST(m.createdAt) },
            { key: "status", header: "Status", render: (m) => <StatusBadge status={m.status} /> },
            { key: "actions", header: "Actions", render: (m) => (
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" icon={Eye} aria-label={`View message from ${m.name}`} onClick={() => view(m)} />
                <a className="btn btn-secondary btn-sm" aria-label={`Reply to ${m.name}`} href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}><Reply size={16} /></a>
              </div>) },
          ]} />
      </Card>

      {open && (
        <Modal open wide title={open.subject} onClose={() => setOpen(null)} footer={<>
          <Button variant="secondary" loading={busy} onClick={() => save()}>Save note</Button>
          <Button variant="secondary" disabled={busy || ["Replied", "Closed"].includes(open.status)} onClick={() => save("Replied")}>Mark Replied</Button>
          <Button disabled={busy || open.status === "Closed"} onClick={() => save("Closed")}>Close message</Button>
        </>}>
          <p className="text-sm text-muted">{open.name}, {open.email}{open.phone ? `, ${open.phone}` : ""}</p>
          <p className="whitespace-pre-wrap text-body">{open.message}</p>
          <Textarea label="Internal note" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        </Modal>
      )}
    </>
  );
}
