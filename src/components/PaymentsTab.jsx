import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { listMyOrders } from "../api/orders";
import { getPaymentBand, getPaymentBandStyles } from "../utils/paymentStatus";
import Money from "./Money";

// Everything about the signed-in user's OWN payments in one place: what they
// still owe, which orders are incomplete (with a Pay Now button that opens
// the order's payment form), and what's already settled. Payment itself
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

  const owing = mine
    .filter((o) => o.paymentPercent < 100)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const settled = mine.filter((o) => o.paymentPercent >= 100);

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

      <h3 className="font-display font-bold text-navy-900 mb-3">
        Awaiting payment <span className="text-navy-900/40 font-normal">({owing.length})</span>
      </h3>
      {owing.length === 0 ? (
        <p className="text-navy-900/50 text-sm mb-8">You're all paid up — nothing to pay right now. 🎉</p>
      ) : (
        <div className="flex flex-col gap-3 mb-8">
          {owing.map((o) => {
            const styles = getPaymentBandStyles(getPaymentBand(o.paymentPercent));
            return (
              <div key={o.id} className="bg-white rounded-card shadow-card p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <Link to={`/orders/${o.id}`}>
                    <p className="font-semibold text-navy-900">{o.order_number}</p>
                    <p className="text-xs text-navy-900/70">{new Date(o.created_at).toLocaleDateString()}</p>
                  </Link>
                  <span className={`text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full whitespace-nowrap ${styles.bg} ${styles.text}`}>
                    {o.paid <= 0 ? "Not paid" : `${o.paymentPercent.toFixed(0)}% paid`}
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
                    <p>
                      Balance{" "}
                      <span className="font-semibold text-status-danger"><Money value={o.balance} /></span>
                    </p>
                  </div>
                  <Link
                    to={`/orders/${o.id}?pay=1`}
                    className="bg-gold-500 text-navy-900 text-sm font-bold px-5 py-2.5 rounded-md hover:bg-gold-700 transition-colors whitespace-nowrap"
                  >
                    Pay Now
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <h3 className="font-display font-bold text-navy-900 mb-3">
        Paid in full <span className="text-navy-900/40 font-normal">({settled.length})</span>
      </h3>
      {settled.length === 0 ? (
        <p className="text-navy-900/50 text-sm">No fully paid orders yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {settled.map((o) => (
            <Link
              key={o.id}
              to={`/orders/${o.id}`}
              className="bg-white rounded-card shadow-card px-4 py-3 flex items-center justify-between"
            >
              <div>
                <p className="font-semibold text-navy-900 text-sm">{o.order_number}</p>
                <p className="text-xs text-navy-900/70">{new Date(o.created_at).toLocaleDateString()}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-navy-900 text-sm"><Money value={o.total} /></p>
                <span className="text-[11px] font-bold uppercase tracking-wide text-green-700">Paid · view receipt</span>
              </div>
            </Link>
          ))}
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
