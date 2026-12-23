import { ClipboardCheck } from "lucide-react";

// Approved hours etc.  <ProgressBar value={96} max={120} label="Approved hours" />   <ProgressRing value={96} max={120} />
export function ProgressBar({ value = 0, max = 100, label, showText = true }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div>
      {(label || showText) && (
        <div className="mb-1.5 flex justify-between text-sm font-semibold text-heading">
          <span>{label}</span>
          {showText && <span>{value} / {max} ({pct}%)</span>}
        </div>
      )}
      <div className="progress-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// value = null / undefined means "no data yet": grey ring with an em dash (never a fake 0%).
//   <ProgressRing value={96} max={120} caption="hours" />     <ProgressRing value={null} />
export function ProgressRing({ value = 0, max = 100, size = 120, caption }) {
  const empty = value == null;
  const pct = !empty && max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-line" />
        {!empty && <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100} className="stroke-brand-500 transition-all" />}
      </svg>
      <div className="absolute text-center">
        <p className="m-0 text-h3 font-extrabold text-heading">{empty ? "\u2014" : `${pct}%`}</p>
        {caption && <p className="m-0 text-caption text-muted">{caption}</p>}
      </div>
    </div>
  );
}

// The "OJT Progress" block of every dashboard (design v2.1): ring | divider | title + big text + small text.
//   <ProgressPanel title="OJT Progress" value={96} max={120} headline="Approved training hours" caption="of 120 required hours" />
// Pass value={null} while there is no data.
export function ProgressPanel({ title, value, max, headline, caption, className }) {
  return (
    <section className={`section-card flex flex-wrap items-center gap-5 p-5 ${className || ""}`}>
      <ProgressRing value={value} max={max} size={128} />
      <span className="hidden h-24 w-px bg-line sm:block" aria-hidden="true" />
      <div className="min-w-0">
        <h3 className="m-0 mb-1 text-h2">{title}</h3>
        {headline && <p className="m-0 text-base font-semibold text-heading">{headline}</p>}
        {caption && <p className="m-0 text-sm text-muted">{caption}</p>}
      </div>
      <ClipboardCheck size={88} strokeWidth={1.25} className="ml-auto hidden text-tint-blue-icon opacity-30 md:block" aria-hidden="true" />
    </section>
  );
}
