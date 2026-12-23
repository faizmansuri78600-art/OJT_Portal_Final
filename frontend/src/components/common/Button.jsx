import { Loader2 } from "lucide-react";
import { cn } from "../../utils/cn.js";

const VARIANTS = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  danger: "btn-danger",
  ghost: "btn-ghost",
  accent: "btn-accent",          // public CTA, once per view
  "primary-dark": "btn-primary-dark", // only on navy bands
  outline: "btn-outline",        // only on navy bands
};

// <Button variant="primary" icon={Save} loading={saving}>Save</Button>
export default function Button({ variant = "primary", size = "md", icon: Icon, loading = false, disabled, className, children, type = "button", ...rest }) {
  return (
    <button type={type} disabled={disabled || loading} className={cn("btn", VARIANTS[variant], size === "sm" && "btn-sm", className)} {...rest}>
      {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : Icon ? <Icon size={16} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

// Icon-only button: aria-label is REQUIRED.
export function IconButton({ icon: Icon, label, className, ...rest }) {
  return (
    <button type="button" aria-label={label} title={label} className={cn("btn-icon", className)} {...rest}>
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}
