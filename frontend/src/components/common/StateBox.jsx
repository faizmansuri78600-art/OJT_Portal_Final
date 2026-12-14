import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import Button from "./Button.jsx";

// The three states EVERY list / data page must have.
export function Loader({ text = "Loading..." }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <Loader2 size={40} className="animate-spin text-ice-400" aria-hidden="true" />
      <p className="m-0 text-sm text-muted">{text}</p>
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", text, action }) {
  return (
    <div className="state-box">
      <Inbox size={48} className="text-ice-400" aria-hidden="true" />
      <p className="m-0 text-base font-bold text-heading">{title}</p>
      {text && <p className="m-0 max-w-md text-sm text-muted">{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message = "Something went wrong", onRetry }) {
  return (
    <div className="state-box" role="alert">
      <AlertTriangle size={48} className="text-danger-dot" aria-hidden="true" />
      <p className="m-0 text-base font-bold text-heading">Could not load data</p>
      <p className="m-0 max-w-md text-sm text-muted">{message}</p>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Retry</Button>}
    </div>
  );
}

// <DataState loading={loading} error={error} onRetry={reload} empty={!data?.items?.length} emptyTitle="No applications yet">...</DataState>
export default function DataState({ loading, error, onRetry, empty, emptyTitle, emptyText, emptyAction, children }) {
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (empty) return <EmptyState title={emptyTitle} text={emptyText} action={emptyAction} />;
  return children;
}
