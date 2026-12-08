import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listPendingTransfers, approveTransfer, rejectTransfer } from "../../api/admin";
import Money from "../../components/Money";

const timeFmt = (d) =>
  new Date(d).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// Bank transfers buyers say they've made, waiting for an admin to check the
// bank statement for the reference and approve (counts toward the order) or
// reject. Also lists any Paystack checkout still "pending" from before the
// cut-off — those are no longer auto-checked.
export default function Transfers() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);
  const [amounts, setAmounts] = useState({}); // id -> edited amount

  const load = useCallback(async () => {
    try {
      setRows(await listPendingTransfers());
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't load transfers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [load]);

  const act = async (row, kind) => {
    setError(null);
    let note;
    if (kind === "reject") {
      note = window.prompt("Reason for rejecting (the buyer will see this):", "Payment not found in our account");
      if (note === null) return;
    } else {
      const amt = amounts[row.id];
      const finalAmount = amt !== undefined && amt !== "" ? Number(amt) : row.amount;
      if (!window.confirm(`Approve ₦${finalAmount.toLocaleString()} for order ${row.orderNumber}?`)) return;
    }
    setBusy(row.id);
    try {
      if (kind === "approve") {
        const amt = amounts[row.id];
        await approveTransfer(row.id, { amount: amt !== undefined && amt !== "" ? Number(amt) : undefined });
      } else {
        await rejectTransfer(row.id, note);
      }
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "That didn't work. Try again.");
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <p className="text-navy-900/70">Loading transfers…</p>;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display font-bold text-navy-900">Transfers to confirm ({rows.length})</h2>
        <button onClick={load} className="text-xs font-semibold underline text-navy-800">Refresh</button>
      </div>
      <p className="text-xs text-navy-900/60 mb-4">
        Find the reference on your bank statement, then approve. If the buyer sent a different amount, edit the amount
        before approving.
      </p>
      {error && <p className="text-status-danger text-sm mb-3">{error}</p>}
      {rows.length === 0 && <p className="text-navy-900/70">Nothing waiting — all caught up.</p>}

      <div className="flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.id} className="bg-white rounded-card shadow-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-bold text-navy-900">
                  {r.buyerName} <span className="text-xs font-semibold text-navy-900/60">· {r.buyerRole}</span>
                </p>
                <p className="text-xs text-navy-900/70">
                  Order{" "}
                  <Link to={`/orders/${r.orderId}`} className="underline font-semibold">{r.orderNumber}</Link>
                  {r.customerName !== r.buyerName && <> · for {r.customerName}</>} · total <Money value={r.orderTotal} />
                </p>
              </div>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-1 rounded ${
                  r.method === "manual_transfer" ? "bg-gold-500/15 text-gold-700" : "bg-navy-900/10 text-navy-800"
                }`}
              >
                {r.method === "manual_transfer" ? "Bank transfer" : "Paystack (not auto-checked)"}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
              <span>
                Reference: <b className="text-red-600 tracking-wide">{r.reference}</b>
              </span>
              <span className="text-navy-900/70 text-xs">
                {r.submittedAt ? `Marked paid ${timeFmt(r.submittedAt)}` : `Started ${timeFmt(r.recordedAt)}`}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm text-navy-900/70">₦</span>
              <input
                type="number"
                min="1"
                step="0.01"
                value={amounts[r.id] ?? r.amount}
                onChange={(e) => setAmounts((a) => ({ ...a, [r.id]: e.target.value }))}
                className="input text-sm w-36"
              />
              <button
                onClick={() => act(r, "approve")}
                disabled={busy === r.id}
                className="bg-green-600 text-white font-bold text-sm px-4 py-2 rounded-md disabled:opacity-50"
              >
                Approve
              </button>
              <button
                onClick={() => act(r, "reject")}
                disabled={busy === r.id}
                className="border border-red-500 text-red-600 font-bold text-sm px-4 py-2 rounded-md disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
