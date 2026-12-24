import { Button, Notice, ProgressBar } from "../ui";
import Money from "../Money";
import PayForm from "./PayForm";
import PayForThem from "./PayForThem";
import PaymentHistory from "./PaymentHistory";
import AuthorisePayment from "./AuthorisePayment";

// What's paid, what's left, and the one thing to do about it. Nothing here
// marks itself paid: Paystack money counts once Paystack confirms it, anything
// else only when an admin authorises it.
export default function PaymentPanel({ order, canPay, isTheirRep, isAdmin, onReceipt, onInvoice, onChanged }) {
  const total = Number(order.total_amount);
  const paid = order.payment.totalPaid;
  const remaining = Math.max(0, Math.round((total - paid) * 100) / 100);
  const percent = order.payment.percent;
  const settled = percent >= 100;
  const cancelled = order.status === "cancelled";

  return (
    <section id="payment-panel" aria-label="Payment" className="panel overflow-hidden scroll-mt-24">
      <div className="bg-navy-900 text-white px-5 py-5">
        <p className="text-[15px] text-white/85">{settled ? "Paid in full" : paid > 0 ? "Left to pay" : "To pay"}</p>
        <p className="price text-[2.6rem] leading-none mt-1"><Money value={settled ? paid : remaining} /></p>
        <ProgressBar percent={percent} tone={settled ? "bg-[#4cc97b]" : "bg-gold-500"} className="mt-4 !bg-white/20" label="How much of this order is paid" />
        <p className="mt-2 text-[15px] text-white/85 tnum">
          <Money value={paid} /> paid of <Money value={total} /> ({Math.floor(percent)}%)
        </p>
      </div>
      <div className="p-5 flex flex-col gap-5">
        {order.paymentDue && !settled && !cancelled && (
          <Notice tone={order.paymentDue.overdue ? "danger" : "warning"} icon="clock">
            {order.paymentDue.overdue ? (
              <>This payment is overdue. Please pay the rest as soon as you can.</>
            ) : (
              <>
                <strong>{order.paymentDue.daysRemaining} {order.paymentDue.daysRemaining === 1 ? "day" : "days"} left</strong> to finish paying, in up to two payments.
              </>
            )}
          </Notice>
        )}
        {canPay && !settled && !cancelled && <PayForm key={`${order.id}-${paid}-${total}`} order={order} remaining={remaining} />}
        {isTheirRep && !settled && !cancelled && <PayForThem order={order} remaining={remaining} />}
        {isAdmin && !settled && !cancelled && <AuthorisePayment order={order} remaining={remaining} onDone={onChanged} />}
        <PaymentHistory order={order} isAdmin={isAdmin} onReceipt={onReceipt} onChanged={onChanged} />
        {onInvoice && (
          <Button variant="quiet" icon="file-text" onClick={onInvoice} full>
            Download invoice
          </Button>
        )}
      </div>
    </section>
  );
}
