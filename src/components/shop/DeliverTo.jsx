import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { updateProfile } from "../../api/auth";
import { apiErrorMessage } from "../../utils/apiError";
import PlaceFields from "../PlaceFields";
import { Button, Field, Icon, Modal, useToast } from "../ui";

// Shows where an order will go before it's placed, and lets the buyer correct
// it on the spot. It's the address on their account, so it's kept for next time.
export default function DeliverTo() {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const isCustomer = user.role === "customer";
  const address = isCustomer ? user.delivery_address : user.address;
  const place = [user.local_government, user.state].filter(Boolean).join(", ");

  return (
    <section aria-label="Where it's going" className={`panel p-4 sm:p-5 flex items-start gap-3.5 ${address ? "" : "!border-gold-500 !bg-gold-100"}`}>
      <Icon name="map-pin" size={24} className="mt-0.5 text-navy-700" />
      <div className="flex-1 min-w-0">
        <p className="font-bold">{address ? "Delivering to" : "Where should we bring it?"}</p>
        <p className="text-[15px] text-navy-900/80 break-words">
          {address ? <>{address}{place && <span className="block">{place}</span>}</> : "Your account has no street address yet. Add one so the driver can find you."}
        </p>
      </div>
      <Button size="sm" variant="outline" onClick={() => setEditing(true)}>{address ? "Change" : "Add it"}</Button>
      {editing && <EditAddress user={user} isCustomer={isCustomer} current={address} onClose={() => setEditing(false)} />}
    </section>
  );
}

function EditAddress({ user, isCustomer, current, onClose }) {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const [address, setAddress] = useState(current || "");
  const [place, setPlace] = useState({ state: user.state || "", localGovernment: user.local_government || "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    if (!address.trim()) {
      setError("Type the street address.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateProfile({ [isCustomer ? "deliveryAddress" : "address"]: address.trim(), ...place });
      await refreshUser();
      toast("Delivery address saved");
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save the address. Please try again."));
      setBusy(false);
    }
  };

  return (
    <Modal title="Where should we bring it?" onClose={onClose} dismissible={!busy}>
      <form onSubmit={save} className="flex flex-col gap-5">
        <Field label="Street address" hint="Add a landmark if it helps the driver." error={error}>
          {(p) => <textarea {...p} data-autofocus rows={2} value={address} onChange={(e) => { setAddress(e.target.value); setError(null); }} autoComplete="street-address" className="input !min-h-[88px]" />}
        </Field>
        <PlaceFields {...place} onChange={setPlace} />
        <p className="text-sm text-navy-900/70">This also becomes the address on your account.</p>
        <div className="flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={busy}>Go back</Button>
          <Button type="submit" className="flex-1" loading={busy}>Save address</Button>
        </div>
      </form>
    </Modal>
  );
}
