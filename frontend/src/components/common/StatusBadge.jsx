import { STATUS_TONE } from "../../constants/statuses.js";

// Colour comes only from the shared STATUS_TONE map.
export default function StatusBadge({ status, label }) {
  const tone = STATUS_TONE[status] || "muted";
  return <span className={`badge badge-${tone}`}>{label || status}</span>;
}
