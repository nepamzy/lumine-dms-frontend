import { useEffect, useState } from "react";
import { getMyAgreement, signMyAgreement } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../utils/apiError";
import Agreement from "./Agreement";
import SignaturePad from "./SignaturePad";
import { Button, Field, Notice } from "./ui";

// The first thing an approved distributor sees after signing in, until they've
// signed the distribution agreement. Mrs. Agu gets the same for the company's
// line, and may leave it for later.
export default function AgreementGate() {
  const { user, logout } = useAuth();
  const [todo, setTodo] = useState(null);
  const [form, setForm] = useState({ businessName: "", address: "" });
  const [signature, setSignature] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const who = user && (user.role === "distributor" || user.role === "admin") ? user.id : null;
  useEffect(() => {
    setTodo(null);
    if (!who) return undefined;
    let gone = false;
    getMyAgreement()
      .then((d) => {
        if (gone || !d.mustSign) return;
        setForm({ businessName: d.businessName || "", address: d.address || "" });
        setTodo(d);
      })
      .catch(() => {}); // asked again next time the site opens
    return () => { gone = true; };
  }, [who]);

  const open = !!todo;
  useEffect(() => {
    if (!open) return undefined;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = before; };
  }, [open]);

  if (!todo) return null;
  const company = todo.mustSign === "company";

  const submit = async (e) => {
    e.preventDefault();
    if (!signature) return setError("Sign inside the signature box first.");
    setBusy(true);
    setError(null);
    try {
      await signMyAgreement({ signature, ...(company ? {} : form) });
      setTodo(null);
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save your signature. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="sign-title" className="fixed inset-0 z-[120] overflow-y-auto bg-frost-50">
      <form onSubmit={submit} className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <h2 id="sign-title" className="text-3xl">{company ? "Sign for the company" : "Sign your distribution agreement"}</h2>
        <p className="mt-2 mb-5 text-navy-900/80">
          {company
            ? "Sign once. Your signature is saved and put on every distributor's agreement."
            : "Read it and sign to carry on. We email you a copy signed by you and the company."}
        </p>
        {!company && (
          <>
            <div className="grid gap-y-4 mb-5">
              <Field label="Business name">{(p) => <input {...p} required value={form.businessName} onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))} className="input" />}</Field>
              <Field label="Business address">{(p) => <textarea {...p} required rows={2} value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className="input !min-h-[72px]" />}</Field>
            </div>
            <Agreement business={form.businessName} address={form.address} state={todo.state} localGovernment={todo.localGovernment} batch={todo.batch} />
          </>
        )}
        <h3 className="font-bold mt-5 mb-2">{company ? "Mrs. Christiana Agu's signature" : "Your signature"}</h3>
        <SignaturePad onChange={(value) => { setSignature(value); setError(null); }} />
        {error && <Notice tone="danger" className="mt-4">{error}</Notice>}
        <Button type="submit" loading={busy} full className="mt-5">{company ? "Save my signature" : "Sign the agreement"}</Button>
        <div className="mt-3 text-center">
          <button type="button" onClick={company ? () => setTodo(null) : logout} className="link text-[15px] min-h-[44px]">{company ? "Do this later" : "Sign out"}</button>
        </div>
      </form>
    </div>
  );
}
