import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CUSTOMER_TYPES } from "../data/customerTypes";
import { afterSignIn } from "../utils/afterSignIn";
import { apiErrorMessage } from "../utils/apiError";
import { localPhone, phoneProblem } from "../utils/phone";
import Agreement from "../components/Agreement";
import ContactFields from "../components/ContactFields";
import OriginFields from "../components/OriginFields";
import SignaturePad from "../components/SignaturePad";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import PlaceFields from "../components/PlaceFields";
import Seo from "../components/Seo";
import { Button, Field, Notice, Segmented, useToast } from "../components/ui";

const KINDS = {
  customer: {
    label: "Customer",
    text: "Order yoghurt for your shop, restaurant, hotel or home. You can order as soon as you've signed up.",
  },
  sales_rep: {
    label: "Sales rep",
    text: "Bring in customers and order for them. Lumine checks and approves your account before you can sign in.",
  },
  distributor: {
    label: "Distributor",
    text: "Buy at lower prices on bigger orders and resell in your area. Lumine checks and approves your account before you can sign in.",
  },
};

const EMPTY = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  state: "",
  localGovernment: "",
  businessName: "",
  customerType: "retailer",
  deliveryAddress: "",
  address: "",
  stateOfOrigin: "",
  lgaOfOrigin: "",
  hometown: "",
  village: "",
  landmark: "",
  whatsapp: "",
  residentialAddress: "",
};

export default function Register() {
  const [params] = useSearchParams();
  const asked = params.get("role");
  // The distributor's or rep's code from their link (?ref=CODE), so the new
  // customer is connected to them from the start.
  const referralCode = params.get("ref") || null;
  const { user, register, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { state: nav } = useLocation();

  const [kind, setKind] = useState(KINDS[asked] ? asked : "customer");
  const [form, setForm] = useState(EMPTY);
  const [phoneError, setPhoneError] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false); // sent, now needs approval
  const [signature, setSignature] = useState("");

  const isCustomer = kind === "customer";
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // Location isn't asked for here: some in-app browsers (WhatsApp, Instagram)
  // answer that question by leaving the page, which lost sign-ups. It's asked
  // later, once they're in (LocationConsentGate).
  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    const problem = phoneProblem(form.phone);
    setPhoneError(problem);
    if (problem) {
      e.currentTarget.elements.phone?.focus();
      return;
    }
    if (kind === "distributor" && !signature) {
      setError("Sign the agreement in the signature box to send your application.");
      return;
    }
    setBusy(true);
    const phone = localPhone(form.phone);
    const email = form.email.trim().toLowerCase();
    try {
      await register({
        ...form,
        phone,
        email,
        role: isCustomer ? "customer" : "distributor",
        distributorType: isCustomer ? undefined : kind,
        referralCode,
        signature: kind === "distributor" ? signature : undefined,
      });
    } catch (err) {
      setError(
        // The server's own words for this one are "A record with this value already exists".
        err.response?.status === 409 && !/email/i.test(err.response.data?.message || "")
          ? "That phone number already has an account. Sign in instead, or reset your password if you've forgotten it."
          : apiErrorMessage(err, "Something went wrong opening your account. Please try again.")
      );
      setBusy(false);
      return;
    }

    if (!isCustomer) {
      setWaiting(true);
      window.scrollTo(0, 0);
      return;
    }
    // Customers can start straight away, so don't make them type it all again.
    if (!user) {
      try {
        const signedIn = await login(email || phone, form.password);
        toast(`Welcome to Lumine, ${form.fullName.trim().split(/\s+/)[0]}`);
        navigate(afterSignIn(signedIn, nav?.from), { replace: true });
        return;
      } catch {
        // the account exists; they can sign in by hand
      }
    }
    toast("Your account is open. You can sign in now.");
    navigate("/login", { state: { from: nav?.from, email: email || phone } });
  };

  const seo = (
    <Seo title="Register" description="Create a Lumine account as a customer, distributor, or sales rep." path="/register" />
  );

  if (waiting) {
    return (
      <AuthShell title="We've got your details">
        {seo}
        <p className="mt-3 text-lg text-navy-900/80">
          Lumine now checks and approves your {kind === "distributor" ? "distributor" : "sales rep"} account. Once that's done, sign in with the email or phone number you just gave us.
        </p>
        <p className="mt-4 text-navy-900/80">
          Want to know where it's up to? Call <a className="link whitespace-nowrap" href="tel:+2347031102978">+234 703 110 2978</a>.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button to="/catalog">Look around the shop</Button>
          <Button to="/login" variant="outline">Sign in</Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Open an account" wide>
      {seo}
      {referralCode && (
        <Notice tone="success" icon="handshake" className="mt-5">
          You were invited by someone who works with Lumine. We'll connect your account to them.
        </Notice>
      )}

      <Segmented
        label="Kind of account"
        className="w-full mt-6"
        value={kind}
        onChange={setKind}
        options={Object.entries(KINDS).map(([value, k]) => ({ value, label: k.label }))}
      />
      <p className="mt-3 text-navy-900/80" aria-live="polite">{KINDS[kind].text}</p>

      <form onSubmit={submit} className="mt-7">
        <h2 className="text-2xl">About you</h2>
        <div className="mt-4 grid sm:grid-cols-2 gap-x-4 gap-y-5">
          <Field label="Full name" className="sm:col-span-2">
            {(p) => <input {...p} required value={form.fullName} onChange={set("fullName")} className="input" autoComplete="name" />}
          </Field>
          <Field label="Phone number" error={phoneError}>
            {(p) => (
              <input
                {...p}
                required
                name="phone"
                type="tel"
                value={form.phone}
                onChange={(e) => { set("phone")(e); setPhoneError(null); }}
                className="input"
                placeholder="08012345678"
                autoComplete="tel"
              />
            )}
          </Field>
          <Field label="Email" optional={isCustomer}>
            {(p) => <input {...p} type="email" required={!isCustomer} value={form.email} onChange={set("email")} className="input" autoComplete="email" />}
          </Field>
          {!isCustomer && <ContactFields form={form} setForm={setForm} />}
          <Field label="Password" hint="At least 8 characters." className="sm:col-span-2">
            {(p) => <PasswordInput {...p} required minLength={8} value={form.password} onChange={set("password")} autoComplete="new-password" />}
          </Field>
        </div>

        {!isCustomer && (
          <>
            <h2 className="text-2xl mt-10">State of origin</h2>
            <OriginFields form={form} setForm={setForm} className="mt-4 grid sm:grid-cols-2 gap-x-4 gap-y-5" />
          </>
        )}

        <h2 className="text-2xl mt-10">{isCustomer ? "Your business" : "Where you work"}</h2>
        <div className="mt-4 grid sm:grid-cols-2 gap-x-4 gap-y-5">
          <Field
            label="Business name"
            optional={kind === "sales_rep"}
            hint={isCustomer ? "Buying for yourself? Use your own name." : undefined}
            className={isCustomer ? "" : "sm:col-span-2"}
          >
            {(p) => <input {...p} required={kind !== "sales_rep"} value={form.businessName} onChange={set("businessName")} className="input" autoComplete="organization" />}
          </Field>
          {isCustomer && (
            <Field label="Kind of business">
              {(p) => (
                <select {...p} value={form.customerType} onChange={set("customerType")} className="input">
                  {CUSTOMER_TYPES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              )}
            </Field>
          )}
          <PlaceFields
            className="sm:col-span-2 grid sm:grid-cols-2 gap-x-4 gap-y-5"
            state={form.state}
            localGovernment={form.localGovernment}
            onChange={(place) => setForm((f) => ({ ...f, ...place }))}
          />
          <Field label={isCustomer ? "Delivery address" : "Business address"} hint={isCustomer ? "Where should we bring your yoghurt? Add a landmark if it helps." : undefined} className="sm:col-span-2">
            {(p) => (
              <textarea
                {...p}
                required
                rows={2}
                value={isCustomer ? form.deliveryAddress : form.address}
                onChange={set(isCustomer ? "deliveryAddress" : "address")}
                className="input !min-h-[88px]"
                autoComplete="street-address"
              />
            )}
          </Field>
        </div>

        {kind === "distributor" && (
          <section className="mt-10">
            <h2 className="text-2xl">Distribution agreement</h2>
            <p className="mt-2 mb-4 text-navy-900/80">Read it, then sign below. We email you a copy once your account is approved and the company has signed.</p>
            <Agreement business={form.businessName} address={form.address} state={form.state} localGovernment={form.localGovernment} />
            <h3 className="font-bold mt-5 mb-2">Your signature</h3>
            <SignaturePad onChange={(value) => { setSignature(value); setError(null); }} />
          </section>
        )}

        {error && <Notice tone="danger" className="mt-6">{error}</Notice>}
        <Button type="submit" size="lg" full loading={busy} className="mt-7">
          {isCustomer ? "Open my account" : "Send for approval"}
        </Button>
      </form>

      <p className="mt-6 text-center text-[15px]">
        Already have an account? <Link to="/login" state={{ from: nav?.from }} className="link">Sign in</Link>
      </p>
    </AuthShell>
  );
}
