import { flavourList } from "../../utils/flavours";
import { Button, Notice } from "../ui";

// A line at the top of a dashboard when some stock is getting close to its
// date. `own` is true for a buyer looking at their own stock.
export default function ExpiringSoon({ expiring, own = false, onOpen, className = "" }) {
  const { soon, urgent } = expiring;
  if (soon.length === 0) return null;
  const first = soon[0];
  const others = soon.length - 1;
  const flavours = flavourList(first.product_names);
  const has = / and |,/.test(flavours) ? "have" : "has";
  const days = first.daysRemaining <= 0 ? `${has} expired` : `${has} ${first.daysRemaining} ${first.daysRemaining === 1 ? "day" : "days"} left`;
  return (
    <Notice
      tone={urgent ? "danger" : "warning"}
      icon="calendar-blank"
      role="status"
      className={className}
      title={`${flavours} ${days}`}
      action={<Button size="sm" variant="outline" onClick={onOpen}>See expiring batches</Button>}
    >
      {own ? "From your order" : `With ${first.customer_name}, order`} <span className="tnum whitespace-nowrap">{first.order_number}</span>.
      {others > 0 && ` ${others} more ${others === 1 ? "order is" : "orders are"} close to the date too.`}
    </Notice>
  );
}
