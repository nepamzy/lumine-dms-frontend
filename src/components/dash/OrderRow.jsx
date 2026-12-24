import { Link } from "react-router-dom";
import Money from "../Money";
import PaidBadge from "./PaidBadge";
import StageCaps from "./StageCaps";
import { day } from "../../utils/dates";
import { owedOn } from "../../utils/orderStage";

const COLUMNS = "wide:grid-cols-[minmax(0,1.5fr)_minmax(0,1.15fr)_9.5rem_9rem_7rem]";

function OrderRowHead() {
  return (
    <div className={`hidden wide:grid ${COLUMNS} gap-x-4 px-5 py-2.5 text-sm font-semibold text-navy-900/70 border-b border-frost-200`}>
      <span>Buyer</span>
      <span>Order</span>
      <span>Where it is</span>
      <span>Payment</span>
      <span className="text-right">Total</span>
    </div>
  );
}

// A box of order rows. Columns with headings when there's room, otherwise two
// tidy columns per order.
export function OrderRows({ children }) {
  return (
    <div className="panel overflow-hidden fits">
      <OrderRowHead />
      <ul className="divide-y divide-frost-200">{children}</ul>
    </div>
  );
}

// One order in a list for staff: whose it is, where it is, how paid it is.
// The whole row opens the order. `under` is an extra line below the name and
// `action` anything that needs its own button.
export default function OrderRow({ order, name, under, action }) {
  const owed = owedOn(order);
  const cancelled = order.status === "cancelled";
  return (
    <li className="relative hover:bg-frost-50 transition-colors">
      <div className={`grid grid-cols-[minmax(0,1fr)_auto] ${COLUMNS} gap-x-4 gap-y-1 wide:items-center px-4 sm:px-5 py-3.5`}>
        <div className="order-1 min-w-0">
          <Link to={`/orders/${order.id}`} className="font-bold leading-snug break-words after:absolute after:inset-0">
            {name || order.customer_name}
          </Link>
          {under && <p className="text-sm text-navy-900/70 break-words">{under}</p>}
        </div>
        <p className={`order-2 wide:order-5 text-right price text-xl leading-tight ${cancelled ? "text-navy-900/70 line-through" : ""}`}><Money value={order.total_amount} /></p>
        <p className="order-3 wide:order-2 text-[15px] text-navy-900/75 tnum min-w-0">
          <span className="block">{order.order_number}</span>
          <span className="block text-sm text-navy-900/70">{day(order.created_at)}</span>
        </p>
        <div className="contents wide:block wide:order-4">
          <div className="order-4 text-right wide:text-left">{!cancelled && <PaidBadge percent={order.paymentPercent} />}</div>
          <p className="order-6 text-right wide:text-left text-sm font-semibold text-navy-900/80 self-center wide:mt-1">{owed > 0 && <><Money value={owed} /> left</>}</p>
        </div>
        <div className="order-5 wide:order-3 pt-1 wide:pt-0"><StageCaps order={order} /></div>
      </div>
      {action && <div className="relative z-10 px-4 sm:px-5 pb-3.5 -mt-0.5">{action}</div>}
    </li>
  );
}
