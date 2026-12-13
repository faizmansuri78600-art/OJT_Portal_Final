import usePublicContent from "../../hooks/usePublicContent.js";
import { getSuccessStories } from "../../services/publicService.js";
import { assetUrl } from "../../services/api.js";
import Loader from "../../components/common/Loader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";

// OWNER: Junaid
// Route: /success-stories   Published stories with student consent only (P6).
export default function SuccessStories() {
  const { data, loading, error, reload } = usePublicContent(() => getSuccessStories(), []);
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) return <EmptyState text="No success stories have been published yet." />;

  return (
    <div className="stack">
      <h1>Success stories</h1>
      <div className="grid">
        {data.map((s) => (
          <article key={s._id} className="card story-card">
            {s.photoUrl && <img className="avatar" src={assetUrl(s.photoUrl)} alt="" />}
            <h3 style={{ marginBottom: 0 }}>{s.studentName}</h3>
            <p className="muted" style={{ marginTop: 4 }}>{[s.department, s.batchYear && `Batch ${s.batchYear}`, s.companyName].filter(Boolean).join(" | ")}</p>
            <blockquote>{s.quote}</blockquote>
          </article>
        ))}
      </div>
    </div>
  );
}
