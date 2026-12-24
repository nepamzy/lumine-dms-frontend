import { Link } from "react-router-dom";
import { Button } from "../ui";
import Money from "../Money";
import PaidBadge from "./PaidBadge";
import StageCaps from "./StageCaps";
import { day } from "../../utils/dates";
import { owedOn } from "../../utils/orderStage";

// One of your own orders: where it is, how paid it is, and the next thing to
// do about it. `again` comes from useOrderAgain().
export default function MyOrderCard({ order, again }) {
  const owed = owedOn(order);
  return (
    <li className="panel p-4 sm:p-5 relative hover:border-frost-400 transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Link to={`/orders/${order.id}`} className="font-bold text-lg leading-snug after:absolute after:inset-0 after:rounded-card">
            {day(order.created_at)}
          </Link>
          <p className="text-[15px] text-navy-900/70 tnum">{order.order_number}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="price text-[1.55rem] leading-none"><Money value={order.total_amount} /></p>
          {order.status !== "cancelled" && <PaidBadge percent={order.paymentPercent} className="mt-2" />}
        </div>
      </div>
      <div className="mt-3.5 pt-3.5 border-t border-frost-200 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 min-h-[38px]">
        <StageCaps order={order} />
        <div className="relative z-10">
          {owed > 0 ? (
            <Button size="sm" variant="outline" to={`/orders/${order.id}?pay=1`} className="!min-h-[44px]">Pay <Money value={owed} /></Button>
          ) : (
            <Button size="sm" variant="outline" icon="repeat" className="!min-h-[44px]" loading={again.busyId === order.id} disabled={!again.ready} onClick={() => again.orderAgain(order.id)}>Order again</Button>
          )}
        </div>
      </div>
    </li>
  );
}
