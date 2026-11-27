import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listAllOrders } from "../../api/admin";
import { getPaymentBand, getPaymentBandStyles } from "../../utils/paymentStatus";
import Money from "../../components/Money";
import { useUrlState } from "../../hooks/useUrlState";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "unpaid", label: "Not paid at all" },
  { key: "partial", label: "Partly paid" },
];

function daysSince(date) {
  return Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000));
}

// Orders that still need money: not cancelled and not fully paid — either
// nothing paid yet, or only part of the total. Oldest first, so the ones
// that have been waiting longest are at the top.
export default function UnhandledOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useUrlState("ufilter", "all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    listAllOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
  }, []);

  const unhandled = useMemo(
    () =>
      orders
        .filter((o) => o.status !== "cancelled" && o.paymentPercent < 100)
        .map((o) => ({
          ...o,
          paid: Number(o.paid_amount || 0),
          total: Number(o.total_amount || 0),
        }))
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
    [orders]
  );

  const unpaidCount = unhandled.filter((o) => o.paid <= 0).length;
  const partialCount = unhandled.length - unpaidCount;
  const outstanding = unhandled.reduce((sum, o) => sum + Math.max(0, o.total - o.paid), 0);

  const visible = unhandled.filter((o) => {
    if (filter === "unpaid" && o.paid > 0) return false;
    if (filter === "partial" && o.paid <= 0) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (o.customer_name || "").toLowerCase().includes(q) ||
      (o.order_number || "").toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <h2 className="font-display font-bold text-xl text-navy-900 mb-1">Unhandled Orders</h2>
      <p className="text-sm text-navy-900/70 mb-5">
        Orders that haven't been paid in full — either nothing paid yet, or only part of the total.
      </p>

      {loading ? (
        <p className="text-navy-900/70">Loading…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <Tile label="Unhandled orders" value={unhandled.length} />
            <Tile label="Not paid at all" value={unpaidCount} />
            <Tile label="Partly paid" value={partialCount} />
            <Tile label="Outstanding balance" value={<Money value={outstanding} />} />
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-colors ${
                  filter === f.key
                    ? "bg-navy-900 text-cream-50 border-navy-900"
                    : "border-navy-900/20 text-navy-900/70 hover:text-navy-900"
                }`}
              >
                {f.label}
              </button>
            ))}
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customer or order no."
              className="ml-auto text-sm border border-navy-900/15 rounded-md px-3 py-1.5 w-full sm:w-64"
            />
          </div>

          {visible.length === 0 ? (
            <p className="text-navy-900/50 text-sm">
              {unhandled.length === 0 ? "Nothing outstanding — every order is paid in full. 🎉" : "No orders match."}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {visible.map((o) => {
                const percent = o.total > 0 ? (o.paid / o.total) * 100 : 0;
                const styles = getPaymentBandStyles(getPaymentBand(percent));
                const age = daysSince(o.created_at);
                return (
                  <div
                    key={o.id}
                    className="bg-white rounded-card shadow-card p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <Link to={`/orders/${o.id}`} className="flex-1 min-w-[200px]">
                      <p className="font-semibold text-navy-900">
                        {o.order_number}
                        <span className="ml-2 text-xs font-normal text-navy-900/50">
                          {age === 0 ? "today" : `${age} day${age === 1 ? "" : "s"} ago`}
                        </span>
                      </p>
                      <p className="text-xs text-navy-900/70">
                        {o.customer_name} · <span className="capitalize">{o.buyerKind}</span> · Rep:{" "}
                        <span className="font-semibold text-navy-900">
                          {o.sales_rep_name || (o.buyerKind === "sales_rep" ? "Own order" : "Unassigned")}
                        </span>{" "}
                        ·{" "}
                        {new Date(o.created_at).toLocaleDateString()}
                        {o.registered_under_distributor_name && (
                          <>
                            {" · "}
                            <span className="font-semibold text-gold-700">{o.registered_under_distributor_name}</span>
                          </>
                        )}
                      </p>
                    </Link>

                    <div className="text-xs text-navy-900/70 text-right">
                      <p>
                        Total: <span className="font-semibold text-navy-900"><Money value={o.total} /></span>
                      </p>
                      <p>
                        Paid: <span className="font-semibold text-navy-900"><Money value={o.paid} /></span>
                      </p>
                      <p>
                        Balance:{" "}
                        <span className="font-semibold text-status-danger">
                          <Money value={Math.max(0, o.total - o.paid)} />
                        </span>
                      </p>
                    </div>

                    <span
                      className={`text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full whitespace-nowrap ${styles.bg} ${styles.text}`}
                    >
                      {o.paid <= 0 ? "Not paid" : `${percent.toFixed(0)}% paid`}
                    </span>

                    <Link to={`/orders/${o.id}`} className="text-navy-800 font-semibold text-xs underline whitespace-nowrap">
                      Manage
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Tile({ label, value }) {
  return (
    <div className="bg-white rounded-card shadow-card p-4">
      <p className="text-[11px] font-bold uppercase tracking-wide text-navy-900/50 mb-1">{label}</p>
      <p className="font-display font-bold text-xl text-navy-900">{value}</p>
    </div>
  );
}
