import PageHeader from "./PageHeader.jsx";
import Card from "./Card.jsx";

// Shown by pages that are not built yet. Delete the usage when the real page is done.
export default function PagePlaceholder({ title, owner }) {
  return (
    <div>
      <PageHeader title={title} />
      <Card>
        <p className="m-0 text-sm text-muted">This page is not built yet. Owner: <strong className="text-heading">{owner}</strong></p>
      </Card>
    </div>
  );
}
