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

export function ProgressRing({ value = 0, max = 100, size = 120, caption }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-line" />
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100} className="stroke-brand-500 transition-all" />
      </svg>
      <div className="absolute text-center">
        <p className="m-0 text-h3 font-extrabold text-heading">{pct}%</p>
        {caption && <p className="m-0 text-caption text-muted">{caption}</p>}
      </div>
    </div>
  );
}
