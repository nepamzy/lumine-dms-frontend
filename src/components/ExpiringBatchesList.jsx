import { Link } from "react-router-dom";
import { listExpiringOrders } from "../api/orders";
import { useAuth } from "../context/AuthContext";
import useLoad from "../hooks/useLoad";
import { day } from "../utils/dates";
import { longGone, seesOthers } from "../utils/expiry";
import { flavourList } from "../utils/flavours";
import { EmptyState, Icon, SectionTitle } from "./ui";
import DaysLeft from "./dash/DaysLeft";
import Loaded from "./dash/Loaded";

function Row({ order, own, past }) {
  return (
    <li>
      <Link to={`/orders/${order.id}`} className="flex items-center gap-4 p-3.5 sm:p-4 hover:bg-frost-50 transition-colors">
        {!past && <DaysLeft days={order.daysRemaining} band={order.band} />}
        <span className="flex-1 min-w-0">
          <span className="block font-bold leading-snug">{flavourList(order.product_names)}</span>
          {!own && <span className="block text-[15px] text-navy-900/80">{order.customer_name}</span>}
          <span className="block text-[15px] text-navy-900/70 tnum">{order.daysRemaining <= 0 ? "Expired" : "Expires"} {day(order.expiry_date)}</span>
          <span className="block text-sm text-navy-900/70 tnum">{order.order_number}</span>
        </span>
        <Icon name="caret-right" size={18} className="text-navy-900/40" />
      </Link>
    </li>
  );
}

// Orders that have left us, with how long their yoghurt still has. The server
// already decides whose orders each person may see. The ones long past their
// date fold away at the end, so they don't sit on top of what still matters.
export default function ExpiringBatchesList() {
  const { user } = useAuth();
  const orders = useLoad(listExpiringOrders);
  const own = !seesOthers(user);
  const nothing = (
    <EmptyState icon="calendar-blank" title="Nothing to watch right now">
      Once an order is on the way, the days left on its yoghurt show here.
    </EmptyState>
  );
  return (
    <section>
      <SectionTitle title="Expiring batches">
        {own ? "Sell the ones at the top first. The count starts the day an order leaves us." : "Soonest first. The count starts the day an order leaves us."}
      </SectionTitle>
      <Loaded from={orders} empty={nothing}>
        {(rows) => {
          const current = rows.filter((r) => !longGone(r));
          const past = rows.filter(longGone).reverse();
          return (
            <>
              {current.length === 0 ? nothing : <ul className="panel divide-y divide-frost-200">{current.map((r) => <Row key={r.id} order={r} own={own} />)}</ul>}
              {past.length > 0 && (
                <details className="mt-5 group">
                  <summary className="inline-flex items-center gap-2 font-bold text-navy-700 min-h-[44px] cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <Icon name="caret-right" size={18} className="transition-transform group-open:rotate-90" /> Expired over two weeks ago ({past.length})
                  </summary>
                  <ul className="panel divide-y divide-frost-200 mt-2">{past.map((r) => <Row key={r.id} order={r} own={own} past />)}</ul>
                </details>
              )}
            </>
          );
        }}
      </Loaded>
    </section>
  );
}
