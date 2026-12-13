// WM1: website text is plain text. Paragraphs are separated by a blank line; React escapes everything.
// Raw HTML injection is never used in this project (banned rule WM1).
export default function PlainTextView({ text, className = "" }) {
  if (!text) return null;
  const paragraphs = String(text).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={`plain-text ${className}`.trim()}>
      {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
    </div>
  );
}
