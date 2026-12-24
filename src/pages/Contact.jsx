import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { sendContactMessage } from "../api/contact";
import Seo from "../components/Seo";
import { Button, Field, Icon, Notice } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../utils/apiError";

const ADDRESS = "Eq, 15 Bida Road by Abeokuta Street, Kaduna North, Kaduna";
const WAYS = [
  { icon: "phone", label: "Call us", value: "+234 703 110 2978", href: "tel:+2347031102978" },
  { icon: "phone", label: "Or this line", value: "+234 806 077 4734", href: "tel:+2348060774734" },
  { icon: "envelope-simple", label: "Email", value: "bonchrissupport@gmail.com", href: "mailto:bonchrissupport@gmail.com" },
  { icon: "map-pin", label: "Visit", value: ADDRESS, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`, away: true },
];
const TOPICS = ["An order", "A payment", "A delivery", "Buying for my business", "Becoming a distributor or sales rep", "Something else"];

export default function Contact() {
  const { user } = useAuth();
  // Links from a bottle that's switched off arrive with ?stock=Full Cream 50cl,
  // and from an order that only Lumine can cancel with ?cancel=LUM-20261224-9401
  const params = useSearchParams()[0];
  const stock = params.get("stock");
  const cancel = params.get("cancel");
  const fresh = () => ({
    name: user?.full_name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    subject: stock ? `When will ${stock} be back?` : cancel ? `Please cancel ${cancel}` : "",
    message: stock ? `Please tell me when ${stock} is available again.` : cancel ? `Please cancel order ${cancel}. The reason is: ` : "",
  });
  const [form, setForm] = useState(fresh);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // The form is much taller than the "sent" note that replaces it, so bring
  // the note into view instead of leaving people looking at the footer.
  const done = useRef(null);
  useEffect(() => {
    if (sent) done.current?.scrollIntoView({ block: "center" });
  }, [sent]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await sendContactMessage(form);
      setSent(true);
    } catch (err) {
      setError(apiErrorMessage(err, "Your message didn't go through. Try again, or call or email us."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-page mx-auto px-5 sm:px-6 py-10 sm:py-14 lg:py-20">
      <Seo
        title="Contact"
        description="Get in touch with Lumine / Bonchris Industry Nig. Ltd — questions about orders, distribution, or partnerships."
        path="/contact"
      />
      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <div>
          <h1 className="text-[2.6rem] sm:text-6xl leading-[0.96]">Talk to us</h1>
          <p className="mt-4 text-lg text-navy-900/80 max-w-[26rem]">A question about an order, a delivery or selling Lumine? Call, write, or come and see us.</p>
          <ul className="mt-7 border-b border-frost-300">
            {WAYS.map((w) => (
              <li key={w.href} className="border-t border-frost-300">
                <a href={w.href} {...(w.away ? { target: "_blank", rel: "noreferrer" } : {})} className="group flex items-center gap-4 py-4">
                  <span className="w-12 h-12 rounded-full bg-white border border-frost-200 text-navy-700 inline-flex items-center justify-center shrink-0 group-hover:bg-gold-500 group-hover:border-gold-500 group-hover:text-navy-900 transition-colors">
                    <Icon name={w.icon} size={24} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm text-navy-900/75">{w.label}</span>
                    <span className="block text-lg font-bold leading-snug tnum break-words">{w.value}</span>
                    {w.away && <span className="block text-sm font-semibold text-navy-700">Open in Maps</span>}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 lg:mt-0">
          {sent ? (
            <div ref={done} className="panel p-6 sm:p-9 text-center" role="status">
              <span className="inline-flex w-16 h-16 rounded-full bg-status-success text-white items-center justify-center otp-pop-in"><Icon name="check" size={34} /></span>
              <h2 className="text-3xl mt-4">Message sent</h2>
              <p className="mt-2 text-navy-900/80 max-w-sm mx-auto">Thank you. We'll get back to you soon{form.email ? <> at <strong className="break-words">{form.email}</strong></> : ""}.</p>
              <Button variant="outline" className="mt-6" onClick={() => { setForm({ ...fresh(), subject: "", message: "" }); setSent(false); }}>Send another</Button>
            </div>
          ) : (
            <form onSubmit={submit} className="panel p-5 sm:p-8">
              <h2 className="text-2xl sm:text-3xl">Send a message</h2>
              <div className="mt-5 grid sm:grid-cols-2 gap-x-4 gap-y-5">
                <Field label="Your name">
                  {(p) => <input {...p} required value={form.name} onChange={set("name")} className="input" autoComplete="name" />}
                </Field>
                <Field label="Phone number" optional>
                  {(p) => <input {...p} type="tel" value={form.phone} onChange={set("phone")} className="input" autoComplete="tel" />}
                </Field>
                <Field label="Email" className="sm:col-span-2">
                  {(p) => <input {...p} required type="email" value={form.email} onChange={set("email")} className="input" autoComplete="email" />}
                </Field>
                <Field label="What is it about?" className="sm:col-span-2">
                  {(p) => (
                    <select {...p} required value={form.subject} onChange={set("subject")} className="input">
                      <option value="">Choose</option>
                      {form.subject && !TOPICS.includes(form.subject) && <option value={form.subject}>{form.subject}</option>}
                      {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  )}
                </Field>
                <Field label="Message" className="sm:col-span-2" hint={form.subject === "An order" || form.subject === "A payment" ? "Add your order number if you have it." : undefined}>
                  {(p) => <textarea {...p} required rows={5} value={form.message} onChange={set("message")} className="input" />}
                </Field>
              </div>
              {error && <Notice tone="danger" className="mt-5">{error}</Notice>}
              <Button type="submit" size="lg" className="mt-6 w-full sm:w-auto" icon="paper-plane-tilt" loading={busy}>Send message</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
