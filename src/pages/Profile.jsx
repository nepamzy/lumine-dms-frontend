import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { changePassword, updateProfile } from "../api/auth";
import OwnerRevenueSharePanel from "../components/OwnerRevenueSharePanel";
import PasswordInput from "../components/PasswordInput";
import PlaceFields from "../components/PlaceFields";
import Seo from "../components/Seo";
import { Button, Field, Icon, Notice, useToast } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { CUSTOMER_TYPES } from "../data/customerTypes";
import { apiErrorMessage } from "../utils/apiError";
import { isSalesRep } from "../utils/orderRules";
import { localPhone, phoneProblem } from "../utils/phone";

const kindOf = (user) =>
  user.role === "admin" ? "Admin account" : user.role === "customer" ? "Customer account" : isSalesRep(user) ? "Sales rep account" : "Distributor account";

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [leaving, setLeaving] = useState(false);
  if (!user) return null;

  const signOut = async () => {
    setLeaving(true);
    try {
      await logout();
      navigate("/");
    } catch {
      toast("Couldn't sign you out. Check your connection and try again.", { tone: "error" });
      setLeaving(false);
    }
  };

  return (
    <div className="max-w-page mx-auto px-5 sm:px-6 py-8 sm:py-12">
      <Seo title="Your account" path="/profile" />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12">
        <div className="lg:sticky lg:top-[104px] lg:self-start">
          <h1 className="text-[2.1rem] sm:text-5xl leading-[1.02] break-words">{user.full_name}</h1>
          <p className="mt-3 text-navy-900/80">{kindOf(user)}</p>
          <ul className="mt-4 flex flex-col gap-2 text-[15px]">
            <li className="flex items-center gap-2.5"><Icon name="phone" size={20} className="text-navy-700" /> <span className="tnum">{user.phone}</span></li>
            {user.email && <li className="flex items-center gap-2.5 min-w-0"><Icon name="envelope-simple" size={20} className="text-navy-700" /> <span className="break-all">{user.email}</span></li>}
          </ul>
          <Button variant="outline" size="sm" icon="sign-out" className="mt-5 !min-h-[44px]" loading={leaving} onClick={signOut}>Sign out</Button>
        </div>

        <div className="mt-8 lg:mt-0 flex flex-col gap-6">
          <Details key={user.id} />
          {user.is_owner && <OwnerRevenueSharePanel />}
          <ChangePassword />
        </div>
      </div>
    </div>
  );
}

function Details() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const isCustomer = user.role === "customer";
  const [form, setForm] = useState({
    fullName: user.full_name || "",
    phone: user.phone || "",
    state: user.state || "",
    localGovernment: user.local_government || "",
    businessName: (isCustomer ? user.customer_business_name : user.distributor_business_name) || "",
    customerType: user.customer_type || "other",
    deliveryAddress: user.delivery_address || "",
    address: user.address || "",
  });
  const [phoneError, setPhoneError] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setError(null);
    // People sign in with this number, so leave it exactly as it was unless
    // they really changed it.
    const newPhone = form.phone.trim() !== (user.phone || "").trim();
    const problem = newPhone ? phoneProblem(form.phone) : null;
    setPhoneError(problem);
    if (problem) return;

    const changes = { fullName: form.fullName.trim(), state: form.state, localGovernment: form.localGovernment };
    if (newPhone) changes.phone = localPhone(form.phone);
    if (isCustomer) Object.assign(changes, { businessName: form.businessName.trim(), customerType: form.customerType, deliveryAddress: form.deliveryAddress.trim() });
    if (user.role === "distributor") Object.assign(changes, { businessName: form.businessName.trim(), address: form.address.trim() });

    setBusy(true);
    try {
      await updateProfile(changes);
      await refreshUser();
      toast("Your details are saved");
    } catch (err) {
      setError(err.response?.status === 409 ? "Another account already uses that phone number." : apiErrorMessage(err, "Couldn't save your details."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="panel p-5 sm:p-7">
      <h2 className="text-2xl">Your details</h2>
      <div className="mt-5 grid sm:grid-cols-2 gap-x-4 gap-y-5">
        <Field label="Full name">
          {(p) => <input {...p} required value={form.fullName} onChange={set("fullName")} className="input" autoComplete="name" />}
        </Field>
        <Field label="Phone number" error={phoneError}>
          {(p) => <input {...p} required type="tel" value={form.phone} onChange={(e) => { set("phone")(e); setPhoneError(null); }} className="input" autoComplete="tel" />}
        </Field>
        {user.role !== "admin" && (
          <Field label="Business name" optional={isSalesRep(user)} className={isCustomer ? "" : "sm:col-span-2"}>
            {(p) => <input {...p} required={!isSalesRep(user)} value={form.businessName} onChange={set("businessName")} className="input" autoComplete="organization" />}
          </Field>
        )}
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
          required={false}
          state={form.state}
          localGovernment={form.localGovernment}
          onChange={(place) => setForm((f) => ({ ...f, ...place }))}
        />
        {isCustomer && (
          <Field label="Delivery address" className="sm:col-span-2" hint="This is where we bring your orders. Add a landmark if it helps.">
            {(p) => <textarea {...p} required rows={2} value={form.deliveryAddress} onChange={set("deliveryAddress")} className="input !min-h-[88px]" autoComplete="street-address" />}
          </Field>
        )}
        {user.role === "distributor" && (
          <Field label="Address" className="sm:col-span-2">
            {(p) => <textarea {...p} rows={2} value={form.address} onChange={set("address")} className="input !min-h-[88px]" autoComplete="street-address" />}
          </Field>
        )}
      </div>
      {error && <Notice tone="danger" className="mt-5">{error}</Notice>}
      <Button type="submit" className="mt-6" loading={busy}>Save details</Button>
    </form>
  );
}

function ChangePassword() {
  const toast = useToast();
  const [form, setForm] = useState({ current: "", next: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await changePassword(form.current, form.next);
      setForm({ current: "", next: "" });
      toast("Your password is changed");
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't change your password."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="panel p-5 sm:p-7">
      <h2 className="text-2xl">Change your password</h2>
      <div className="mt-5 grid sm:grid-cols-2 gap-x-4 gap-y-5">
        <Field label="Password you use now">
          {(p) => <PasswordInput {...p} required value={form.current} onChange={(e) => setForm((f) => ({ ...f, current: e.target.value }))} autoComplete="current-password" />}
        </Field>
        <Field label="New password" hint="At least 8 characters.">
          {(p) => <PasswordInput {...p} required minLength={8} value={form.next} onChange={(e) => setForm((f) => ({ ...f, next: e.target.value }))} autoComplete="new-password" />}
        </Field>
      </div>
      {error && <Notice tone="danger" className="mt-5">{error}</Notice>}
      <Button type="submit" variant="navy" className="mt-6" loading={busy}>Change password</Button>
    </form>
  );
}
