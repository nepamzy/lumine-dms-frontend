import { useEffect, useState } from "react";
import { initializePayment } from "../../api/orders";
import { apiErrorMessage } from "../../utils/apiError";
import { grossUpForPaystackFee } from "../../utils/paystackFee";
import { naira } from "../../utils/naira";
import { CUSTOMER_FIRST_PAYMENT_PERCENT } from "../../utils/orderRules";
import { Button, Icon } from "../ui";
import Money from "../Money";

function Choice({ checked, onSelect, title, amount, note }) {
  return (
    <label className={`flex items-center gap-3 rounded-ctl border-2 px-3.5 py-3 cursor-pointer transition-colors ${checked ? "border-navy-900 bg-frost-50" : "border-frost-200 hover:border-frost-400"}`}>
      <input type="radio" name="pay-amount" checked={checked} onChange={onSelect} className="w-5 h-5 accent-[#0A2357] shrink-0" />
      <span className="flex-1 min-w-0">
        <span className="block font-bold text-[15px]">{title}</span>
        {note && <span className="block text-sm text-navy-900/70">{note}</span>}
      </span>
      {amount != null && <span className="price text-xl"><Money value={amount} /></span>}
    </label>
  );
}

// The buyer (or, with `forThem`, the rep who registered them) picks how much to
// pay, then goes to Paystack's own page. The rules
// here (first payment, sales reps in full) are the server's; showing them first
// saves people from an error after they press the button.
export default function PayForm({ order, remaining, forThem = false }) {
  const total = Number(order.total_amount);
  const nothingPaid = order.payment.totalPaid === 0;
  const minPercent = nothingPaid ? order.firstPaymentMinPercent ?? (order.buyerKind === "customer" ? CUSTOMER_FIRST_PAYMENT_PERCENT : null) : null;
  // Whole naira, rounded up, so it never lands a few kobo under the minimum.
  const minimum = minPercent ? Math.min(remaining, Math.ceil((minPercent / 100) * total)) : 1;
  // Sales reps' own orders are paid in one go, unless the server says otherwise.
  const inFullOnly = order.buyerKind === "salesRepSelf" && nothingPaid && !minPercent;

  const [choice, setChoice] = useState("all");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Coming back with the browser's Back button can bring this page back exactly
  // as it was left, still saying "Opening Paystack".
  useEffect(() => {
    const wake = (e) => e.persisted && setBusy(false);
    window.addEventListener("pageshow", wake);
    return () => window.removeEventListener("pageshow", wake);
  }, []);

  const other = Number(String(typed).replace(/[,\s₦]/g, ""));
  const amount = choice === "all" ? remaining : choice === "min" ? minimum : other || 0;

  // Money for a distributor's customers goes straight to that distributor, and
  // the buyer covers Paystack's fee, so show the real total before they leave.
  const buyerCoversFee = Boolean(order.registered_under_distributor_id);
  const charged = buyerCoversFee && amount > 0 ? grossUpForPaystackFee(amount) : amount;

  const problem = () => {
    if (!(amount > 0)) return "Type how much you want to pay.";
    if (amount > remaining) return `Only ${naira(remaining)} is left to pay on this order.`;
    if (amount < minimum && amount < remaining) return `Your first payment has to be at least ${naira(minimum)} (${minPercent}% of the order).`;
    return null;
  };

  const pay = async (e) => {
    e.preventDefault();
    const p = problem();
    setError(p);
    if (p) return;
    setBusy(true);
    try {
      const { authorizationUrl } = await initializePayment(order.id, amount);
      window.location.href = authorizationUrl;
    } catch (err) {
      const notTheirs = forThem && err?.response?.status === 403;
      setError(notTheirs ? "This customer has their own sign-in, so only they can pay. Send them a reminder instead." : apiErrorMessage(err, "Couldn't start the payment. Please try again."));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={pay} className="flex flex-col gap-3">
      {inFullOnly ? (
        <p className="text-[15px] text-navy-900/80">Sales rep orders are paid in full, in one payment.</p>
      ) : (
        <fieldset className="flex flex-col gap-2">
          <legend className="font-bold text-[15px] mb-2">How much do you want to pay now?</legend>
          <Choice checked={choice === "all"} onSelect={() => { setChoice("all"); setError(null); }} title={nothingPaid ? "Pay it all" : "Pay the rest"} amount={remaining} />
          {minPercent && minimum < remaining && (
            <Choice checked={choice === "min"} onSelect={() => { setChoice("min"); setError(null); }} title={`Pay ${minPercent}% to start`} note="Pay the rest later, in any amounts" amount={minimum} />
          )}
          <Choice checked={choice === "other"} onSelect={() => { setChoice("other"); setError(null); }} title="Another amount" />
          {choice === "other" && (
            <div className="relative">
              <span aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold">₦</span>
              <input
                autoFocus
                type="text"
                inputMode="decimal"
                aria-label="Amount to pay, in naira"
                aria-invalid={error ? "true" : undefined}
                aria-describedby="pay-range"
                value={typed}
                onChange={(e) => { setTyped(e.target.value); setError(null); }}
                className="input !pl-9 font-bold tnum"
              />
            </div>
          )}
          {choice === "other" && (
            <p id="pay-range" className="text-sm text-navy-900/70">
              {minPercent ? <>From <Money value={minimum} /> ({minPercent}%) up to <Money value={remaining} />.</> : <>Any amount up to <Money value={remaining} />.</>}
            </p>
          )}
        </fieldset>
      )}

      {amount > 0 && amount <= remaining && buyerCoversFee && (
        <dl className="rounded-ctl bg-frost-100 px-3.5 py-3 text-[15px] grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
          <dt>Towards {forThem ? "the" : "your"} order</dt><dd className="font-semibold tnum text-right"><Money value={amount} /></dd>
          <dt>Paystack's fee, about</dt><dd className="font-semibold tnum text-right"><Money value={charged - amount} /></dd>
          <dt className="font-bold">You'll be charged about</dt><dd className="font-bold tnum text-right"><Money value={charged} /></dd>
        </dl>
      )}

      {error && <p role="alert" className="text-[15px] font-semibold text-status-danger">{error}</p>}

      <Button type="submit" size="lg" full loading={busy} icon="lock-key">
        {busy ? "Opening Paystack" : amount > 0 ? <>Pay <Money value={amount} /></> : "Pay"}
      </Button>
      <p className="text-sm text-navy-900/70 flex gap-2">
        <Icon name="shield-check" size={18} className="mt-0.5 text-navy-700" />
        <span>
          Card, bank transfer or USSD on Paystack's secure page. You come straight back here.
          {!buyerCoversFee && " If you pay by bank transfer, Paystack may add its own small fee."}
        </span>
      </p>
    </form>
  );
}
