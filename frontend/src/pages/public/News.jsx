import { useState } from "react";
import { Link } from "react-router-dom";
import usePublicContent from "../../hooks/usePublicContent.js";
import { getNews } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";
import { newsDetailPath } from "../../routes/paths.js";
import { NEWS_CATEGORY } from "../../constants/statuses.js";
import { formatDateIST, formatDateOnly } from "../../utils/formatDate.js";
import Loader from "../../components/common/Loader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Pagination from "../../components/common/Pagination.jsx";

// OWNER: Junaid
// Route: /news   Published, not expired (P3). Category filter and pagination.
export default function News() {
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = usePublicContent(
    () => getNews({ page, limit: 9, ...(category ? { category } : {}) }),
    [category, page]
  );

  return (
    <div className="stack">
      <div className="row-between">
        <h1>News and Events</h1>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="news-cat">Category</label>
          <select id="news-cat" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
            <option value="">All</option>
            {Object.values(NEWS_CATEGORY).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && !data.items.length && <EmptyState text="No news or events right now." />}
      {data && data.items.length > 0 && (
        <>
          <div className="grid">
            {data.items.map((n) => (
              <article key={n._id} className="card news-card">
                {n.coverUrl && <img src={assetUrl(n.coverUrl)} alt="" />}
                <span className="badge badge-info">{n.category}</span>
                <h3><Link to={newsDetailPath(n._id)}>{n.title}</Link></h3>
                <p className="muted">
                  {n.eventDate ? `Event date: ${formatDateOnly(n.eventDate)}` : formatDateIST(n.publishedOn)}
                </p>
                <p>{n.summary}</p>
              </article>
            ))}
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
