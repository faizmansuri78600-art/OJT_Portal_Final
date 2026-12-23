import { Search } from "lucide-react";
import { cn } from "../../utils/cn.js";

// Row above a table: search box + filters (Select components) + optional actions.
export default function FilterBar({ children, className }) {
  return <div className={cn("mb-4 flex flex-wrap items-end gap-3 [&>*]:mb-0", className)}>{children}</div>;
}

export function SearchInput({ value, onChange, placeholder = "Search...", label = "Search" }) {
  return (
    <div className="relative min-w-[220px] flex-1">
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input type="search" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-10" />
    </div>
  );
}
