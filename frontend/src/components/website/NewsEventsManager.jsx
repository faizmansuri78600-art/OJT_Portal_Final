import PageHeader from "../common/PageHeader.jsx";
import Card from "../common/Card.jsx";
import { ROLES } from "../../constants/roles.js";

// OWNER: Ayesha. ONE component for the Admin page (/admin/website/news) and the Coordinator page (/coordinator/news).
// Props: { role } = ROLES.ADMIN | ROLES.COORDINATOR. Both roles see ALL news items. Do not build a second screen.
// Replace the body below with the real list / create / edit / publish / archive / delete UI (see Ayesha's task card).
export default function NewsEventsManager({ role }) {
  return (
    <div>
      <PageHeader title="News and Events" subtitle={role === ROLES.ADMIN ? "Manage all news and events" : "Publish news and events for the public website"} />
      <Card><p className="m-0 text-sm text-muted">Not built yet. Owner: <strong className="text-heading">Ayesha</strong></p></Card>
    </div>
  );
}
