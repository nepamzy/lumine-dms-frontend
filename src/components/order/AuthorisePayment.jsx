import { useState } from "react";
import { logPayment } from "../../api/orders";
import { apiErrorMessage } from "../../utils/apiError";
import { naira } from "../../utils/naira";
import { Button, ConfirmModal, Field, Segmented, useToast } from "../ui";

// Admin only: money that reached Lumine outside Paystack. It counts at once, so
// the last step names the buyer and the order before anything is saved.
export default function AuthorisePayment({ order, remaining, onDone }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("amount");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(null);

  const n = Number(String(value).replace(/[,\s₦%]/g, ""));
  const amount = mode === "percent" ? (n / 100) * Number(order.total_amount) : n;

  const check = (e) => {
    e.preventDefault();
    if (!(n > 0)) return setError(mode === "percent" ? "Type a percentage, like 40." : "Type an amount, like 15000.");
    if (amount > remaining + 0.001) return setError(`Only ${naira(remaining)} is left on this order.`);
    setError(null);
    setFailed(null);
    return setChecking(true);
  };

  const save = async () => {
    setBusy(true);
    setFailed(null);
    try {
      await logPayment(order.id, mode === "amount" ? n : undefined, note.trim() || undefined, mode === "percent" ? n : undefined);
      setChecking(false);
      setOpen(false);
      setValue("");
      setNote("");
      toast(`Payment of ${naira(amount)} authorised`);
      await onDone?.();
    } catch (err) {
      setFailed(apiErrorMessage(err, "Couldn't authorise this payment."));
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <Button variant="outline" full icon="hand-coins" onClick={() => setOpen(true)}>
        Authorise a payment
      </Button>
    );
  }

  return (
    <form onSubmit={check} className="flex flex-col gap-3">
      <div>
        <h3 className="text-lg">Authorise a payment</h3>
        <p className="text-[15px] text-navy-900/75">For money you've received outside Paystack. It counts straight away.</p>
      </div>
      <Segmented label="Enter it as" value={mode} onChange={(m) => { setMode(m); setValue(""); setError(null); }} options={[{ value: "amount", label: "Amount" }, { value: "percent", label: "Percent" }]} />
      <Field label={mode === "percent" ? "Percent of the order" : "Amount in naira"} error={error} hint={mode === "percent" && n > 0 ? `That's ${naira(amount)}` : undefined}>
        {(p) => <input {...p} autoFocus type="text" inputMode="decimal" value={value} onChange={(e) => { setValue(e.target.value); setError(null); }} className="input font-bold tnum" />}
      </Field>
      <Field label="Note" optional>
        {(p) => <input {...p} type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Bank transfer seen on 23 Dec" className="input" />}
      </Field>
      <div className="flex gap-2.5">
        <Button variant="outline" className="flex-1" onClick={() => setOpen(false)}>Go back</Button>
        <Button type="submit" variant="navy" className="flex-1">Check it</Button>
      </div>
      {checking && (
        <ConfirmModal
          title={`Authorise ${naira(amount)}?`}
          confirmLabel="Authorise it"
          busy={busy}
          error={failed}
          onConfirm={save}
          onClose={() => setChecking(false)}
        >
          <p>Make sure this is the right person. The payment is added to:</p>
          <p className="mt-3 rounded-ctl bg-gold-100 px-4 py-3 text-navy-900">
            <strong className="block text-lg leading-tight">{order.customer_name}</strong>
            Order {order.order_number}
          </p>
        </ConfirmModal>
      )}
    </form>
  );
}
