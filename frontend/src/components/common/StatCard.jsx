import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

// Full class names on purpose: Tailwind finds them in this file, so they are never purged.
// (A runtime string like `stat-card-${tone}` is invisible to Tailwind and the tone styles disappear in the build.)
const TONE_CLASS = {
  blue: "stat-card-blue",
  purple: "stat-card-purple",
  green: "stat-card-green",
  pink: "stat-card-pink",
};

// <StatCard label="Applications" value={24} icon={FileText} tone="blue" to="/student/applications" hint="..." />
// No value -> em dash. With `to` the whole card is a link and shows an arrow.
export default function StatCard({ label, value, icon: Icon, tone = "blue", hint, to }) {
  const content = (
    <div className={`stat-card ${TONE_CLASS[tone] || TONE_CLASS.blue}`}>
      <div className="stat-card-content">
        <span className="stat-card-label">{label}</span>
        <strong className="stat-card-value">{value ?? "—"}</strong>
        {hint && <span className="stat-card-hint">{hint}</span>}
      </div>

      <div className="flex items-center gap-1">
        {Icon && (
          <span className="stat-card-icon">
            <Icon size={24} aria-hidden="true" />
          </span>
        )}
        {to && <ChevronRight size={20} className="stat-card-arrow" aria-hidden="true" />}
      </div>
    </div>
  );

  return to ? <Link to={to} className="stat-card-link">{content}</Link> : content;
}
