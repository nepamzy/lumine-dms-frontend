import { Icon } from "../ui";
import { orderStage, STAGE_NAMES } from "../../utils/orderStage";

// Four small bottle caps, one for each stage an order has reached.
export default function StageCaps({ order, className = "" }) {
  const stage = orderStage(order);
  if (stage.at < 0) {
    return (
      <span className={`inline-flex items-center gap-1.5 text-[15px] font-semibold text-navy-900/70 ${className}`}>
        <Icon name="prohibit" size={18} /> Cancelled
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-2 text-[15px] font-semibold whitespace-nowrap ${className}`}>
      <span aria-hidden="true" className="flex items-center gap-[3px]">
        {STAGE_NAMES.map((name, i) => (
          <span key={name} className={`w-[13px] h-[13px] rounded-full border-2 ${i <= stage.at ? (stage.at === 3 ? "bg-status-success border-status-success" : "bg-navy-700 border-navy-700") : "border-frost-300"}`} />
        ))}
      </span>
      {stage.label}
    </span>
  );
}
