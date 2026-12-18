
import { Link } from "react-router-dom";

export default function StatCard({
  label,
  value,
  icon: Icon,
  tone = "blue",
  hint,
  to,
}) {
  const content = (
    <div className={`stat-card stat-card-${tone}`}>
      <div className="stat-card-content">
        <span className="stat-card-label">{label}</span>

        <strong className="stat-card-value">
          {value ?? "—"}
        </strong>

        {hint && (
          <span className="stat-card-hint">{hint}</span>
        )}
      </div>

      {Icon && (
        <span className="stat-card-icon">
          <Icon size={24} aria-hidden="true" />
        </span>
      )}
    </div>
  );

  return to ? (
    <Link to={to} className="stat-card-link">
      {content}
    </Link>
  ) : content;
}
