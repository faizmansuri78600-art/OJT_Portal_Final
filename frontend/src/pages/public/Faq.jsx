import usePublicContent from "../../hooks/usePublicContent.js";
import { getFaqs } from "../../services/publicService.js";
import Loader from "../../components/common/Loader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import PlainTextView from "../../components/common/PlainTextView.jsx";

// OWNER: Junaid
// Route: /faq   Published FAQs grouped by category (P5, already ordered by the API).
export default function Faq() {
  const { data, loading, error, reload } = usePublicContent(() => getFaqs(), []);
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) return <EmptyState text="No questions have been published yet." />;

  const groups = [];
  data.forEach((f) => {
    let g = groups.find((x) => x.category === f.category);
    if (!g) { g = { category: f.category, items: [] }; groups.push(g); }
    g.items.push(f);
  });

  return (
    <div className="stack" style={{ maxWidth: 800 }}>
      <h1>Frequently asked questions</h1>
      {groups.map((g) => (
        <section key={g.category}>
          <h2>{g.category}</h2>
          {g.items.map((f) => (
            <details key={f._id} className="faq">
              <summary>{f.question}</summary>
              <PlainTextView text={f.answer} />
            </details>
          ))}
        </section>
      ))}
    </div>
  );
}
