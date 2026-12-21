import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "../common";
import { cn } from "../../utils/cn.js";
import { todayIST } from "../../utils/formatDate.js";

// OWNER: Noziya (coordinator module). Month calendar used by DatePicker and by the Tracking page.
// All dates are "YYYY-MM-DD" strings in IST, the same format the backend stores, so no timezone maths is needed.
//   <MonthCalendar value="2026-12-20" onSelect={(d) => ...} min="2026-12-18" markers={{ "2026-12-31": ["end"] }} />
// markers: { "YYYY-MM-DD": ["start" | "end", ...] } draws a small dot under that day. Without onSelect the calendar is display only.

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOT = { start: "bg-success-dot", end: "bg-danger-dot" };

const pad = (n) => String(n).padStart(2, "0");
const toKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

function parseKey(key) {
  const [y, m] = String(key || "").split("-").map(Number);
  return y && m ? { y, m: m - 1 } : null;
}

export function buildMonth(y, m) {
  const startOffset = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const prevDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const leading = Array.from({ length: startOffset }, (_, i) => prevDays - startOffset + 1 + i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const trailing = Array.from({ length: (7 - ((leading.length + days.length) % 7)) % 7 }, (_, i) => i + 1);
  return { leading, days, trailing };
}

export default function MonthCalendar({ value, onSelect, min, max, markers, className }) {
  const [today, setToday] = useState(todayIST());
  const start = parseKey(value) || parseKey(today);
  const [cursor, setCursor] = useState({ y: start.y, m: start.m });

  // Keep "today" correct if the page stays open past midnight.
  useEffect(() => {
    const timer = setInterval(() => setToday(todayIST()), 60000);
    return () => clearInterval(timer);
  }, []);

  const { leading, days, trailing } = useMemo(() => buildMonth(cursor.y, cursor.m), [cursor]);

  const step = (delta) =>
    setCursor((c) => {
      const next = c.m + delta;
      return { y: c.y + Math.floor(next / 12), m: ((next % 12) + 12) % 12 };
    });

  return (
    <div className={className}>
      <div className="flex items-center justify-between">
        <IconButton icon={ChevronLeft} label="Previous month" onClick={() => step(-1)} />
        <span className="text-sm font-semibold text-heading" aria-live="polite">{MONTHS[cursor.m]} {cursor.y}</span>
        <IconButton icon={ChevronRight} label="Next month" onClick={() => step(1)} />
      </div>

      <div className="mt-3 grid grid-cols-7 gap-y-2 text-center text-caption text-muted">
        {WEEKDAYS.map((d) => <span key={d}>{d}</span>)}

        {leading.map((d, i) => <span key={`l${i}`} className="py-1 text-muted opacity-40">{d}</span>)}

        {days.map((d) => {
          const key = toKey(cursor.y, cursor.m, d);
          const isToday = key === today;
          const selected = key === value;
          const blocked = (min && key < min) || (max && key > max);
          const marks = markers?.[key];
          const cell = cn(
            "relative flex h-8 w-8 items-center justify-center rounded-pill text-xs font-semibold",
            selected ? "bg-primary text-primary-fg" : isToday ? "border border-link text-link" : "text-body",
            onSelect && !blocked && !selected && "hover:bg-surface-alt",
            blocked && "cursor-not-allowed opacity-40",
          );
          return (
            <div key={key} className="flex items-center justify-center py-0.5">
              {onSelect ? (
                <button type="button" disabled={blocked} aria-pressed={selected} aria-label={key} onClick={() => onSelect(key)} className={cell}>
                  {d}
                  {marks && !selected && <Dots marks={marks} />}
                </button>
              ) : (
                <span className={cell}>
                  {d}
                  {marks && !selected && <Dots marks={marks} />}
                </span>
              )}
            </div>
          );
        })}

        {trailing.map((d, i) => <span key={`t${i}`} className="py-1 text-muted opacity-40">{d}</span>)}
      </div>
    </div>
  );
}

function Dots({ marks }) {
  const kinds = [...new Set(marks)];
  return (
    <span className="absolute -bottom-1 flex gap-0.5" aria-hidden="true">
      {kinds.map((k) => <span key={k} className={cn("h-1 w-1 rounded-full", DOT[k])} />)}
    </span>
  );
}

export function LegendDot({ kind, label }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-caption text-muted">
      <span className={cn("h-2 w-2 rounded-full", DOT[kind])} aria-hidden="true" />
      {label}
    </span>
  );
}
