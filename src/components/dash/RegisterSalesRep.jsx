import { useState } from "react";
import { registerSalesRepForDistributor } from "../../api/distributor";
import { apiErrorMessage } from "../../utils/apiError";
import { whatsappLink } from "../../utils/contact";
import { localPhone, phoneProblem } from "../../utils/phone";
import { shareUrl } from "../../utils/site";
import ContactFields from "../ContactFields";
import OriginFields from "../OriginFields";
import PasswordInput from "../PasswordInput";
import PlaceFields from "../PlaceFields";
import { Button, Field, Notice, SectionTitle } from "../ui";

const EMPTY = { fullName: "", email: "", phone: "", password: "", businessName: "", state: "", localGovernment: "", address: "", stateOfOrigin: "", lgaOfOrigin: "", hometown: "", village: "", landmark: "", whatsapp: "", residentialAddress: "" };

// A distributor adding somebody to sell for them. Unlike a customer, the rep
// gets a real account that works straight away.
export default function RegisterSalesRep() {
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
    const rep = { ...form, email: form.email.trim(), phone: localPhone(form.phone) };
    try {
      await registerSalesRepForDistributor(rep);
      setSaved({ name: rep.fullName, email: rep.email, phone: rep.phone });
      setForm((f) => ({ ...EMPTY, state: f.state, localGovernment: f.localGovernment }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't register this sales rep. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const tell = saved && whatsappLink(saved.phone, `Hello ${saved.name.split(/\s+/)[0]}, your Lumine sales rep account is ready. Sign in at ${shareUrl}/login with ${saved.email}. I'll give you the password. You can change it on the sign-in page under "Forgot password".`);

  return (
    <section className="max-w-2xl">
      <SectionTitle title="Register a sales rep">
        They get their own account under you and can sign in straight away. Give them the password you set here.
      </SectionTitle>
      {saved && (
        <Notice tone="success" role="status" className="mb-4" title={`${saved.name} can sign in now`} action={tell && <Button size="sm" variant="outline" icon="whatsapp-logo" href={tell} target="_blank" rel="noreferrer">Tell them on WhatsApp</Button>}>
          They sign in with {saved.email} and the password you set.
        </Notice>
      )}
      <form onSubmit={submit} className="panel p-5 sm:p-6 grid sm:grid-cols-2 gap-x-4 gap-y-5">
        <Field label="Full name">{(p) => <input {...p} required value={form.fullName} onChange={set("fullName")} className="input" autoComplete="off" />}</Field>
        <Field label="Phone number" error={phoneError}>
          {(p) => <input {...p} required type="tel" inputMode="tel" placeholder="0801 234 5678" value={form.phone} onChange={(e) => { set("phone")(e); setPhoneError(null); }} className="input tnum" autoComplete="off" />}
        </Field>
        <Field label="Email">{(p) => <input {...p} required type="email" value={form.email} onChange={set("email")} className="input" autoComplete="off" />}</Field>
        <Field label="Password to start with" hint="At least 8 characters.">
          {(p) => <PasswordInput {...p} required minLength={8} value={form.password} onChange={set("password")} autoComplete="new-password" />}
        </Field>
        <ContactFields form={form} setForm={setForm} />
        <h3 className="font-bold text-lg mt-2 sm:col-span-2">State of origin</h3>
        <OriginFields form={form} setForm={setForm} className="contents" />
        <h3 className="font-bold text-lg mt-2 sm:col-span-2">Where they work</h3>
        <PlaceFields state={form.state} localGovernment={form.localGovernment} onChange={(place) => setForm((f) => ({ ...f, ...place }))} className="contents" />
        <Field label="Business name" optional className="sm:col-span-2">{(p) => <input {...p} value={form.businessName} onChange={set("businessName")} className="input" autoComplete="off" />}</Field>
        <Field label="Business address" optional className="sm:col-span-2">
          {(p) => <textarea {...p} rows={2} value={form.address} onChange={set("address")} className="input !min-h-[84px]" />}
        </Field>
        {error && <Notice tone="danger" className="sm:col-span-2">{error}</Notice>}
        <div className="sm:col-span-2"><Button type="submit" loading={busy} className="w-full sm:w-auto">Register sales rep</Button></div>
      </form>
    </section>
  );
}
