import { cn } from "../../utils/cn.js";

// One stat card for ALL dashboards. Row layout: <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
export default function StatCard({ label, value, icon: Icon, hint, className }) {
  return (
    <div className={cn("card flex items-center gap-4", className)}>
      {Icon && (
        <span className="grid h-12 w-12 flex-none place-items-center rounded-md bg-portal-card text-white">
          <Icon size={24} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0">
        <p className="m-0 text-sm font-semibold text-muted">{label}</p>
        <p className="m-0 text-[28px] font-extrabold leading-tight text-heading">{value ?? "-"}</p>
        {hint && <p className="m-0 text-caption text-muted">{hint}</p>}
      </div>
    </div>
  );
}
