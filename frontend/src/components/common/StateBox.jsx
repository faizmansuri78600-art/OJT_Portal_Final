import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import Button from "./Button.jsx";

// The three states EVERY list / data page must have.
export function Loader({ text = "Loading..." }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <Loader2 size={40} className="animate-spin text-link" aria-hidden="true" />
      <p className="m-0 text-sm text-muted">{text}</p>
    </div>
  );
}

// Empty block (design v2.1): soft round icon, bold title, one helpful sentence. Pass an icon that fits the block.
//   <EmptyState icon={Briefcase} title="No placement yet" text="Once you are assigned to an OJT, the details will appear here." />
export function EmptyState({ icon: Icon = Inbox, title = "Nothing here yet", text, action }) {
  return (
    <div className="state-box">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-tint-blue-chip text-tint-blue-icon">
        <Icon size={32} aria-hidden="true" />
      </span>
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

// <DataState loading={loading} error={error} onRetry={reload} empty={!data?.items?.length} emptyIcon={FileText} emptyTitle="No applications yet">...</DataState>
export default function DataState({ loading, error, onRetry, empty, emptyIcon, emptyTitle, emptyText, emptyAction, children }) {
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (empty) return <EmptyState icon={emptyIcon} title={emptyTitle} text={emptyText} action={emptyAction} />;
  return children;
}
