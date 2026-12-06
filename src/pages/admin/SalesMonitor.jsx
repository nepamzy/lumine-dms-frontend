import { useEffect, useState } from "react";
import useAutoRefresh from "../../hooks/useAutoRefresh";
import { listAllSalesReps, auditHierarchyLinks, reassignSalesRep, listDistributors, getRepOrdersByMonth } from "../../api/admin";
import Money from "../../components/Money";

// Cross-distributor monitoring for admin — every sales rep on the
// platform, in one sortable/searchable list, regardless of which
// distributor they're under. This is purely a read (plus the reassign
// action below, also admin-only) — neither the distributor nor the sales
// rep has any way to see this page or know it was looked at. It's
// deliberately separate from each distributor's own "Sales Reps" tab in
// the Distributors list, which only shows one distributor's reps at a
// time.
const monthLabel = (ym) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-NG", { month: "long", year: "numeric" });
};
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short" }) : "");

function RepOrders({ repId }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    getRepOrdersByMonth(repId).then(setData).catch(() => setErr("Couldn't load this rep's orders."));
  }, [repId]);
  if (err) return <p className="text-status-danger text-xs mt-3">{err}</p>;
  if (!data) return <p className="text-navy-900/60 text-xs mt-3">Loading orders…</p>;
  if (data.months.length === 0) return <p className="text-navy-900/60 text-xs mt-3">No orders linked to this rep yet.</p>;
  return (
    <div className="mt-3 flex flex-col gap-4">
      {data.months.map((m) => (
        <div key={m.month}>
          <div className="flex items-baseline justify-between gap-2 border-b border-navy-900/10 pb-1 mb-1">
            <p className="font-semibold text-navy-900 text-sm">{monthLabel(m.month)}</p>
            <p className="text-[11px] text-navy-900/60">
              {m.totalOrders} order{m.totalOrders === 1 ? "" : "s"} · {m.paidInFullOrders} paid in full · {m.packs} packs · <Money value={m.paidValue} /> paid of <Money value={m.orderedValue} />
            </p>
          </div>
          {m.orders.map((o) => (
            <div key={o.id} className="flex items-center justify-between gap-2 py-1 text-xs">
              <div className="min-w-0">
                <p className="text-navy-900 truncate">
                  {o.customer_business_name || o.customer_name}
                  {o.is_own_order && <span className="ml-1 text-[10px] bg-navy-900/10 rounded px-1">own order</span>}
                </p>
                <p className="text-navy-900/45">{o.order_number} · placed {fmtDate(o.created_at)}</p>
              </div>
              <div className="text-right whitespace-nowrap">
                <p className="text-navy-900 font-semibold"><Money value={o.total_amount} /></p>
                <p className={o.paid_in_full ? "text-green-700" : "text-status-danger"}>
                  {o.paid_in_full ? `Paid in full ${fmtDate(o.paid_in_full_at)}` : `${Math.round(o.payment_percent)}% paid`}
                </p>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function SalesMonitor() {
  const [reps, setReps] = useState(null);
  const [distributors, setDistributors] = useState([]);
  const [audit, setAudit] = useState(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("revenue"); // "revenue" | "customers" | "name"
  const [error, setError] = useState(null);
  const [reassigning, setReassigning] = useState(null); // rep id currently mid-action
  const [openRep, setOpenRep] = useState(null); // rep id whose orders are expanded

  const refresh = (silent = false) => {
    listAllSalesReps().then(setReps).catch(() => { if (silent !== true) setError("Couldn't load sales reps."); });
    auditHierarchyLinks().then(setAudit).catch(() => {});
    listDistributors("approved", "distributor").then(setDistributors).catch(() => {});
  };

  useEffect(() => { refresh(); }, []);
  useAutoRefresh(() => refresh(true), 60000); // live update every minute

  if (error) return <p className="text-status-danger text-sm">{error}</p>;
  if (reps === null) return <p className="text-navy-900/70 text-sm">Loading…</p>;

  const filtered = reps.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.full_name?.toLowerCase().includes(q) ||
      r.business_name?.toLowerCase().includes(q) ||
      r.email?.toLowerCase().includes(q) ||
      r.parent_distributor_name?.toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "revenue") return Number(b.total_revenue) - Number(a.total_revenue);
    if (sortBy === "customers") return Number(b.customer_count) - Number(a.customer_count);
    return (a.full_name || "").localeCompare(b.full_name || "");
  });

  const auditCount = (audit?.orphanedCustomers?.length ?? 0) + (audit?.orphanedSalesReps?.length ?? 0);

  const handleReassign = async (repId, currentName) => {
    const select = document.getElementById(`reassign-${repId}`);
    const newDistributorId = select.value || null;
    const label = newDistributorId
      ? distributors.find((d) => d.id === newDistributorId)?.business_name || "the selected distributor"
      : "independent (no parent distributor)";
    if (!window.confirm(`Move ${currentName} to ${label}?`)) return;
    setReassigning(repId);
    try {
      await reassignSalesRep(repId, newDistributorId);
      refresh();
    } catch (err) {
      alert(err.response?.data?.message || "Couldn't reassign this sales rep.");
    } finally {
      setReassigning(null);
    }
  };

  return (
    <div>
      <h2 className="font-display font-bold text-lg text-navy-900 mb-1">Sales Monitor</h2>
      <p className="text-xs text-navy-900/45 mb-4">
        Every sales rep on the platform, across every distributor, in one place — sales performance and the option to move them to a different distributor.
      </p>

      {auditCount > 0 && (
        <div className="bg-status-danger/10 text-status-danger rounded-md px-4 py-3 mb-4 text-sm">
          <p className="font-semibold mb-1">{auditCount} link{auditCount === 1 ? "" : "s"} need attention</p>
          {audit.orphanedCustomers.map((c) => (
            <p key={c.id} className="text-xs">
              {c.full_name} is assigned to {c.distributor_name} — that distributor account is {c.distributor_status === "suspended" ? "suspended" : "removed"}.
            </p>
          ))}
          {audit.orphanedSalesReps.map((r) => (
            <p key={r.id} className="text-xs">
              {r.full_name}'s parent ({r.parent_name}) is {r.parent_status === "suspended" ? "suspended" : "no longer a true distributor"} — reassign below.
            </p>
          ))}
        </div>
      )}

      <div className="flex gap-2 mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, or distributor…"
          className="flex-1 text-sm border border-navy-900/15 rounded-md px-3 py-2"
        />
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="text-sm border border-navy-900/15 rounded-md px-2 py-2">
          <option value="revenue">Sort: Revenue</option>
          <option value="customers">Sort: Customers</option>
          <option value="name">Sort: Name</option>
        </select>
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-navy-900/70">No sales reps match.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {sorted.map((r) => (
            <div key={r.id} className="border border-navy-900/10 rounded-md p-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="cursor-pointer" onClick={() => setOpenRep(openRep === r.id ? null : r.id)}>
                <p className="font-semibold text-navy-900 text-sm">{r.business_name || r.full_name} <span className="text-navy-900/40 text-xs">{openRep === r.id ? "▲ hide orders" : "▼ orders"}</span></p>
                <p className="text-xs text-navy-900/45">
                  {r.full_name} · {r.email} · under {r.parent_distributor_name || "no distributor (independent)"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs font-semibold text-navy-900"><Money value={r.total_revenue} /></p>
                  <p className="text-[11px] text-navy-900/45">{r.customer_count} customer{r.customer_count === "1" ? "" : "s"}</p>
                </div>
                <select id={`reassign-${r.id}`} defaultValue={r.registered_by_distributor_id || ""} className="text-xs border border-navy-900/15 rounded-md px-2 py-1.5">
                  <option value="">Independent</option>
                  {distributors.map((d) => (
                    <option key={d.id} value={d.id}>{d.business_name || d.full_name}</option>
                  ))}
                </select>
                <button
                  onClick={() => handleReassign(r.id, r.business_name || r.full_name)}
                  disabled={reassigning === r.id}
                  className="text-navy-800 font-semibold text-xs whitespace-nowrap disabled:opacity-40"
                >
                  {reassigning === r.id ? "Moving…" : "Move"}
                </button>
              </div>
              {openRep === r.id && <div className="w-full"><RepOrders repId={r.id} /></div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
