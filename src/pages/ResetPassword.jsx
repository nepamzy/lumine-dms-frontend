import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { afterSignIn } from "../utils/afterSignIn";
import { apiErrorMessage } from "../utils/apiError";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import Seo from "../components/Seo";
import { Button, Field, Notice, useToast } from "../components/ui";

export default function ResetPassword() {
  const navigate = useNavigate();
  const toast = useToast();
  const { completePasswordReset } = useAuth();
  const resetToken = useLocation().state?.resetToken;
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const seo = <Seo title="Reset Password" description="Choose a new password for your account." path="/reset-password" />;

  if (!resetToken) {
    return (
      <AuthShell title="Start again">
        {seo}
        <p className="mt-3 text-navy-900/80">This page only works right after you enter your code. Ask for a new code to carry on.</p>
        <Button to="/forgot-password" size="lg" className="mt-7">Get a new code</Button>
      </AuthShell>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password !== again) {
      setMismatch(true);
      return;
    }
    setBusy(true);
    try {
      const signedIn = await completePasswordReset(resetToken, password);
      toast("New password saved. You're signed in.");
      navigate(afterSignIn(signedIn), { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save your new password. Try asking for a new code."));
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Choose a new password">
      {seo}
      <p className="mt-3 text-navy-900/80">You'll be signed in as soon as it's saved.</p>
      <form onSubmit={submit} className="mt-7 flex flex-col gap-5">
        <Field label="New password" hint="At least 8 characters.">
          {(p) => <PasswordInput {...p} required minLength={8} value={password} onChange={(e) => { setPassword(e.target.value); setMismatch(false); }} autoComplete="new-password" />}
        </Field>
        <Field label="Type it again" error={mismatch ? "The two passwords aren't the same." : null}>
          {(p) => <PasswordInput {...p} required minLength={8} value={again} onChange={(e) => { setAgain(e.target.value); setMismatch(false); }} autoComplete="new-password" />}
        </Field>
        {error && <Notice tone="danger">{error}</Notice>}
        <Button type="submit" size="lg" full loading={busy}>Save and sign in</Button>
      </form>
    </AuthShell>
  );
}
