// Friendly error with a Retry button (S65, S46). Never an endless spinner, never a blank page.
export default function ErrorState({ message, onRetry }) {
  return (
    <div className="state-box" role="alert">
      <p>{message || "Something went wrong."}</p>
      {onRetry && <button type="button" className="btn btn-primary" onClick={onRetry}>Retry</button>}
    </div>
  );
}
