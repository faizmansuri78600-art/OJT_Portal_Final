import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../utils/cn.js";

// Backend list shape is { items, page, limit, total }: <Pagination page={data.page} limit={data.limit} total={data.total} onChange={setPage} />
export default function Pagination({ page = 1, limit = 10, total = 0, onChange }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (total <= limit) return null;
  const from = Math.max(1, Math.min(page - 2, pages - 4));
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => from + i);
  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
      <p className="m-0 text-sm text-muted">Page {page} of {pages} ({total} total)</p>
      <div className="flex items-center gap-1.5">
        <button type="button" className="page-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        {nums.map((n) => (
          <button key={n} type="button" className={cn("page-btn", n === page && "page-btn-active")} aria-current={n === page ? "page" : undefined} onClick={() => onChange(n)}>{n}</button>
        ))}
        <button type="button" className="page-btn" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </nav>
  );
}
