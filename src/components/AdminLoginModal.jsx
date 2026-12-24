import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../utils/apiError";
import PasswordInput from "./PasswordInput";
import { Button, Field, Modal } from "./ui";

// Opened only by the hidden tap on the home page. The account must really be an
// admin; anyone else is signed straight back out.
export default function AdminLoginModal({ onClose }) {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const signedIn = await login(email, password);
      if (signedIn.role !== "admin") {
        await logout();
        setError("This isn't an admin account.");
        setBusy(false);
        return;
      }
      navigate("/admin");
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't sign you in."));
      setBusy(false);
    }
  };

  return (
    <Modal size="sm" title="Admin sign in" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4" autoComplete="off">
        <Field label="Email">
          {(p) => <input {...p} data-autofocus required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" autoComplete="off" name="admin-login-email" />}
        </Field>
        <Field label="Password">
          {(p) => <PasswordInput {...p} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" name="admin-login-password" />}
        </Field>
        {error && <p role="alert" className="text-[15px] font-semibold text-status-danger">{error}</p>}
        <Button type="submit" variant="navy" full loading={busy}>Sign in</Button>
      </form>
    </Modal>
  );
}
