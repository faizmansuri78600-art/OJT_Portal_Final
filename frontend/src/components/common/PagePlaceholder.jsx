// Temporary box shown by every empty page. Delete usage when the real page is built.
export default function PagePlaceholder({ title, owner }) {
  return (
    <div style={{ padding: 24 }}>
      <h2>{title}</h2>
      <p>Page not built yet. Owner: {owner}</p>
    </div>
  );
}
