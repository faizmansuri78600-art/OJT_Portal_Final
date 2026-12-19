
import Loader from "./Loader.jsx";
import ErrorState from "./ErrorState.jsx";
import EmptyState from "./EmptyState.jsx";

export default function DataState({
  loading = false,
  error = null,
  onRetry,
  empty = false,
  emptyIcon: EmptyIcon,
  emptyTitle = "No data available",
  emptyText = "There is nothing to show yet.",
  children,
}) {
  if (loading) {
    return <Loader text="Loading..." />;
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={onRetry}
      />
    );
  }

  if (empty) {
    return (
      <div className="state-box">
        {EmptyIcon && (
          <EmptyIcon size={32} aria-hidden="true" />
        )}
        <h3>{emptyTitle}</h3>
        <EmptyState text={emptyText} />
      </div>
    );
  }

  return children;
}
