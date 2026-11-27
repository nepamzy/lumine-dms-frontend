import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { listMyOrders } from "../api/orders";
import { getPaymentBand, getPaymentBandStyles } from "../utils/paymentStatus";
import Money from "./Money";

// Everything about the signed-in user's OWN payments in one list: incomplete
// orders on top (each with a Pay Now button that opens the order's payment
// form), fully paid ones below. Payment itself
// happens on the order page (Paystack, then automatic confirmation there) —
// this tab is the shortcut to it.
export default function PaymentsTab() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    listMyOrders()
      .then(setOrders)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  // Only orders this person pays for — a sales rep's list also contains
  // their customers' orders, which those customers pay themselves.
  const mine = useMemo(
    () =>
      orders
        .filter((o) => o.customer_id === user?.id && o.status !== "cancelled")
        .map((o) => {
          const total = Number(o.total_amount || 0);
          const paid = Number(o.paid_amount || 0);
          return { ...o, total, paid, balance: Math.max(0, total - paid) };
        }),
    [orders, user?.id]
  );

  // One list: orders still owing money first (oldest first — the one that
  // blocks a new order is on top), then fully paid ones, newest first. As an
  // order gets paid off it drops into the lower group on its own.
  const owing = mine
    .filter((o) => o.paymentPercent < 100)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const settled = mine
    .filter((o) => o.paymentPercent >= 100)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const ordered = [...owing, ...settled];

  const totalOrdered = mine.reduce((s, o) => s + o.total, 0);
  const totalPaid = mine.reduce((s, o) => s + o.paid, 0);
  const totalOwing = owing.reduce((s, o) => s + o.balance, 0);

  if (loading) return <p className="text-navy-900/70">Loading your payments…</p>;
  if (error) return <p className="text-status-danger text-sm">Couldn't load your payments. Please refresh.</p>;

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 mb-6">
        <Tile label="Total ordered" value={<Money value={totalOrdered} />} />
        <Tile label="Paid" value={<Money value={totalPaid} />} />
        <Tile label="Still to pay" value={<Money value={totalOwing} />} highlight={totalOwing > 0} />
      </div>

      {owing.length > 0 && (
        <p className="text-xs text-navy-900/70 mb-4">
          You can place a new order once your open orders are fully paid. Tap <strong>Pay Now</strong> on an
          order to pay what's left on it.
        </p>
      )}

      {ordered.length === 0 ? (
        <p className="text-navy-900/50 text-sm">You haven't placed any orders yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {ordered.map((o) => {
            const done = o.paymentPercent >= 100;
            const styles = getPaymentBandStyles(getPaymentBand(o.paymentPercent));
            return (
              <div key={o.id} className={`bg-white rounded-card shadow-card p-4 ${done ? "opacity-80" : ""}`}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <Link to={`/orders/${o.id}`}>
                    <p className="font-semibold text-navy-900">{o.order_number}</p>
                    <p className="text-xs text-navy-900/70">
                      {new Date(o.created_at).toLocaleDateString()}
                      {o.sales_rep_name && ` · Sales rep: ${o.sales_rep_name}`}
                    </p>
                  </Link>
                  <span className={`text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full whitespace-nowrap ${styles.bg} ${styles.text}`}>
                    {done ? "Paid in full" : o.paid <= 0 ? "Not paid" : `${o.paymentPercent.toFixed(0)}% paid`}
                  </span>
                </div>

                <div className="h-1.5 bg-navy-900/10 rounded-full overflow-hidden mb-3">
                  <div className={`h-full ${styles.solid}`} style={{ width: `${Math.min(100, o.paymentPercent)}%` }} />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs text-navy-900/70">
                    <p>
                      Total <span className="font-semibold text-navy-900"><Money value={o.total} /></span> · Paid{" "}
                      <span className="font-semibold text-navy-900"><Money value={o.paid} /></span>
                    </p>
                    {!done && (
                      <p>
                        Balance <span className="font-semibold text-status-danger"><Money value={o.balance} /></span>
                      </p>
                    )}
                  </div>
                  {done ? (
                    <Link to={`/orders/${o.id}`} className="text-navy-800 font-semibold text-xs underline whitespace-nowrap">
                      View receipt
                    </Link>
                  ) : (
                    <Link
                      to={`/orders/${o.id}?pay=1`}
                      className="bg-gold-500 text-navy-900 text-sm font-bold px-5 py-2.5 rounded-md hover:bg-gold-700 transition-colors whitespace-nowrap"
                    >
                      Pay Now
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Tile({ label, value, highlight }) {
  return (
    <div className="bg-white rounded-card shadow-card p-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-navy-900/50 mb-1">{label}</p>
      <p className={`font-display font-bold text-base ${highlight ? "text-status-danger" : "text-navy-900"}`}>{value}</p>
    </div>
  );
}
