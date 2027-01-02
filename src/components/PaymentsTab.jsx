import { Link } from "react-router-dom";
import { listMyOrders } from "../api/orders";
import { useAuth } from "../context/AuthContext";
import useLoad from "../hooks/useLoad";
import { day, dayShort } from "../utils/dates";
import { owedOn } from "../utils/orderStage";
import { Button, EmptyState, Icon, ProgressBar, SectionTitle } from "./ui";
import Money from "./Money";
import Loaded from "./dash/Loaded";

// What you've ordered, paid and still owe, on your own orders only. Reps and
// distributors also get their customers' orders from the same list; those are
// left out here, because each buyer pays for their own.
export default function PaymentsTab() {
  const { user } = useAuth();
  const orders = useLoad(() => listMyOrders().then((rows) => rows.filter((o) => o.customer_id === user.id && o.status !== "cancelled")), [user.id]);

  return (
    <Loaded
      from={orders}
      empty={
        <EmptyState icon="wallet" title="No payments yet" action={<Button to="/catalog">Go to the shop</Button>}>
          When you place an order, what you've paid and what's left shows here.
        </EmptyState>
      }
    >
      {(rows) => {
        const owing = rows.filter((o) => owedOn(o) > 0).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        const settled = rows.filter((o) => owedOn(o) <= 0).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        // Reps and distributors see their current order (the newest one, even
        // when paid, until another is placed). Customers see everything. What's
        // left to pay always counts every order.
        const currentOnly = user.role === "distributor";
        const newest = rows.reduce((a, b) => (new Date(b.created_at) > new Date(a.created_at) ? b : a));
        const counted = currentOnly ? [newest] : rows;
        const ordered = counted.reduce((sum, o) => sum + Number(o.total_amount), 0);
        const paid = counted.reduce((sum, o) => sum + Number(o.paid_amount), 0);
        const left = owing.reduce((sum, o) => sum + owedOn(o), 0);
        return (
          <div className="flex flex-col gap-7">
            <section aria-label="Your payments so far" className={`rounded-card p-5 sm:p-6 ${left > 0 ? "bg-navy-900 text-white" : "bg-status-success-soft"}`}>
              <p className={`text-[15px] ${left > 0 ? "text-white/85" : "text-navy-900/80"}`}>{currentOnly ? "Total outstanding" : left > 0 ? "Left to pay" : "You're all paid up"}</p>
              <p className="price text-[2.6rem] sm:text-5xl leading-none mt-1.5"><Money value={currentOnly || left > 0 ? left : paid} /></p>
              <ProgressBar percent={ordered > 0 ? (paid / ordered) * 100 : 0} tone={left > 0 ? "bg-gold-500" : undefined} className={`mt-4 ${left > 0 ? "!bg-white/20" : "!bg-white"}`} label={currentOnly ? "How much of your current order is paid" : "How much of everything you ordered is paid"} />
              <p className={`mt-2 text-[15px] tnum ${left > 0 ? "text-white/85" : "text-navy-900/80"}`}>
                {currentOnly ? (
                  <>Current order <span className="whitespace-nowrap">{newest.order_number}</span>: <Money value={paid} /> paid of <Money value={ordered} />.</>
                ) : left > 0 ? <><Money value={paid} /> paid of <Money value={ordered} /> ordered. </> : <>That's everything you've ordered so far. </>}
              </p>
            </section>

            {owing.length > 0 && (
              <section>
                <SectionTitle title="Still to pay">You can place a new order once these are fully paid.</SectionTitle>
                <ul className="panel divide-y divide-frost-200">
                  {owing.map((o) => (
                    <li key={o.id} className="p-4 sm:p-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3">
                      <div className="min-w-0">
                        <Link to={`/orders/${o.id}`} className="font-bold tnum hover:underline underline-offset-4">{o.order_number}</Link>
                        <p className="text-[15px] text-navy-900/75 tnum"><Money value={o.paid_amount} /> paid of <Money value={o.total_amount} /></p>
                        {o.payment_due_at && <p className="text-[15px] font-semibold text-status-danger mt-0.5">Finish paying by {dayShort(o.payment_due_at)}</p>}
                      </div>
                      <Button to={`/orders/${o.id}?pay=1`}>Pay <Money value={owedOn(o)} /></Button>
                      <ProgressBar percent={o.paymentPercent} className="col-span-2" label={`${o.order_number} paid so far`} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {settled.length > 0 && (
              <section>
                <SectionTitle title="Paid in full" />
                <ul className="panel divide-y divide-frost-200">
                  {settled.map((o) => (
                    <li key={o.id}>
                      <Link to={`/orders/${o.id}`} className="flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                        <Icon name="check-circle-fill" size={24} className="text-status-success" />
                        <span className="flex-1 min-w-0">
                          <span className="block font-bold tnum">{o.order_number}</span>
                          <span className="block text-[15px] text-navy-900/70">{day(o.created_at)}</span>
                        </span>
                        <span className="text-right">
                          <span className="price text-xl block leading-tight"><Money value={o.total_amount} /></span>
                          <span className="text-sm font-semibold text-navy-700">See receipt</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        );
      }}
    </Loaded>
  );
}
