import { useState } from "react";
import { reversePayment, verifyPayment } from "../../api/orders";
import { apiErrorMessage } from "../../utils/apiError";
import { dayTime } from "../../utils/dates";
import { Button, Field, Icon, Modal, useToast } from "../ui";
import Money from "../Money";

const STATUS = {
  successful: { label: "Confirmed", icon: "check-circle-fill", cls: "text-status-success" },
  pending: { label: "Waiting for Paystack", icon: "hourglass-medium", cls: "text-status-warning" },
  failed: { label: "Didn't go through", icon: "warning-circle-fill", cls: "text-status-danger" },
  reversed: { label: "Deauthorised", icon: "arrow-counter-clockwise", cls: "text-navy-900/70" },
};

const smallBtn = "inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4 min-h-[44px] lg:min-h-[36px] disabled:opacity-50";

// Every payment made or tried on the order, newest state first in each row.
// "Recheck" asks Paystack again, for money that left the bank but wasn't
// confirmed here.
export default function PaymentHistory({ order, isAdmin, onReceipt, onChanged }) {
  const [checkingId, setCheckingId] = useState(null);
  const [notes, setNotes] = useState({});
  const [reversing, setReversing] = useState(null);
  const payments = order.payment.payments;
  if (payments.length === 0) return null;

  const recheck = async (p) => {
    setCheckingId(p.id);
    setNotes((n) => ({ ...n, [p.id]: null }));
    let text;
    try {
      const { paymentStatus } = await verifyPayment(p.paystack_reference);
      await onChanged?.();
      text =
        paymentStatus === "successful"
          ? "Confirmed. This payment now counts."
          : paymentStatus === "pending"
            ? "Paystack doesn't have a final answer yet. Try again shortly."
            : "Paystack says this one didn't go through.";
    } catch {
      text = "Couldn't reach Paystack just now. Try again in a moment.";
    }
    setNotes((n) => ({ ...n, [p.id]: text }));
    setCheckingId(null);
  };

  return (
    <div>
      <h3 className="text-lg mb-1">Payments</h3>
      <ul className="divide-y divide-frost-200">
        {payments.map((p) => {
          const s = STATUS[p.status] || STATUS.pending;
          return (
            <li key={p.id} className="py-3 flex gap-3">
              <Icon name={s.icon} size={22} className={`mt-0.5 ${s.cls}`} />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between gap-3">
                  <p className={`font-semibold text-[15px] ${s.cls}`}>{s.label}</p>
                  <p className={`price text-lg leading-tight ${p.status === "successful" ? "" : "text-navy-900/70"} ${p.status === "reversed" ? "line-through" : ""}`}>
                    <Money value={p.amount} />
                  </p>
                </div>
                <p className="text-sm text-navy-900/70">
                  {dayTime(p.recorded_at)}, {p.paystack_reference ? "through Paystack" : `authorised by ${p.recorded_by_name}`}
                </p>
                {isAdmin && p.note && !p.paystack_reference && <p className="text-sm text-navy-900/70">Note: {p.note}</p>}
                {p.status === "reversed" && (
                  <p className="text-sm text-navy-900/70">
                    Taken off{p.reversed_by_name ? ` by ${p.reversed_by_name}` : ""}
                    {p.reversed_at ? ` on ${dayTime(p.reversed_at)}` : ""}
                    {p.reversal_reason ? `: ${p.reversal_reason}` : ""}
                  </p>
                )}
                <div className="flex flex-wrap gap-x-5">
                  {onReceipt && p.status === "successful" && (
                    <button type="button" onClick={() => onReceipt(p)} className={`${smallBtn} text-navy-700`}>
                      <Icon name="download-simple" size={16} /> Receipt
                    </button>
                  )}
                  {(p.status === "failed" || p.status === "pending") && p.paystack_reference && (
                    <button type="button" onClick={() => recheck(p)} disabled={checkingId === p.id} className={`${smallBtn} text-navy-700`}>
                      <Icon name="arrows-clockwise" size={16} className={checkingId === p.id ? "animate-spin" : ""} />
                      {checkingId === p.id ? "Asking Paystack" : "Recheck with Paystack"}
                    </button>
                  )}
                  {/* Only payments an admin entered. Paystack money is real and goes back as a refund. */}
                  {isAdmin && p.status === "successful" && !p.paystack_reference && (
                    <button type="button" onClick={() => setReversing(p)} className={`${smallBtn} text-status-danger`}>
                      <Icon name="arrow-counter-clockwise" size={16} /> Deauthorise
                    </button>
                  )}
                </div>
                {notes[p.id] && <p role="status" className="text-sm font-semibold">{notes[p.id]}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      {reversing && <DeauthoriseModal order={order} payment={reversing} onClose={() => setReversing(null)} onDone={onChanged} />}
    </div>
  );
}

function DeauthoriseModal({ order, payment, onClose, onDone }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [tell, setTell] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const go = async (e) => {
    e.preventDefault();
    if (reason.trim().length < 3) {
      setError("Give a short reason, so there's a record of why.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await reversePayment(order.id, payment.id, reason.trim(), tell);
      toast("Payment deauthorised");
      onClose();
      await onDone?.();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't deauthorise this payment."));
      setBusy(false);
    }
  };

  return (
    <Modal title="Deauthorise this payment?" onClose={onClose} dismissible={!busy}>
      <form onSubmit={go} className="flex flex-col gap-4">
        <p className="text-[15px] text-navy-900/80">
          Takes <strong><Money value={payment.amount} /></strong> off {order.customer_name}'s order {order.order_number}. It stays in the history, marked as deauthorised.
        </p>
        <Field label="Reason" error={error}>
          {(p) => <input {...p} data-autofocus type="text" value={reason} onChange={(e) => { setReason(e.target.value); setError(null); }} maxLength={255} placeholder="Recorded on the wrong order" className="input" />}
        </Field>
        <label className="flex items-center gap-3 text-[15px] min-h-[44px] cursor-pointer">
          <input type="checkbox" checked={tell} onChange={(e) => setTell(e.target.checked)} className="w-5 h-5 accent-[#0A2357]" />
          Tell the buyer about this correction
        </label>
        <div className="flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={busy}>Go back</Button>
          <Button type="submit" variant="danger" className="flex-1" loading={busy}>Deauthorise</Button>
        </div>
      </form>
    </Modal>
  );
}
