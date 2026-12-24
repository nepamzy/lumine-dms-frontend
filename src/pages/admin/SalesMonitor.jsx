import { useState } from "react";
import { Link } from "react-router-dom";
import { getRepOrdersByMonth, listAllSalesReps } from "../../api/admin";
import useLoad from "../../hooks/useLoad";
import { useUrlState } from "../../hooks/useUrlState";
import { dayShort } from "../../utils/dates";
import { packsText } from "../../utils/pricing";
import { Badge, Button, EmptyState, Icon, Notice, SearchBox, SectionTitle } from "../../components/ui";
import Money from "../../components/Money";
import Loaded from "../../components/dash/Loaded";
import { findIn } from "../../components/dash/OrderBrowser";
import PaidBadge from "../../components/dash/PaidBadge";
import MoveRep from "../../components/admin/MoveRep";
import { personLink, shownName } from "../../components/admin/book";

const SORTS = {
  revenue: { label: "Most money in first", by: (a, b) => Number(b.total_revenue) - Number(a.total_revenue) },
  customers: { label: "Most customers first", by: (a, b) => Number(b.customer_count) - Number(a.customer_count) },
  name: { label: "Name, A to Z", by: (a, b) => shownName(a).localeCompare(shownName(b)) },
};
const monthName = (key) => new Date(`${key}-15T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

// Every sales rep side by side, whichever distributor they work under.
export default function SalesMonitor({ team, audit }) {
  const reps = useLoad(listAllSalesReps, [], { every: 60000 });
  const [q, setQ] = useUrlState("q", "");
  const [sort, setSort] = useUrlState("sort", "revenue", Object.keys(SORTS));
  const [openRep, setOpenRep] = useUrlState("rep", "");
  const [moving, setMoving] = useState(null);
  const over = (r) => {
    const d = (team.data || []).find((x) => x.id === r.registered_by_distributor_id);
    return d ? shownName(d) : r.parent_distributor_name;
  };

  return (
    <section>
      <SectionTitle title="Sales monitor">Every sales rep side by side, whoever they work under. Press a name to see their orders month by month.</SectionTitle>
      <BrokenLinks audit={audit.data} />
      <Loaded from={reps} rowClass="h-[92px]" empty={<EmptyState icon="ranking" title="No sales reps yet">Once you approve a sales rep they show here.</EmptyState>}>
        {(list) => {
          const found = list.filter((r) => findIn(q, r.full_name, r.business_name, r.email, r.phone, r.parent_distributor_name, over(r))).sort(SORTS[sort].by);
          const top = Math.max(0, ...list.map((r) => Number(r.total_revenue)));
          return (
            <>
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <SearchBox value={q} onChange={setQ} placeholder="Search a sales rep or distributor" className="flex-1" />
                <select aria-label="Order of the list" value={sort} onChange={(e) => setSort(e.target.value)} className="input sm:!w-64 font-semibold">
                  {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                </select>
              </div>
              {found.length === 0 ? (
                <p className="panel p-5 text-[15px]">No sales rep matches “{q}”.</p>
              ) : (
                <ul className="panel divide-y divide-frost-200">
                  {found.map((r) => {
                    const on = openRep === r.id;
                    return (
                      <li key={r.id}>
                        <button type="button" aria-expanded={on} onClick={() => setOpenRep(on ? "" : r.id)} className="w-full text-left flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                          <span className="flex-1 min-w-0">
                            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="font-bold leading-snug break-words">{shownName(r)}</span>
                              {r.approval_status !== "approved" && <Badge tone={r.approval_status === "pending" ? "gold" : "danger"}>{{ pending: "Waiting for approval", rejected: "Turned down", suspended: "Suspended" }[r.approval_status]}</Badge>}
                            </span>
                            <span className="block text-[15px] text-navy-900/70">{over(r) ? `Under ${over(r)}` : "Works directly with Lumine"}</span>
                            <span aria-hidden="true" className="block mt-2 h-2 max-w-md">
                              <span className="block h-full rounded-r-[4px] bg-navy-600" style={{ width: `${top > 0 ? (Number(r.total_revenue) / top) * 100 : 0}%` }} />
                            </span>
                          </span>
                          <span className="text-right shrink-0">
                            <span className="price block text-xl leading-tight"><Money whole value={r.total_revenue} /></span>
                            <span className="block text-sm text-navy-900/70">{Number(r.customer_count)} {Number(r.customer_count) === 1 ? "customer" : "customers"}</span>
                          </span>
                          <Icon name="caret-down" size={18} className={`text-navy-900/50 transition-transform ${on ? "rotate-180" : ""}`} />
                        </button>
                        {on && (
                          <div className="px-4 sm:px-5 pb-5">
                            <div className="flex flex-wrap gap-2.5 mb-5">
                              <Button size="sm" variant="outline" className="!min-h-[44px]" to={personLink("salesreps", r.id)} state={{ inside: true }}>Open their page</Button>
                              <Button size="sm" variant="outline" className="!min-h-[44px]" aria-label={`Move ${shownName(r)} to somebody else`} onClick={() => setMoving(r)}>Move</Button>
                            </div>
                            <Months id={r.id} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          );
        }}
      </Loaded>
      {moving && <MoveRep rep={moving} team={team} after={() => Promise.all([reps.reload(), audit.reload()])} onClose={() => setMoving(null)} />}
    </section>
  );
}

// People still attached to somebody whose account was removed or suspended.
function BrokenLinks({ audit }) {
  const customers = audit?.orphanedCustomers || [];
  const reps = audit?.orphanedSalesReps || [];
  const total = customers.length + reps.length;
  if (!total) return null;
  return (
    <Notice tone="danger" title={total === 1 ? "1 person needs somebody new" : `${total} people need somebody new`} className="mb-5">
      <ul className="mt-1 flex flex-col gap-1.5">
        {customers.map((c) => (
          <li key={c.id}>
            <Link to={personLink("customers", c.id)} state={{ inside: true }} className="link">{c.full_name}</Link> is still with {c.distributor_name}, whose account is {c.distributor_status === "suspended" ? "suspended" : "removed"}.
          </li>
        ))}
        {reps.map((r) => (
          <li key={r.id}>
            {r.full_name} still works under {r.parent_name}, {r.parent_status === "suspended" ? "whose account is suspended" : "who isn't a distributor any more"}. Find them below and press Move.
          </li>
        ))}
      </ul>
    </Notice>
  );
}

// A rep's orders grouped by month: the month they were paid in full, or the
// month they were placed while money is still owed.
function Months({ id }) {
  const load = useLoad(() => getRepOrdersByMonth(id), [id]);
  return (
    <Loaded from={load} rows={2} rowClass="h-20" isEmpty={(d) => d.months.length === 0} empty={<p className="text-[15px] text-navy-900/75">No orders from their customers yet.</p>}>
      {({ months }) => (
        <div className="flex flex-col gap-6">
          {months.map((m) => (
            <section key={m.month}>
              <h3 className="text-lg">{monthName(m.month)}</h3>
              <p className="text-[15px] text-navy-900/75 mb-2">
                {m.totalOrders} {m.totalOrders === 1 ? "order" : "orders"}, {m.paidInFullOrders} fully paid, {packsText(m.packs)}. <Money whole value={m.paidValue} /> paid of <Money whole value={m.orderedValue} />.
              </p>
              <ul className="border-t border-frost-200 divide-y divide-frost-200">
                {m.orders.map((o) => (
                  <li key={o.id}>
                    <Link to={`/orders/${o.id}`} className="flex items-center gap-3 py-3 hover:bg-frost-50 transition-colors">
                      <span className="flex-1 min-w-0">
                        <span className="block font-semibold leading-snug break-words">{o.is_own_order ? "Their own order" : o.customer_business_name || o.customer_name}</span>
                        <span className="block text-sm text-navy-900/70 tnum">{o.order_number}, <span className="whitespace-nowrap">placed {dayShort(o.created_at)}{o.paid_in_full && ","}</span>{o.paid_in_full && <> <span className="whitespace-nowrap">paid {dayShort(o.paid_in_full_at)}</span></>}</span>
                      </span>
                      <span className="text-right shrink-0">
                        <span className="price block text-lg leading-tight"><Money value={o.total_amount} /></span>
                        <PaidBadge percent={o.payment_percent} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Loaded>
  );
}
