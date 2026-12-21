import { Link } from "react-router-dom";
import usePublicContent from "../../../hooks/usePublicContent.js";
import { getWebsiteDashboard } from "../../../services/websiteService.js";
import { PATHS } from "../../../routes/paths.js";
import { formatTimestampIST } from "../../../utils/formatDate.js";
import Loader from "../../../components/common/Loader.jsx";
import ErrorState from "../../../components/common/ErrorState.jsx";
import EmptyState from "../../../components/common/EmptyState.jsx";
import StatusBadge from "../../../components/common/StatusBadge.jsx";

// OWNER: Faizan
// Route: /admin/website   W1: counts per type, unread messages, last 10 website changes.
const TYPES = [
  ["news", "News and Events", PATHS.ADMIN.WEBSITE_NEWS],
  ["faqs", "FAQs", PATHS.ADMIN.WEBSITE_FAQS],
  ["stories", "Success Stories", PATHS.ADMIN.WEBSITE_STORIES],
  ["partners", "Partner Companies", PATHS.ADMIN.WEBSITE_PARTNERS],
];

export default function WebsiteDashboard() {
  const { data, loading, error, reload } = usePublicContent(() => getWebsiteDashboard(), []);
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div className="stack">
      <h1>Website dashboard</h1>

      <div className="auto-grid">
        <div className="card">
          <h3>Contact messages</h3>
          <div className="stat">{data.messages.new}</div>
          <div className="muted">new of {data.messages.total}</div>
          <p><Link to={PATHS.ADMIN.WEBSITE_MESSAGES}>Open messages</Link></p>
        </div>
        <div className="card">
          <h3>Page content</h3>
          <div className="stat">{data.pages.draftPending}</div>
          <div className="muted">draft{data.pages.draftPending === 1 ? "" : "s"} pending of {data.pages.total} pages</div>
          <p><Link to={PATHS.ADMIN.WEBSITE_PAGES}>Edit pages</Link></p>
        </div>
        <div className="card">
          <h3>Media library</h3>
          <div className="stat">{data.media.total}</div>
          <div className="muted">images</div>
          <p><Link to={PATHS.ADMIN.WEBSITE_MEDIA}>Open library</Link></p>
        </div>
      </div>

      <div className="auto-grid">
        {TYPES.map(([key, label, path]) => (
          <div key={key} className="card">
            <h3>{label}</h3>
            <div className="row">
              <span><StatusBadge status="Published" /> {data[key].Published}</span>
              <span><StatusBadge status="Draft" /> {data[key].Draft}</span>
              <span><StatusBadge status="Archived" /> {data[key].Archived}</span>
            </div>
            <p><Link to={path}>Manage</Link></p>
          </div>
        ))}
      </div>

      <section className="card">
        <h3>Last website changes</h3>
        {!data.recentChanges.length ? <EmptyState text="No website changes recorded yet." /> : (
          <div className="scroll-x">
            <table className="table">
              <thead><tr><th>When (IST)</th><th>Action</th><th>Item</th><th>By</th></tr></thead>
              <tbody>
                {data.recentChanges.map((r) => (
                  <tr key={r._id}>
                    <td>{formatTimestampIST(r.at)}</td>
                    <td>{r.action}</td>
                    <td>{r.entity} {r.entityId}</td>
                    <td>{r.actorUserId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
