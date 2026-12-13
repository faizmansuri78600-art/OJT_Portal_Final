import PlainTextView from "./PlainTextView.jsx";
import { assetUrl } from "../../services/api.js";

// Renders the sections of a public page exactly as the API returns them (no hard-coded text).
// The first section of Home ("hero") gets the banner look.
export default function PageSections({ sections }) {
  return (
    <>
      {sections.map((s) => {
        const img = assetUrl(s.imageUrl);
        if (s.key === "hero") {
          return (
            <section key={s.key} className={`hero${img ? " with-image" : ""}`}>
              <div>
                <h1>{s.title}</h1>
                <PlainTextView text={s.body} />
              </div>
              {img && <img src={img} alt="" />}
            </section>
          );
        }
        return (
          <section key={s.key} className="page-section">
            {s.title && <h2>{s.title}</h2>}
            {img && <img src={img} alt="" style={{ maxWidth: 420 }} />}
            <PlainTextView text={s.body} />
          </section>
        );
      })}
    </>
  );
}
