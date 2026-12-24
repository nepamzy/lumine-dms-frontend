import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { updateLocation } from "../api/auth";
import { snooze, snoozed, usePopupTurn } from "../hooks/usePopupTurn";
import { Button, Icon, Modal } from "./ui";

// Asks customers, sales reps and distributors for their location once it's
// missing from the account. Optional: skipping it changes nothing, and it isn't
// asked again until tomorrow.
export default function LocationConsentGate() {
  const { user, refreshUser } = useAuth();
  const [closed, setClosed] = useState(() => snoozed("location"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const show = usePopupTurn("location", 3, user && user.role !== "admin" && user.needsLocationConsent && !closed);
  if (!show) return null;

  const skip = () => {
    snooze("location");
    setClosed(true);
  };

  const share = () => {
    setError(null);
    if (!navigator.geolocation) {
      setError("This browser can't share a location. Try another browser or phone.");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await updateLocation(pos.coords.latitude, pos.coords.longitude);
          await refreshUser();
        } catch {
          setError("Couldn't save your location. Please try again.");
        } finally {
          setBusy(false);
        }
      },
      (e) => {
        setError(
          e.code === 1
            ? "Location is blocked for this site. Tap the lock icon next to the web address, find Location, set it to Allow, then try again."
            : e.code === 3
              ? "Getting your location took too long. Check your connection and try again."
              : "Couldn't get your location just now. Please try again."
        );
        setBusy(false);
      },
      { timeout: 8000 }
    );
  };

  return (
    <Modal
      size="sm"
      title="Share your location?"
      onClose={skip}
      footer={
        <div className="flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={skip}>Not now</Button>
          <Button className="flex-1" icon="crosshair" loading={busy} onClick={share}>Share it</Button>
        </div>
      }
    >
      <div className="flex gap-4">
        <span className="w-12 h-12 rounded-full bg-frost-100 text-navy-700 inline-flex items-center justify-center shrink-0"><Icon name="map-pin" size={26} /></span>
        <p className="text-[15px] text-navy-900/80">
          {user.role === "customer"
            ? "It helps us find you on delivery day and get a nearby sales rep to you."
            : "It helps us send you customers and deliveries that are close to you."}{" "}
          It's optional.
        </p>
      </div>
      {error && <p role="alert" className="mt-4 text-[15px] font-semibold text-status-danger">{error}</p>}
    </Modal>
  );
}
