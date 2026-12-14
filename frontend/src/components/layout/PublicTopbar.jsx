import { Mail, Phone } from "lucide-react";

// Height 44px (h-pub-topbar). Shows contact info ONLY when /public/site returned it (never invented text).
export default function PublicTopbar({ site }) {
  return (
    <div className="flex h-pub-topbar items-center bg-navy-950 text-caption font-medium text-white">
      <div className="container-page flex items-center justify-between gap-4">
        <span className="truncate">{site?.collegeName || "Abeda Inamdar Senior College"}</span>
        <div className="flex items-center gap-5">
          {site?.email && <a href={`mailto:${site.email}`} className="flex items-center gap-1.5 text-white hover:underline"><Mail size={14} aria-hidden="true" />{site.email}</a>}
          {site?.phone && <a href={`tel:${site.phone}`} className="hidden items-center gap-1.5 text-white hover:underline sm:flex"><Phone size={14} aria-hidden="true" />{site.phone}</a>}
        </div>
      </div>
    </div>
  );
}
