import { cn } from "../../utils/cn.js";

// Vertical timeline (application status history, OJT steps).
// items: [{ title: "Applied", date: "15 Sep 2026", text?: "...", done: true }]
export default function Timeline({ items = [] }) {
  return (
    <ol className="m-0 list-none p-0">
      {items.map((it, i) => (
        <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
          <span className={cn("relative z-10 mt-1 h-3 w-3 flex-none rounded-full border-2", it.done ? "border-brand-500 bg-brand-500" : "border-ice-400 bg-surface")} />
          {i < items.length - 1 && <span className="absolute left-[5px] top-4 h-full w-0.5 bg-line" aria-hidden="true" />}
          <div>
            <p className="m-0 text-sm font-semibold text-heading">{it.title}</p>
            {it.date && <p className="m-0 text-caption text-muted">{it.date}</p>}
            {it.text && <p className="m-0 mt-1 text-sm text-body">{it.text}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
