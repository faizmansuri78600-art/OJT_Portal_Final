// Website text is PLAIN TEXT (rule W5 / WM1). Paragraphs are separated by a blank line.
// React escapes the text. raw HTML injection is banned in this project.
export default function PlainTextView({ text, className = "" }) {
  if (!text) return null;
  return (
    <div className={className}>
      {String(text).split(/\n\s*\n/).map((p, i) => (
        <p key={i} className="mb-3 whitespace-pre-line text-body last:mb-0">{p.trim()}</p>
      ))}
    </div>
  );
}
