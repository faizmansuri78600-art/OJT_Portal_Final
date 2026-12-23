import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "../../utils/cn.js";

// Full-width banner under the page title (design v2.1): icon | bold title | divider | message ........ action link ->
//   <AlertBanner tone="warning" title="Verification pending" action={{ label: "Complete your profile", to: PATHS.STUDENT.PROFILE }}>
//     Your profile is under review.
//   </AlertBanner>
// tone: warning | info | danger | success. Renders nothing when there is no title and no children.
const TONES = {
  warning: { box: "border-warning-dot/30 bg-warning-bg text-warning-text", icon: AlertTriangle, iconClass: "text-warning-dot" },
  info:    { box: "border-info-dot/30 bg-info-bg text-info-text",          icon: Info,          iconClass: "text-info-dot" },
  danger:  { box: "border-danger-dot/30 bg-danger-bg text-danger-text",    icon: XCircle,       iconClass: "text-danger-dot" },
  success: { box: "border-success-dot/30 bg-success-bg text-success-text", icon: CheckCircle2,  iconClass: "text-success-dot" },
};

export default function AlertBanner({ tone = "warning", title, action, className, children }) {
  if (!title && !children) return null;
  const t = TONES[tone] || TONES.warning;
  const Icon = t.icon;
  return (
    <div className={cn("alert-banner", t.box, className)} role={tone === "danger" ? "alert" : "status"}>
      <Icon size={22} className={cn("flex-none", t.iconClass)} aria-hidden="true" />
      {title && <strong className="text-base font-bold">{title}</strong>}
      {title && children && <span className="hidden h-5 w-px bg-current opacity-30 sm:block" aria-hidden="true" />}
      {children && <span className="min-w-0 flex-1 font-medium">{children}</span>}
      {action && (
        <Link to={action.to} className="ml-auto inline-flex items-center gap-1.5 text-sm font-bold text-link no-underline hover:underline">
          {action.label} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
