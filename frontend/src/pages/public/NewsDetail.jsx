import { Link, useParams } from "react-router-dom";
import usePublicContent from "../../hooks/usePublicContent.js";
import { getNewsItem } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";
import { PATHS } from "../../routes/paths.js";
import { formatDateIST, formatDateOnly } from "../../utils/formatDate.js";
import Loader from "../../components/common/Loader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import PlainTextView from "../../components/common/PlainTextView.jsx";

// OWNER: Junaid
// Route: /news/:id   404 from the API for Draft, Archived and expired items (P4).
export default function NewsDetail() {
  const { id } = useParams();
  const { data, loading, error, errorStatus, reload } = usePublicContent(() => getNewsItem(id), [id]);

  if (loading) return <Loader />;
  if (errorStatus === 404) {
    return (
      <div className="state-box">
        <p>This news item is not available. It may have expired or been removed.</p>
        <Link className="btn btn-primary" to={PATHS.PUBLIC.NEWS}>Back to news</Link>
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <article className="stack" style={{ maxWidth: 760 }}>
      <Link to={PATHS.PUBLIC.NEWS}>&larr; All news</Link>
      <span className="badge badge-info">{data.category}</span>
      <h1 style={{ margin: 0 }}>{data.title}</h1>
      <p className="muted">
        {formatDateIST(data.publishedOn)}
        {data.eventDate ? ` | Event date: ${formatDateOnly(data.eventDate)}` : ""}
      </p>
      {data.coverUrl && <img src={assetUrl(data.coverUrl)} alt="" />}
      <p><strong>{data.summary}</strong></p>
      <PlainTextView text={data.body} />
    </article>
  );
}
