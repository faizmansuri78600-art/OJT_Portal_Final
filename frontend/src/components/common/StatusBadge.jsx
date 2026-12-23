import { getStatusTone } from "../../constants/statusColors.js";
import { cn } from "../../utils/cn.js";

// <StatusBadge status="Under Review" />  Tone and colour come only from constants/statusColors.js.
export default function StatusBadge({ status, label, className }) {
  if (!status) return null;
  return <span className={cn("badge", `badge-${getStatusTone(status)}`, className)}>{label || status}</span>;
}
