import { Icon } from "../ui";
import { dayShort, weekdayTime } from "../../utils/dates";
import { buyerRoleLabel } from "../../utils/roleLabels";
import { EDIT_WINDOW_HOURS } from "../../utils/orderRules";
import { awaitingHalf } from "../../utils/orderStage";

const STAGES = [
  { key: "placed", label: "Placed", icon: "receipt" },
  { key: "production", label: "In production", icon: "factory" },
  { key: "transport", label: "On the way", icon: "truck" },
  { key: "received", label: "Received", icon: "house" },
];

export const productionStartsAt = (order) => new Date(new Date(order.created_at).getTime() + EDIT_WINDOW_HOURS * 3_600_000);

function sentence(order, isBuyer) {
  const { stage } = order;
  if (stage.received.allDone) return "Everyone has confirmed that it arrived.";
  if (stage.received.buyer) return isBuyer ? "You've confirmed that it arrived." : `The ${buyerRoleLabel(order.buyerKind).toLowerCase()} has confirmed that it arrived.`;
  if (stage.transport) return isBuyer ? "On its way to you now." : "On its way to the buyer now.";
  if (stage.production) return "Being made and packed. Next, it goes on the road.";
  if (awaitingHalf(order)) return "Goes into production once at least 50% is paid.";
  return `Goes into production on ${weekdayTime(productionStartsAt(order))}.`;
}

// Where the order is. Each stage it has reached gets its bottle cap.
// `onToggle(stage, done)` makes the caps tappable (admin): tap to mark a stage,
// tap again to take the mark off.
export default function OrderTracker({ order, isBuyer, showConfirmations = false, onToggle, busy = false }) {
  const { stage } = order;
  if (!stage) return null;
  // For the buyer it's finished once they say so. Lumine's own view waits for
  // everybody. An order can also leave before its 48 hours are up.
  const received = isBuyer ? stage.received.buyer || stage.received.allDone : stage.received.allDone;
  const done = { placed: stage.placed, production: stage.production || stage.transport, transport: stage.transport, received };
  const receivedAt = [order.received_confirmed_admin_at, order.received_confirmed_staff_at, order.received_confirmed_buyer_at].filter(Boolean).sort().pop();
  const dates = {
    placed: order.created_at,
    production: stage.production
      ? new Date(Math.min(productionStartsAt(order), order.production_confirmed_at ? new Date(order.production_confirmed_at) : Infinity))
      : null,
    transport: order.transport_confirmed_at,
    received: received ? (isBuyer && order.received_confirmed_buyer_at) || receivedAt : null,
  };
  const reached = STAGES.reduce((at, s, i) => (done[s.key] ? i : at), 0);

  return (
    <section aria-label="Where your order is" className="panel p-4 sm:p-6">
      <ol className="grid grid-cols-4">
        {STAGES.map((s, i) => {
          const on = done[s.key];
          const now = i === reached;
          const tappable = onToggle && s.key !== "placed";
          const cap = (
            <>
              <span className={`relative z-10 w-[50px] h-[50px] rounded-full ${now ? "ring-4 ring-gold-500 ring-offset-2" : ""} ${on ? "" : "bg-frost-100 ring-1 ring-inset ring-frost-300"}`}>
                {on && <span className="crate-cap" data-on="true" style={{ "--cap": "#1746B8", "--cap-hi": "#2C62DB", "--cap-lo": "#0A2357" }} />}
                <span className={`absolute inset-0 flex items-center justify-center ${on ? "text-white" : "text-navy-900/45"}`}>
                  <Icon name={s.icon} size={22} />
                </span>
              </span>
              <span className={`mt-2.5 text-[13px] sm:text-[15px] leading-tight ${now ? "font-bold" : on ? "font-semibold" : "text-navy-900/70"}`}>{s.label}</span>
              <span className="text-[13px] text-navy-900/70 tnum">{dates[s.key] ? dayShort(dates[s.key]) : ""}</span>
            </>
          );
          return (
            <li key={s.key} aria-current={now ? "step" : undefined} className="relative flex flex-col items-center text-center">
              {i > 0 && (
                <span aria-hidden="true" className={`absolute top-[23px] h-1 -left-1/2 w-full ${i <= reached ? "bg-navy-700" : "bg-frost-200"}`} />
              )}
              {tappable ? (
                <button
                  type="button"
                  aria-pressed={Boolean(on)}
                  aria-label={`${s.label}: ${on ? "marked. Tap to unmark" : "not marked. Tap to mark"}`}
                  disabled={busy}
                  onClick={() => onToggle(s.key, !on)}
                  className="relative w-full flex flex-col items-center rounded-lg cursor-pointer active:translate-y-px disabled:opacity-60"
                >
                  {cap}
                </button>
              ) : (
                cap
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-[15px] text-center">{sentence(order, isBuyer)}</p>
      {onToggle && <p className="mt-1 text-sm text-center text-navy-900/70">Tap a stage to mark it. Tap it again to undo.</p>}

      {(showConfirmations || (stage.transport && !received)) && !stage.received.allDone && (
        <div className="mt-4 pt-4 border-t border-frost-200 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[15px]">
          <span className="text-navy-900/70">Received, confirmed by:</span>
          <Tick label="Admin" done={stage.received.admin} />
          {order.buyerKind === "customer" && <Tick label="Sales rep" done={stage.received.staff} />}
          <Tick label={buyerRoleLabel(order.buyerKind)} done={stage.received.buyer} />
        </div>
      )}
    </section>
  );
}

function Tick({ label, done }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${done ? "font-semibold text-status-success" : "text-navy-900/70"}`}>
      {done ? <Icon name="check-circle-fill" size={20} /> : <span className="w-[18px] h-[18px] rounded-full border-2 border-frost-300" />}
      {label}
      <span className="sr-only">{done ? "has confirmed" : "has not confirmed yet"}</span>
    </span>
  );
}
