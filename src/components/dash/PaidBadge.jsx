import { Badge } from "../ui";
import { paidLabel } from "../../utils/orderStage";

export default function PaidBadge({ percent, className = "" }) {
  const p = paidLabel(percent);
  return <Badge tone={p.tone} icon={p.icon} className={className}>{p.text}</Badge>;
}
