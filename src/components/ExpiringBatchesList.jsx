import { Link } from "react-router-dom";
import { listExpiringOrders } from "../api/orders";
import { useAuth } from "../context/AuthContext";
import useLoad from "../hooks/useLoad";
import { day } from "../utils/dates";
import { flavourList } from "../utils/flavours";
import { EmptyState, Icon, SectionTitle } from "./ui";
import DaysLeft from "./dash/DaysLeft";
import Loaded from "./dash/Loaded";

// Orders that have left us, with how long their yoghurt still has. The server
// already decides whose orders each person may see.
export default function ExpiringBatchesList() {
  const { user } = useAuth();
  const orders = useLoad(listExpiringOrders);
  const own = user?.role === "customer";
  return (
    <section>
      <SectionTitle title="Expiring batches">
        {own ? "Sell the ones at the top first. The count starts the day an order leaves us." : "Soonest first. The count starts the day an order leaves us."}
      </SectionTitle>
      <Loaded
        from={orders}
        empty={
          <EmptyState icon="calendar-blank" title="Nothing to watch yet">
            Once an order is on the way, the days left on its yoghurt show here.
          </EmptyState>
        }
      >
        {(rows) => (
          <ul className="panel divide-y divide-frost-200">
            {rows.map((r) => (
              <li key={r.id}>
                <Link to={`/orders/${r.id}`} className="flex items-center gap-4 p-3.5 sm:p-4 hover:bg-frost-50 transition-colors">
                  <DaysLeft days={r.daysRemaining} band={r.band} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold leading-snug">{flavourList(r.product_names)}</span>
                    {!own && <span className="block text-[15px] text-navy-900/80">{r.customer_name}</span>}
                    <span className="block text-[15px] text-navy-900/70 tnum">Expires {day(r.expiry_date)}</span>
                    <span className="block text-sm text-navy-900/70 tnum">{r.order_number}</span>
                  </span>
                  <Icon name="caret-right" size={18} className="text-navy-900/40" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}
