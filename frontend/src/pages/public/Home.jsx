import { Link } from "react-router-dom";
import usePublicContent from "../../hooks/usePublicContent.js";
import { getPage, getNews, getPartners } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";
import { newsDetailPath, PATHS } from "../../routes/paths.js";
import Loader from "../../components/common/Loader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import PageSections from "../../components/common/PageSections.jsx";
import { formatDateIST } from "../../utils/formatDate.js";

// OWNER: Junaid
// Route: /   All text comes from the API (P2). Latest news (P3) and partners (P7) are extra blocks.
function LatestNews() {
  const { data, loading, error, reload } = usePublicContent(() => getNews({ limit: 3 }), []);
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.items.length) return null;
  return (
    <section className="page-section">
      <div className="row-between"><h2>Latest news</h2><Link to={PATHS.PUBLIC.NEWS}>All news</Link></div>
      <div className="grid">
        {data.items.map((n) => (
          <article key={n._id} className="card news-card">
            <h3><Link to={newsDetailPath(n._id)}>{n.title}</Link></h3>
            <p className="muted">{n.category} | {formatDateIST(
  n.category === "Event"
    ? n.eventDate
    : n.publishedOn
)}</p>
            <p>{n.summary}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Partners() {
  const { data, loading, error, reload } = usePublicContent(() => getPartners(), []);
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) return null;
  return (
    <section className="page-section">
      <h2>Our partner companies</h2>
      <div className="partner-logos">
        {data.map((p) => {
          const inner = <>{p.logoUrl && <img src={assetUrl(p.logoUrl)} alt="" />}<span>{p.name}</span></>;
          return p.website
            ? <a key={p._id} href={p.website} target="_blank" rel="noopener noreferrer">{inner}</a>
            : <span key={p._id}>{inner}</span>;
        })}
      </div>
    </section>
  );
}

export default function Home() {
  const { data, loading, error, reload } = usePublicContent(() => getPage("home"), []);
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <>
      <PageSections sections={data.sections} />
      <LatestNews />
      <Partners />
    </>
  );
}
