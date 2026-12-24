import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { afterSignIn } from "../utils/afterSignIn";
import { apiErrorMessage } from "../utils/apiError";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import Seo from "../components/Seo";
import { Button, Field, Notice } from "../components/ui";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const from = state?.from;
  const [email, setEmail] = useState(state?.email || "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const signedIn = await login(email, password);
      navigate(afterSignIn(signedIn, from), { replace: Boolean(from) });
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't sign you in. Check your details and try again."));
      setBusy(false);
    }
  };

  if (user && !busy) return <Navigate to={afterSignIn(user, from)} replace />;

  return (
    <AuthShell title="Welcome back">
      <Seo title="Login" description="Sign in to your Lumine account." path="/login" />
      <p className="mt-3 text-navy-900/80">
        {from?.startsWith("/checkout")
          ? "Sign in to finish your order. Your cart is safe."
          : from?.startsWith("/orders/")
            ? "Sign in to see that order."
            : "Sign in to order, pay and follow your deliveries."}
      </p>

      <form onSubmit={submit} className="mt-7 flex flex-col gap-5">
        <Field label="Email or phone number">
          {(p) => (
            <input
              {...p}
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
            />
          )}
        </Field>
        <Field label="Password">
          {(p) => <PasswordInput {...p} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />}
        </Field>
        {error && <Notice tone="danger">{error}</Notice>}
        <Button type="submit" size="lg" full loading={busy}>Sign in</Button>
        <Link to="/forgot-password" state={{ email }} className="link self-center py-2.5">I forgot my password</Link>
      </form>

      <div className="mt-8 pt-6 border-t border-frost-200 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px]">New to Lumine?</p>
        <Button to="/register" state={{ from }} variant="outline">Open an account</Button>
      </div>
    </AuthShell>
  );
}
