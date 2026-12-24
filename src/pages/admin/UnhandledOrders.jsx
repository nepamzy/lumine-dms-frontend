import { useState } from "react";
import { Link } from "react-router-dom";
import { useUrlState } from "../../hooks/useUrlState";
import { ageText, owedOn } from "../../utils/orderStage";
import { dayShort } from "../../utils/dates";
import { Button, EmptyState, SearchBox, SectionTitle, Segmented } from "../../components/ui";
import Money from "../../components/Money";
import Loaded from "../../components/dash/Loaded";
import { useMore } from "../../components/dash/MoreRows";
import { findIn } from "../../components/dash/OrderBrowser";
import PaidBadge from "../../components/dash/PaidBadge";
import RemindSheet from "../../components/dash/RemindSheet";
import { orderPeople } from "./Orders";

// Orders still waiting for money: nothing paid yet, or only part of it. The
// ones that have waited longest come first.
export default function UnhandledOrders({ orders, book }) {
  const [filter, setFilter] = useUrlState("ufilter", "all", ["all", "unpaid", "partial"]);
  const [q, setQ] = useUrlState("q", "");
  const [reminding, setReminding] = useState(null);
  const owing = (orders.data || []).filter((o) => owedOn(o) > 0).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const unpaid = owing.filter((o) => Number(o.paid_amount) <= 0);
  const partial = owing.filter((o) => Number(o.paid_amount) > 0);
  const nameOf = (o) => book.get(o.customer_id)?.name || o.customer_name;
  const list = { all: owing, unpaid, partial }[filter].filter((o) => findIn(q, nameOf(o), o.customer_name, o.order_number, o.sales_rep_name, book.get(o.customer_id)?.phone));
  const { visible, more } = useMore(list, 25, `${filter}|${q}`);

  return (
    <section>
      <SectionTitle title="Unhandled orders">Orders that haven't been paid in full. The longest wait is at the top.</SectionTitle>
      <Loaded from={orders} rowClass="h-[84px]">
        {() =>
          owing.length === 0 ? (
            <EmptyState icon="check-circle" title="Every order is paid in full">Orders with money left to pay show here.</EmptyState>
          ) : (
            <>
              <div className="rounded-card bg-navy-900 text-white p-5 sm:p-6 mb-5">
                <p className="text-[15px] text-white/85">Still to be paid</p>
                <p className="price text-[2.75rem] sm:text-5xl leading-none mt-1.5"><Money value={owing.reduce((s, o) => s + owedOn(o), 0)} /></p>
                <p className="mt-2.5 text-[15px] text-white/85">
                  {owing.length} {owing.length === 1 ? "order" : "orders"}: {unpaid.length} not paid at all, {partial.length} partly paid.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <Segmented
                  label="Which orders"
                  value={filter}
                  onChange={setFilter}
                  options={[{ value: "all", label: "All" }, { value: "unpaid", label: "Not paid" }, { value: "partial", label: "Partly paid" }]}
                />
                <SearchBox value={q} onChange={setQ} placeholder="Search a name, phone or order number" className="flex-1" />
              </div>
              {list.length === 0 ? (
                <p className="panel p-5 text-[15px]">No orders match.</p>
              ) : (
                <ul className="panel divide-y divide-frost-200">
                  {visible.map((o) => {
                    const buyer = book.get(o.customer_id);
                    const late = o.payment_due_at && new Date(o.payment_due_at) < Date.now();
                    return (
                      <li key={o.id} className="relative flex flex-wrap items-start sm:items-center gap-x-4 sm:gap-x-5 gap-y-2.5 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                        <div className="flex-1 min-w-0">
                          <Link to={`/orders/${o.id}`} className="font-bold leading-snug break-words after:absolute after:inset-0">{nameOf(o)}</Link>
                          <p className="text-[15px] text-navy-900/75">{orderPeople(o, book)}</p>
                          <p className="text-sm text-navy-900/70 tnum">{o.order_number}, {ageText(o.created_at)}</p>
                          {o.payment_due_at && <p className={`text-sm font-semibold ${late ? "text-status-danger" : "text-status-warning"}`}>{late ? "Was due" : "Due"} by {dayShort(o.payment_due_at)}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="price text-xl leading-tight"><Money value={owedOn(o)} /></p>
                          <p className="text-sm text-navy-900/70 sm:mb-1">left of <Money value={o.total_amount} /></p>
                          <PaidBadge percent={o.paymentPercent} className="max-sm:hidden" />
                        </div>
                        <span className="sm:hidden basis-full h-0" aria-hidden="true" />
                        <PaidBadge percent={o.paymentPercent} className="sm:hidden self-center" />
                        <Button
                          variant="outline"
                          icon="bell"
                          disabled={!buyer}
                          aria-label={`Remind ${nameOf(o)}`}
                          className="relative z-10 max-sm:ml-auto max-sm:!min-h-[44px]"
                          onClick={() => setReminding({ customer: buyer, order: { id: o.id, order_number: o.order_number, owed: owedOn(o), canSignIn: o.placed_by_user_id === o.customer_id } })}
                        >
                          Remind
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {more}
            </>
          )
        }
      </Loaded>
      {reminding && <RemindSheet {...reminding} onClose={() => setReminding(null)} />}
    </section>
  );
}
