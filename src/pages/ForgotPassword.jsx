import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { forgotPassword } from "../api/auth";
import { apiErrorMessage } from "../utils/apiError";
import AuthShell from "../components/AuthShell";
import Seo from "../components/Seo";
import { Button, Field, Notice } from "../components/ui";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState(state?.email || "");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const id = email.trim();
    const contact = id.includes("@") ? id.toLowerCase() : id;
    try {
      await forgotPassword(contact);
      navigate("/verify-reset-code", { state: { email: contact } });
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't send the code. Please try again."));
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Forgot your password?">
      <Seo title="Forgot Password" description="Reset your Lumine account password." path="/forgot-password" />
      <p className="mt-3 text-navy-900/80">Give us the email or phone number you signed up with. We'll email you a 6-digit code.</p>
      <form onSubmit={submit} className="mt-7 flex flex-col gap-5">
        <Field label="Email or phone number">
          {(p) => <input {...p} type="text" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck="false" />}
        </Field>
        {error && <Notice tone="danger">{error}</Notice>}
        <Button type="submit" size="lg" full loading={busy}>Send me a code</Button>
      </form>
      <p className="mt-5 text-[15px] text-navy-900/75">
        No email on your account? Call <a href="tel:+2347031102978" className="link whitespace-nowrap">+234 703 110 2978</a> and we'll give you a code.
      </p>
      <p className="mt-6 text-center text-[15px]">Remembered it? <Link to="/login" className="link">Sign in</Link></p>
    </AuthShell>
  );
}
