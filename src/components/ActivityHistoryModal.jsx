import { useState } from "react";
import { Link } from "react-router-dom";
import { listCustomers, getCustomerHistory, getDistributorHierarchySalesReps, getDistributorHierarchyCustomers } from "../api/admin";
import { packLabelFor } from "../utils/packSizes";
import Money from "./Money";
import { useMoney } from "../context/PrivacyContext";

function PaymentBadge({ percent }) {
  const style =
    percent >= 100
      ? "bg-green-500/15 text-green-700"
      : percent >= 70
      ? "bg-gold-500/20 text-gold-700"
      : "bg-red-500/15 text-red-500";
  return (
    <span className={`text-[11px] font-bold uppercase tracking-wide px-2 py-1 rounded-full whitespace-nowrap ${style}`}>
      {percent.toFixed(0)}% paid
    </span>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="bg-navy-900/[0.03] rounded-md px-4 py-3 text-center">
      <p className="font-display font-extrabold text-xl text-navy-900">{value}</p>
      <p className="text-[11px] text-navy-900/70 mt-0.5">{label}</p>
    </div>
  );
}

// Shared detail view for both a customer's and a distributor's full activity
// history — every order, whether payment actually went through, and
// delivery status. `type` controls a couple of label differences only;
// the shape of `data` ({ profile, orders, summary }) is otherwise the same.
export default function ActivityHistoryModal({ type, data, loading, onClose }) {
  const money = useMoney();
  const isDistributor = type === "distributor";
  const isSalesRep = isDistributor && data?.profile?.distributor_type === "sales_rep";
  const isTrueDistributor = isDistributor && data?.profile?.distributor_type === "distributor";
  const [tab, setTab] = useState("orders"); // "orders" | "customers" | "rep-customer-orders" | "hierarchy-reps" | "hierarchy-customers"
  const [customers, setCustomers] = useState(null);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [hierarchyReps, setHierarchyReps] = useState(null);
  const [hierarchyRepsLoading, setHierarchyRepsLoading] = useState(false);
  const [hierarchyCustomers, setHierarchyCustomers] = useState(null);
  const [hierarchyCustomersLoading, setHierarchyCustomersLoading] = useState(false);
  const [nestedCustomer, setNestedCustomer] = useState(null); // { id }
  const [nestedData, setNestedData] = useState(null);
  const [nestedLoading, setNestedLoading] = useState(false);

  const openCustomersTab = async () => {
    setTab("customers");
    if (customers !== null) return; // already loaded
    setCustomersLoading(true);
    try {
      setCustomers(await listCustomers(data.profile.id));
    } finally {
      setCustomersLoading(false);
    }
  };

  // The distributor's own roster — every sales rep they onboarded — as
  // opposed to the existing "Sales Rep / Customer Orders" tab, which is
  // order-based and only shows people who've actually placed one.
  const openHierarchyRepsTab = async () => {
    setTab("hierarchy-reps");
    if (hierarchyReps !== null) return;
    setHierarchyRepsLoading(true);
    try {
      setHierarchyReps(await getDistributorHierarchySalesReps(data.profile.id));
    } finally {
      setHierarchyRepsLoading(false);
    }
  };

  // Every real customer anywhere in this distributor's hierarchy — assigned
  // directly to them, or to one of their sales reps.
  const openHierarchyCustomersTab = async () => {
    setTab("hierarchy-customers");
    if (hierarchyCustomers !== null) return;
    setHierarchyCustomersLoading(true);
    try {
      setHierarchyCustomers(await getDistributorHierarchyCustomers(data.profile.id));
    } finally {
      setHierarchyCustomersLoading(false);
    }
  };

  const openNestedCustomer = async (customerId) => {
    setNestedCustomer({ id: customerId });
    setNestedLoading(true);
    try {
      setNestedData(await getCustomerHistory(customerId));
    } finally {
      setNestedLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-navy-900/50 z-50 flex items-start justify-center overflow-y-auto p-4">
      <div className="bg-white rounded-card w-full max-w-2xl mt-8 mb-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-navy-900/10">
          <h3 className="font-display font-bold text-lg text-navy-900">
            {loading ? "Loading…" : data?.profile?.business_name || data?.profile?.full_name}
          </h3>
          <button onClick={onClose} aria-label="Close" className="text-navy-900/40 hover:text-navy-900 text-xl leading-none">
            ×
          </button>
        </div>

        {loading || !data ? (
          <p className="px-6 py-10 text-center text-navy-900/70">Loading activity history…</p>
        ) : (
          <div className="px-6 py-5">
            {/* Profile summary */}
            <div className="text-sm text-navy-900/70 mb-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
              <p><span className="text-navy-900/45">Contact:</span> {data.profile.full_name}</p>
              <p>
                <span className="text-navy-900/45">Email:</span>{" "}
                {data.profile.email || <span className="text-navy-900/30 italic">Not provided</span>}
              </p>
              <p><span className="text-navy-900/45">Phone:</span> {data.profile.phone}</p>
              <p className="sm:col-span-2">
                <span className="text-navy-900/45">Address:</span>{" "}
                {data.profile.address || (
                  <span className="text-navy-900/30 italic">Not provided</span>
                )}
              </p>
              <p>
                <span className="text-navy-900/45">Region:</span>{" "}
                {data.profile.local_government ? `${data.profile.local_government}, ` : ""}
                {data.profile.state}
              </p>
              {isDistributor ? (
                <>
                  <p><span className="text-navy-900/45">Referral code:</span> {data.profile.referral_code}</p>
                  <p><span className="text-navy-900/45">Approval:</span> {data.profile.approval_status}</p>
                </>
              ) : (
                data.profile.assigned_distributor_name && (
                  <p className="sm:col-span-2">
                    <span className="text-navy-900/45">Assigned sales rep:</span>{" "}
                    {data.profile.assigned_distributor_name} ({data.profile.assigned_distributor_full_name})
                  </p>
                )
              )}
            </div>

            {/* Summary stats */}
            <div className="grid grid-cols-4 gap-2 mb-6">
              <StatCard label="Total orders" value={data.summary.totalOrders} />
              <StatCard
                label={isDistributor ? "Revenue" : "Total spent"}
                value={money(isDistributor ? data.summary.totalRevenue : data.summary.totalSpent)}
              />
              <StatCard label="Pending payment" value={data.summary.pendingPayments} />
              <StatCard label="Failed payment" value={data.summary.failedPayments} />
            </div>

            {/* Orders / Customers tab switcher — sales reps and distributors only */}
            {isSalesRep && (
              <div className="flex gap-2 mb-4 border-b border-navy-900/10">
                <button
                  onClick={() => setTab("orders")}
                  className={`text-sm font-semibold px-3 py-2 border-b-2 -mb-px ${
                    tab === "orders" ? "border-gold-500 text-navy-900" : "border-transparent text-navy-900/40"
                  }`}
                >
                  Order history
                </button>
                <button
                  onClick={openCustomersTab}
                  className={`text-sm font-semibold px-3 py-2 border-b-2 -mb-px ${
                    tab === "customers" ? "border-gold-500 text-navy-900" : "border-transparent text-navy-900/40"
                  }`}
                >
                  Customers
                </button>
              </div>
            )}

            {/* Own orders vs. their whole hierarchy's orders — true distributors only */}
            {isTrueDistributor && (
              <div className="flex gap-2 mb-4 border-b border-navy-900/10 flex-wrap">
                <button
                  onClick={() => setTab("orders")}
                  className={`text-sm font-semibold px-3 py-2 border-b-2 -mb-px ${
                    tab === "orders" ? "border-gold-500 text-navy-900" : "border-transparent text-navy-900/40"
                  }`}
                >
                  Own Orders
                </button>
                <button
                  onClick={() => setTab("rep-customer-orders")}
                  className={`text-sm font-semibold px-3 py-2 border-b-2 -mb-px ${
                    tab === "rep-customer-orders" ? "border-gold-500 text-navy-900" : "border-transparent text-navy-900/40"
                  }`}
                >
                  Sales Rep / Customer Orders ({data.repCustomerOrders?.length ?? 0})
                </button>
                <button
                  onClick={openHierarchyRepsTab}
                  className={`text-sm font-semibold px-3 py-2 border-b-2 -mb-px ${
                    tab === "hierarchy-reps" ? "border-gold-500 text-navy-900" : "border-transparent text-navy-900/40"
                  }`}
                >
                  Sales Reps{hierarchyReps ? ` (${hierarchyReps.length})` : ""}
                </button>
                <button
                  onClick={openHierarchyCustomersTab}
                  className={`text-sm font-semibold px-3 py-2 border-b-2 -mb-px ${
                    tab === "hierarchy-customers" ? "border-gold-500 text-navy-900" : "border-transparent text-navy-900/40"
                  }`}
                >
                  Customers{hierarchyCustomers ? ` (${hierarchyCustomers.length})` : ""}
                </button>
              </div>
            )}


            {tab === "hierarchy-reps" && isTrueDistributor ? (
              <div>
                <h4 className="font-display font-bold text-navy-900 mb-1">Sales Reps</h4>
                <p className="text-xs text-navy-900/45 mb-3">
                  Every sales rep this distributor has onboarded.
                </p>
                {hierarchyRepsLoading ? (
                  <p className="text-sm text-navy-900/70">Loading sales reps…</p>
                ) : !hierarchyReps || hierarchyReps.length === 0 ? (
                  <p className="text-sm text-navy-900/70">No sales reps onboarded yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {hierarchyReps.map((r) => (
                      <div key={r.id} className="border border-navy-900/10 rounded-md p-3 flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-navy-900 text-sm">{r.business_name || r.full_name}</p>
                          <p className="text-xs text-navy-900/45">{r.full_name} · {r.email} · {r.phone}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold text-navy-900"><Money value={r.total_revenue} /></p>
                          <p className="text-[11px] text-navy-900/45">{r.customer_count} customer{r.customer_count === "1" ? "" : "s"}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : tab === "hierarchy-customers" && isTrueDistributor ? (
              <div>
                <h4 className="font-display font-bold text-navy-900 mb-1">Customers</h4>
                <p className="text-xs text-navy-900/45 mb-3">
                  Every real customer in this distributor's hierarchy — assigned directly to them, or to one of their sales reps.
                </p>
                {hierarchyCustomersLoading ? (
                  <p className="text-sm text-navy-900/70">Loading customers…</p>
                ) : !hierarchyCustomers || hierarchyCustomers.length === 0 ? (
                  <p className="text-sm text-navy-900/70">No customers in this distributor's hierarchy yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {hierarchyCustomers.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => openNestedCustomer(c.id)}
                        className="border border-navy-900/10 rounded-md p-3 flex items-center justify-between cursor-pointer hover:shadow-md transition-shadow"
                      >
                        <div>
                          <p className="font-semibold text-navy-900 text-sm">{c.business_name || c.full_name}</p>
                          <p className="text-xs text-navy-900/45">
                            {c.full_name}{c.email ? ` · ${c.email}` : ""} · {c.phone}
                            {c.assigned_rep_name && ` · via ${c.assigned_rep_name}`}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-navy-800">View orders →</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : tab === "rep-customer-orders" && isTrueDistributor ? (
              <div>
                <h4 className="font-display font-bold text-navy-900 mb-1">Sales Rep / Customer Orders</h4>
                <p className="text-xs text-navy-900/45 mb-3">
                  Every order from a customer or sales rep registered under this distributor —
                  payment for these splits straight to their Paystack subaccount.
                </p>
                {!data.repCustomerOrders || data.repCustomerOrders.length === 0 ? (
                  <p className="text-sm text-navy-900/70">No orders from their customers or sales reps yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {data.repCustomerOrders.map((o) => (
                      <Link
                        key={o.id}
                        to={`/orders/${o.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="border border-navy-900/10 rounded-md p-3 flex items-center justify-between hover:shadow-md transition-shadow"
                      >
                        <div>
                          <p className="font-semibold text-navy-900 text-sm">{o.order_number}</p>
                          <p className="text-xs text-navy-900/45">
                            {o.customer_business_name || o.customer_full_name}
                            {o.placed_by_name && o.placed_by_name !== o.customer_full_name ? ` · placed by ${o.placed_by_name}` : ""}
                            {" · "}
                            {new Date(o.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <PaymentBadge percent={o.payment_percent} />
                          <span className="font-semibold text-navy-900 text-xs"><Money value={o.total_amount} /></span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : tab === "customers" && isSalesRep ? (
              <div>
                <h4 className="font-display font-bold text-navy-900 mb-3">Customers</h4>
                {customersLoading ? (
                  <p className="text-sm text-navy-900/70">Loading customers…</p>
                ) : !customers || customers.length === 0 ? (
                  <p className="text-sm text-navy-900/70">No customers assigned to this sales rep yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {customers.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => openNestedCustomer(c.id)}
                        className="border border-navy-900/10 rounded-md p-3 flex items-center justify-between cursor-pointer hover:shadow-md transition-shadow"
                      >
                        <div>
                          <p className="font-semibold text-navy-900 text-sm flex items-center gap-2">
                            {c.business_name || c.full_name}
                            {c.registered_by_distributor_id && (
                              <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-gold-500/20 text-gold-700">
                                Self-registered
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-navy-900/45">
                            {c.full_name}{c.email ? ` · ${c.email}` : ""} · {c.state}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-navy-800">View orders →</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
            {/* Orders list */}
            <h4 className="font-display font-bold text-navy-900 mb-3">Order history</h4>
            {data.orders.length === 0 ? (
              <p className="text-sm text-navy-900/70">No orders yet.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {data.orders.map((o) => (
                  <div key={o.id} className="border border-navy-900/10 rounded-md p-4">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <p className="font-semibold text-navy-900 text-sm">{o.order_number}</p>
                        <p className="text-xs text-navy-900/45">
                          {new Date(o.created_at).toLocaleDateString()} ·{" "}
                          {isDistributor ? o.customer_business_name || o.customer_full_name : `${o.distributor_type === "distributor" ? "Distributor" : "Sales rep"}: ${o.distributor_business_name || o.distributor_full_name || "Unassigned"}`}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`text-[11px] font-bold uppercase tracking-wide px-2 py-1 rounded-full whitespace-nowrap ${
                            o.payment_percent >= 100
                              ? "bg-green-500/15 text-green-700"
                              : "bg-navy-900/10 text-navy-900/70"
                          }`}
                        >
                          {o.payment_percent >= 100 ? "Complete" : "Order Confirmed"}
                        </span>
                        <PaymentBadge percent={o.payment_percent} />
                      </div>
                    </div>

                    <ul className="text-xs text-navy-900/70 mb-2">
                      {o.items.map((item, idx) => (
                        <li key={idx}>
                          {item.size ? packLabelFor(item.quantity, item.size) : item.quantity} × {item.productName}{item.size ? ` (${item.size})` : ""} — <Money value={item.lineTotal} />
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-center justify-between text-xs text-navy-900/45">
                      <span>
                        {o.delivery_status ? `Delivery: ${o.delivery_status}` : "Not yet out for delivery"}
                      </span>
                      <span className="font-semibold text-navy-900">
                        <Money value={o.total_amount} />
                      </span>
                    </div>
                    <Link
                      to={`/orders/${o.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-navy-800 underline mt-2 inline-block"
                    >
                      View order — download receipt/invoice
                    </Link>
                  </div>
                ))}
              </div>
            )}
              </>
            )}
          </div>
        )}
      </div>

      {nestedCustomer && (
        <ActivityHistoryModal
          type="customer"
          data={nestedData}
          loading={nestedLoading}
          onClose={() => { setNestedCustomer(null); setNestedData(null); }}
        />
      )}
    </div>
  );
}
