import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { updateProfile } from "../api/auth";
import { snooze, snoozed, usePopupTurn } from "../hooks/usePopupTurn";
import { apiErrorMessage } from "../utils/apiError";
import { Button, Field, Modal } from "./ui";

// For accounts with no street address yet. Can be skipped until tomorrow.
export default function AddressPromptPopup() {
  const { user, refreshUser } = useAuth();
  const [closed, setClosed] = useState(() => snoozed("address"));
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const show = usePopupTurn("address", 2, user?.needsAddressPrompt && !closed);
  if (!show) return null;

  const skip = () => {
    snooze("address");
    setClosed(true);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!address.trim()) {
      setError("Type your address, or choose Not now.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateProfile({ address: address.trim() });
      await refreshUser();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save your address. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal size="sm" title="What's your address?" onClose={skip}>
      <form onSubmit={save}>
        <p className="text-[15px] text-navy-900/80 mb-4">Your account doesn't have one yet. It lets Lumine and your customers find you.</p>
        <Field label="Street address" error={error}>
          {(p) => <textarea {...p} data-autofocus rows={3} value={address} onChange={(e) => { setAddress(e.target.value); setError(null); }} autoComplete="street-address" className="input !min-h-[96px]" />}
        </Field>
        <div className="flex gap-2.5 mt-5">
          <Button variant="outline" className="flex-1" onClick={skip}>Not now</Button>
          <Button type="submit" className="flex-1" loading={busy}>Save address</Button>
        </div>
      </form>
    </Modal>
  );
}
