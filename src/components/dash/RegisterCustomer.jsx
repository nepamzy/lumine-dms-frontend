import { useState } from "react";
import { registerCustomerForRep } from "../../api/distributor";
import { CUSTOMER_TYPES } from "../../data/customerTypes";
import { apiErrorMessage } from "../../utils/apiError";
import { localPhone, phoneProblem } from "../../utils/phone";
import PlaceFields from "../PlaceFields";
import { Button, Field, Notice, SectionTitle } from "../ui";

const EMPTY = { fullName: "", email: "", phone: "", businessName: "", customerType: "retailer", state: "", localGovernment: "", deliveryAddress: "" };

export const orderForLink = (id, name, kind) =>
  `/catalog?forCustomer=${id}&forCustomerName=${encodeURIComponent(name)}${kind ? `&forKind=${kind}` : ""}`;

// For customers who can't sign up themselves. They go into the rep's customer
// book without a sign-in of their own, so the rep orders and pays for them.
export default function RegisterCustomer({ onRegistered }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [phoneError, setPhoneError] = useState(null);
  const [saved, setSaved] = useState(null);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const problem = phoneProblem(form.phone);
    setPhoneError(problem);
    if (problem) return;
    setError(null);
    setBusy(true);
    try {
      const customer = await registerCustomerForRep({ ...form, email: form.email.trim(), phone: localPhone(form.phone) });
      setSaved({ id: customer?.id, name: form.businessName || form.fullName });
      // The next customer is often on the same street: keep the place.
      setForm((f) => ({ ...EMPTY, customerType: f.customerType, state: f.state, localGovernment: f.localGovernment }));
      window.scrollTo({ top: 0, behavior: "smooth" });
      onRegistered?.();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't register this customer. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="max-w-2xl">
      <SectionTitle title="Register a customer">
        For customers who can't sign up themselves. They won't have a sign-in, so you place their orders and pay for them.
      </SectionTitle>
      {saved && (
        <Notice tone="success" role="status" className="mb-4" title={`${saved.name} is in your customer book`} action={saved.id && <Button size="sm" to={orderForLink(saved.id, saved.name)}>Order for them now</Button>}>
          Fill in the form again to add another customer.
        </Notice>
      )}
      <form onSubmit={submit} className="panel p-5 sm:p-6 grid sm:grid-cols-2 gap-x-4 gap-y-5">
        <Field label="Full name">{(p) => <input {...p} required value={form.fullName} onChange={set("fullName")} className="input" autoComplete="off" />}</Field>
        <Field label="Phone number" error={phoneError}>
          {(p) => <input {...p} required type="tel" inputMode="tel" placeholder="0801 234 5678" value={form.phone} onChange={(e) => { set("phone")(e); setPhoneError(null); }} className="input tnum" autoComplete="off" />}
        </Field>
        <Field label="Business name">{(p) => <input {...p} required value={form.businessName} onChange={set("businessName")} className="input" autoComplete="off" />}</Field>
        <Field label="Kind of business">
          {(p) => (
            <select {...p} value={form.customerType} onChange={set("customerType")} className="input">
              {CUSTOMER_TYPES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          )}
        </Field>
        <PlaceFields state={form.state} localGovernment={form.localGovernment} onChange={(place) => setForm((f) => ({ ...f, ...place }))} className="contents" />
        <Field label="Delivery address" className="sm:col-span-2">
          {(p) => <textarea {...p} required rows={2} placeholder="Shop number, street and a landmark" value={form.deliveryAddress} onChange={set("deliveryAddress")} className="input !min-h-[84px]" />}
        </Field>
        <Field label="Email" optional hint="Receipts and reminders go here if they have one." className="sm:col-span-2">
          {(p) => <input {...p} type="email" value={form.email} onChange={set("email")} className="input" autoComplete="off" />}
        </Field>
        {error && <Notice tone="danger" className="sm:col-span-2">{error}</Notice>}
        <div className="sm:col-span-2"><Button type="submit" loading={busy} className="w-full sm:w-auto">Register customer</Button></div>
      </form>
    </section>
  );
}
