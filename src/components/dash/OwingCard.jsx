import { Button, ProgressBar } from "../ui";
import Money from "../Money";
import { dayShort } from "../../utils/dates";
import { owedOn } from "../../utils/orderStage";

// What's left on the order you should pay first (the oldest one). `quiet` is
// for sales reps, whose main business is their customers' orders.
export default function OwingCard({ orders, quiet = false, className = "" }) {
  const owing = orders.filter((o) => owedOn(o) > 0).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  if (owing.length === 0) return null;
  const first = owing[0];
  const others = owing.length - 1;
  if (quiet) {
    return (
      <section aria-label="Your own order" className={`panel p-4 sm:p-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 ${className}`}>
        <div className="min-w-0">
          <p className="font-bold">Your own order isn't fully paid</p>
          <p className="text-[15px] text-navy-900/75"><Money value={owedOn(first)} /> left on <span className="tnum">{first.order_number}</span>. You can order for yourself again once it's paid.</p>
        </div>
        <Button variant="outline" to={`/orders/${first.id}?pay=1`}>Pay <Money value={owedOn(first)} /></Button>
      </section>
    );
  }
  return (
    <section aria-label="Left to pay" className={`rounded-card bg-navy-900 text-white p-5 ${className}`}>
      <p className="text-[15px] text-white/85">Left to pay on <span className="tnum">{first.order_number}</span></p>
      <p className="price text-[2.6rem] leading-none mt-1.5"><Money value={owedOn(first)} /></p>
      <ProgressBar percent={first.paymentPercent} tone="bg-gold-500" className="mt-4 !bg-white/20" label="How much of this order is paid" />
      <p className="mt-2 text-[15px] text-white/85 tnum"><Money value={first.paid_amount} /> paid of <Money value={first.total_amount} /></p>
      {first.payment_due_at && <p className="mt-2 text-[15px] font-semibold text-gold-400">Please finish paying by {dayShort(first.payment_due_at)}.</p>}
      <Button to={`/orders/${first.id}?pay=1`} full className="mt-4">Pay now</Button>
      <p className="mt-3 text-sm text-white/80">
        {others > 0 && <>{others} more {others === 1 ? "order has" : "orders have"} money left to pay. </>}
        You can order again once everything is paid.
      </p>
    </section>
  );
}
