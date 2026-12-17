import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { cn } from "../../utils/cn.js";

// One stat card for ALL dashboards (design v2.1, from student-dashboard-reference.png).
// Row layout: <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
// tone = meaning, NOT decoration. The same meaning has the same colour in every module:
//   blue   -> applications, documents, students, companies, general counts
//   purple -> offers, opportunities, placements, mentors
//   green  -> hours, approvals, completed, certificates, attendance
//   pink   -> notifications, messages, alerts, pending actions
// `to` makes the whole card a link and shows the round arrow button. `value` null/undefined shows an em dash.
const TONES = {
  blue:   { card: "border-tint-blue-chip bg-tint-blue-bg",     chip: "bg-tint-blue-chip text-tint-blue-icon" },
  purple: { card: "border-tint-purple-chip bg-tint-purple-bg", chip: "bg-tint-purple-chip text-tint-purple-icon" },
  green:  { card: "border-tint-green-chip bg-tint-green-bg",   chip: "bg-tint-green-chip text-tint-green-icon" },
  pink:   { card: "border-tint-pink-chip bg-tint-pink-bg",     chip: "bg-tint-pink-chip text-tint-pink-icon" },
};

export default function StatCard({ label, value, icon: Icon, hint, tone = "blue", to, className }) {
  const t = TONES[tone] || TONES.blue;
  const body = (
    <>
      {Icon && (
        <span className={cn("grid h-12 w-12 flex-none place-items-center rounded-md", t.chip)}>
          <Icon size={24} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="m-0 text-sm font-semibold text-heading">{label}</p>
        <p className="m-0 text-[28px] font-extrabold leading-tight text-heading">{value ?? "\u2014"}</p>
        {hint && <p className="m-0 text-caption text-muted">{hint}</p>}
      </div>
      {to && (
        <span className="grid h-8 w-8 flex-none place-items-center rounded-full border border-line bg-surface text-link">
          <ArrowRight size={16} aria-hidden="true" />
        </span>
      )}
    </>
  );
  const cls = cn("stat-card", t.card, to && "stat-card-link no-underline hover:no-underline", className);
  return to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
