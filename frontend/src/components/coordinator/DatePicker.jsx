import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, X } from "lucide-react";
import { Button, Field, IconButton } from "../common";
import MonthCalendar from "./MonthCalendar.jsx";
import { cn } from "../../utils/cn.js";
import { formatDateOnly } from "../../utils/formatDate.js";

// OWNER: Noziya (coordinator module). A date field that opens a calendar popup.
//   <DatePicker label="New end date" required value={date} onChange={setDate} min="2026-12-19" error={errors.date} />
// value / onChange use "YYYY-MM-DD" (or "" when empty). Set clearable for optional dates.
export default function DatePicker({ label, value, onChange, min, max, placeholder = "Select date...", required, clearable, error, hint, disabled }) {
  const [open, setOpen] = useState(false);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    // Capture phase: Esc closes only the calendar, not the modal the field sits in.
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  const pick = (date) => {
    onChange(date);
    setOpen(false);
  };

  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={id}>
      <div className="relative">
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-invalid={Boolean(error)}
          onClick={() => setOpen(true)}
          className={cn("input flex items-center gap-2 text-left", error && "input-error", !value && "text-muted")}
        >
          <CalendarDays size={16} className="flex-none text-muted" aria-hidden="true" />
          <span className="flex-1 truncate">{value ? formatDateOnly(value) : placeholder}</span>
        </button>
        {clearable && value && !disabled && (
          <IconButton icon={X} label="Clear date" className="absolute right-1 top-1/2 -translate-y-1/2" onClick={() => onChange("")} />
        )}
      </div>

      {open &&
        createPortal(
          <div className="overlay" onMouseDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) setOpen(false); }}>
            <div role="dialog" aria-modal="true" aria-label={label || "Select date"} className="card w-full max-w-xs">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="m-0">{label || "Select date"}</h3>
                <IconButton icon={X} label="Close calendar" onClick={() => setOpen(false)} />
              </div>
              <MonthCalendar value={value} onSelect={pick} min={min} max={max} />
              <div className="mt-4 flex justify-end gap-3 border-t border-line pt-3">
                {clearable && value && <Button size="sm" variant="ghost" onClick={() => pick("")}>Clear</Button>}
                <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </Field>
  );
}
