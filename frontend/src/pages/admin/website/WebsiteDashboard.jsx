import { useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Newspaper, CircleHelp, Image as ImageIcon, Users, Mail, Clock, ArrowRight, ExternalLink, Eye } from "lucide-react";
import { Card, DataState, DataTable, Modal, PageHeader, Button } from "../../../components/common";
import useFetch from "../../../hooks/useFetch.js";
import { getWebsiteDashboard } from "../../../services/websiteService.js";
import { formatTimestampIST } from "../../../utils/formatDate.js";
import { PATHS } from "../../../routes/paths.js";

const W = PATHS.ADMIN.WEBSITE;
// data key, card label, icon, colour, route, quick action
const TYPES = [
  ["pages", "Pages", FileText, "text-link", W.PAGES, "Manage Pages"],
  ["news", "News", Newspaper, "text-success-text", W.NEWS, "Manage News"],
  ["faqs", "FAQs", CircleHelp, "text-info-text", W.FAQS, "Manage FAQs"],
  ["stories", "Stories", ImageIcon, "text-warning-text", W.STORIES, "Manage Stories"],
  ["partners", "Partners", Users, "text-danger-text", W.PARTNERS, "Manage Partners"],
];
// audit action is "website.<type>.<verb>"
const ENTITY = { page: "Page", news: "News", faq: "FAQ", story: "Story", partner: "Partner", media: "Media", message: "Message", site: "Site settings" };
const VERBS = {
  create: ["Created", "badge-success"], update: ["Updated", "badge-info"], publish: ["Published", "badge-success"],
  archive: ["Archived", "badge-neutral"], delete: ["Deleted", "badge-danger"], upload: ["Uploaded", "badge-success"],
  read: ["Read", "badge-neutral"], rollback: ["Rolled back", "badge-warning"], save: ["Saved as Draft", "badge-warning"],
};

const typeOf = (row) => row.action.split(".")[1];
const itemName = (row) => {
  const d = row.after || row.before || {};
  return d.title || d.question || d.studentName || d.name || d.pageKey || d.subject || d.altText || d.collegeName || row.entityId;
};
const iconBox = (Icon, tone) => <span className={`inline-flex rounded-lg bg-surface-alt p-2 ${tone}`}><Icon size={22} aria-hidden="true" /></span>;
const Count = ({ label, value }) => (
  <div className="flex-1 text-center">
    <p className="m-0 text-caption text-muted">{label}</p>
    <p className="m-0 text-2xl font-bold text-heading">{value ?? "—"}</p>
  </div>
);

export default function WebsiteDashboard() {
  const { data, loading, error, reload } = useFetch(() => getWebsiteDashboard(), []);
  const [open, setOpen] = useState(null);
  const rows = (data?.recentChanges || []).map((r, i) => ({ ...r, no: i + 1 }));

  return (
    <>
      <PageHeader title="Website Dashboard" subtitle="Overview of website content and activity." />
      <DataState loading={loading} error={error} onRetry={reload} empty={!data}>
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {TYPES.map(([key, label, Icon, tone]) => (
            <Card key={key}>
              <div className="mb-3 flex items-center gap-3">{iconBox(Icon, tone)}<strong className="text-heading">{label}</strong></div>
              <div className="flex divide-x divide-line">
                <Count label="Published" value={data?.[key]?.published ?? data?.[key]?.Published} />
                <Count label="Draft" value={data?.[key]?.draftPending ?? data?.[key]?.Draft} />
              </div>
            </Card>
          ))}
          <Card>
            <div className="mb-3 flex items-center gap-3">{iconBox(Mail, "text-link")}<strong className="text-heading">Contact Messages</strong></div>
            <Count label="Unread" value={data?.messages?.new} />
          </Card>
        </div>

        <Card title="Quick Actions" className="mb-4">
          <div className="flex flex-wrap gap-3">
            {[...TYPES, ["messages", "", Mail, "text-link", W.MESSAGES, "View Messages"]].map(([key, , Icon, tone, to, text]) => (
              <Link key={key} to={to} className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-heading">
                <Icon size={18} className={tone} aria-hidden="true" /> {text} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            {iconBox(Clock, "text-link")}
            <div className="flex-1">
              <h2 className="m-0 text-lg font-bold text-heading">Recent Website Activity</h2>
              <p className="m-0 text-sm text-muted">Latest 10 actions on website content.</p>
            </div>
            <Link to={PATHS.ADMIN.AUDIT_LOG} className="inline-flex items-center gap-2 text-sm font-semibold text-link"><ExternalLink size={16} /> View All Activity</Link>
          </div>
          <DataTable rows={rows} rowKey="_id" emptyTitle="No website activity yet" columns={[
            { key: "no", header: "#" },
            { key: "at", header: "Timestamp (IST)", render: (r) => formatTimestampIST(r.at) },
            { key: "actorUserId", header: "Actor" },
            { key: "action", header: "Action", render: (r) => { const [text, tone] = VERBS[r.action.split(".")[2]] || [r.action.split(".")[2], "badge-neutral"]; return <span className={`badge ${tone}`}>{text}</span>; } },
            { key: "type", header: "Content Type", render: (r) => ENTITY[typeOf(r)] || typeOf(r) },
            { key: "item", header: "Item", render: itemName },
            { key: "view", header: "", render: (r) => <Button size="sm" variant="secondary" icon={Eye} aria-label={`View ${itemName(r)}`} onClick={() => setOpen(r)} /> },
          ]} />
        </Card>
      </DataState>

      {open && (
        <Modal open wide title={`${ENTITY[typeOf(open)] || typeOf(open)}: ${itemName(open)}`} onClose={() => setOpen(null)}>
          {["before", "after"].map((k) => (
            <div key={k}>
              <h3 className="text-heading">{k === "before" ? "Before" : "After"}</h3>
              <pre className="overflow-auto whitespace-pre-wrap text-sm text-body">{open[k] ? JSON.stringify(open[k], null, 2) : "—"}</pre>
            </div>
          ))}
        </Modal>
      )}
    </>
  );
}
