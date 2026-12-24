import { useState } from "react";
import { markDelivered, markFailed, updateGps } from "../../api/deliveries";
import { apiErrorMessage } from "../../utils/apiError";
import { Badge, Button, ConfirmModal, EmptyState, Field, SectionTitle, useToast } from "../ui";
import Money from "../Money";
import Loaded from "./Loaded";

const STATUS = {
  assigned: { tone: "neutral", label: "To deliver" },
  in_transit: { tone: "info", label: "On the way" },
  delivered: { tone: "success", label: "Delivered" },
  failed: { tone: "danger", label: "Not delivered" },
};

// The deliveries this rep has to make today.
export default function TodaysRoute({ route }) {
  return (
    <section>
      <SectionTitle title="Today's route">The deliveries you have to make.</SectionTitle>
      <Loaded from={route} rowClass="h-44" empty={<EmptyState icon="truck" title="No deliveries for you right now">When a delivery is given to you, its address shows here.</EmptyState>}>
        {(rows) => <ul className="flex flex-col gap-3">{rows.map((d) => <Delivery key={d.id} delivery={d} onChanged={route.reload} />)}</ul>}
      </Loaded>
    </section>
  );
}

function Delivery({ delivery: d, onChanged }) {
  const toast = useToast();
  const [asking, setAsking] = useState(null); // "delivered" | "failed"
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const status = STATUS[d.gps_status] || STATUS.assigned;
  const open = d.gps_status !== "delivered" && d.gps_status !== "failed";

  const share = () => {
    if (!navigator.geolocation) return toast("This phone can't share its location.", { tone: "error" });
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await updateGps(d.order_id, pos.coords.latitude, pos.coords.longitude);
          toast("Your location was updated");
        } catch (err) {
          toast(apiErrorMessage(err, "Couldn't update your location."), { tone: "error" });
        }
        setBusy(false);
      },
      () => {
        toast("Allow location for this site in your browser, then try again.", { tone: "error" });
        setBusy(false);
      }
    );
  };

  const finish = async () => {
    setBusy(true);
    setError(null);
    try {
      if (asking === "delivered") await markDelivered(d.order_id);
      else await markFailed(d.order_id, reason);
      toast(asking === "delivered" ? "Marked as delivered" : "Marked as not delivered");
      setAsking(null);
      onChanged();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save that. Please try again."));
    }
    setBusy(false);
  };

  return (
    <li className="panel p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-bold tnum">{d.order_number}</p>
          <p className="price text-xl"><Money value={d.total_amount} /></p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <p className="mt-2 text-navy-900/85">{d.delivery_address || "No address on this order. Check with the customer."}</p>
      {d.delivery_address && (
        <a className="link text-[15px] inline-block mt-1" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.delivery_address)}`}>Open in Maps</a>
      )}
      {open && (
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Button icon="check" onClick={() => setAsking("delivered")}>Delivered</Button>
          <Button variant="outline" icon="gps" loading={busy && !asking} onClick={share}>Update my location</Button>
          <Button variant="ghost" className="!text-status-danger" onClick={() => setAsking("failed")}>Couldn't deliver</Button>
        </div>
      )}
      {asking && (
        <ConfirmModal
          title={asking === "delivered" ? "Mark as delivered?" : "Couldn't deliver this one?"}
          confirmLabel={asking === "delivered" ? "Yes, delivered" : "Save"}
          danger={asking === "failed"}
          busy={busy}
          error={error}
          onConfirm={finish}
          onClose={() => setAsking(null)}
        >
          {asking === "delivered" ? (
            <>Confirm that {d.order_number} has been handed over.</>
          ) : (
            <Field label="What happened?" optional>
              {(p) => <input {...p} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Shop was closed" className="input" />}
            </Field>
          )}
        </ConfirmModal>
      )}
    </li>
  );
}
