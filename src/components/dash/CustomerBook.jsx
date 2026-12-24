import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getCustomerHistoryForRep, listTrackRecordCustomers } from "../../api/distributor";
import useLoad from "../../hooks/useLoad";
import { day } from "../../utils/dates";
import { Badge, Button, EmptyState, Icon, Notice, ProgressBar, SearchBox, SectionTitle } from "../ui";
import Money from "../Money";
import BackLink from "./BackLink";
import ContactButtons from "./ContactButtons";
import Loaded from "./Loaded";
import { findIn } from "./OrderBrowser";
import PaidBadge from "./PaidBadge";
import RemindSheet from "./RemindSheet";
import { orderForLink } from "./RegisterCustomer";

const TIERS = [
  { key: "urgent", title: "Needs attention", hint: "Less than half paid", test: (c) => c.paymentPercent < 50 },
  { key: "progress", title: "In progress", hint: "Half or more paid", test: (c) => c.paymentPercent >= 50 && c.paymentPercent < 100 },
  { key: "settled", title: "Fully paid", hint: "Can order again", test: (c) => c.paymentPercent >= 100 && Number(c.total_owed) > 0 },
  { key: "none", title: "No orders yet", hint: "A good time to call", test: (c) => Number(c.total_owed) <= 0 },
];
const leftFor = (c) => Math.max(0, Number(c.total_owed) - Number(c.total_paid));

// A sales rep's customers, two ways round:
//   standing: who owes most of their orders first
//   record: everyone from A to Z, including people they used to look after
export default function CustomerBook({ view, user, orders, onRegister }) {
  const [params] = useSearchParams();
  const customers = useLoad(listTrackRecordCustomers);
  const [q, setQ] = useState("");
  const person = params.get("person");
  const tab = view === "standing" ? "payment-standing" : "track-record";
  if (person) return <Customer id={person} user={user} orders={orders} backTo={`/distributor?tab=${tab}`} backLabel={view === "standing" ? "Payment standing" : "Track record"} />;

  const row = (c) => {
    const left = leftFor(c);
    const ordered = Number(c.total_owed) > 0;
    return (
      <li key={c.id}>
        <Link to={`/distributor?tab=${tab}&person=${c.id}`} state={{ inside: true }} className="flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
          <span className="flex-1 min-w-0">
            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-bold leading-snug break-words">{c.business_name || c.full_name}</span>
              {!c.currently_assigned && <Badge>No longer with you</Badge>}
            </span>
            <span className="block text-[15px] text-navy-900/70">{c.business_name ? c.full_name : c.phone}</span>
            {ordered && left > 0 && <ProgressBar percent={c.paymentPercent} className="mt-2 max-w-sm" label={`${c.business_name || c.full_name}, paid so far`} />}
          </span>
          <span className="text-right shrink-0">
            {ordered ? (
              <>
                <span className="price block text-xl leading-tight"><Money value={left > 0 ? left : c.total_owed} /></span>
                <span className="block text-sm text-navy-900/70">{left > 0 ? `left, ${Math.floor(c.paymentPercent)}% paid` : "ordered, all paid"}</span>
              </>
            ) : (
              <span className="text-sm text-navy-900/70">No orders</span>
            )}
          </span>
          <Icon name="caret-right" size={18} className="text-navy-900/40" />
        </Link>
      </li>
    );
  };

  return (
    <section>
      <SectionTitle title={view === "standing" ? "Payment standing" : "Track record"}>
        {view === "standing" ? "Who still has money to pay, the least paid first." : "Everyone you look after or used to, from A to Z."}
      </SectionTitle>
      <Loaded
        from={customers}
        rowClass="h-[84px]"
        empty={
          <EmptyState icon="users" title="No customers yet" action={<Button onClick={onRegister}>Register a customer</Button>}>
            Customers who sign up with your link, or who you register yourself, show here.
          </EmptyState>
        }
      >
        {(list) => {
          const found = list.filter((c) => findIn(q, c.full_name, c.business_name, c.phone, c.email));
          return (
            <>
              {list.length > 6 && <SearchBox value={q} onChange={setQ} placeholder="Search your customers" className="mb-4" />}
              {found.length === 0 && <p className="panel p-5 text-[15px]">No customer matches “{q}”.</p>}
              {view === "record" ? (
                found.length > 0 && <ul className="panel divide-y divide-frost-200">{found.map(row)}</ul>
              ) : (
                <div className="flex flex-col gap-7">
                  {TIERS.map((t) => {
                    const people = found.filter(t.test).sort((a, b) => a.paymentPercent - b.paymentPercent || leftFor(b) - leftFor(a));
                    if (people.length === 0) return null;
                    return (
                      <div key={t.key}>
                        <h3 className="text-lg mb-2">
                          {t.title} <span className="font-body font-semibold text-[15px] text-navy-900/70">{people.length} {people.length === 1 ? "customer" : "customers"}. {t.hint}.</span>
                        </h3>
                        <ul className="panel divide-y divide-frost-200">{people.map(row)}</ul>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          );
        }}
      </Loaded>
    </section>
  );
}

// One customer: how to reach them, what they've ordered and what's left.
function Customer({ id, user, orders, backTo, backLabel }) {
  const history = useLoad(() => getCustomerHistoryForRep(id), [id]);
  const [reminding, setReminding] = useState(null);
  const placedByMe = new Set((orders.data || []).filter((o) => o.placed_by_user_id === user.id).map((o) => o.id));

  return (
    <div>
      <BackLink to={backTo}>{backLabel}</BackLink>
      <Loaded from={history} rows={2} rowClass="h-40">
        {({ customer, orders: list }) => {
          const name = customer.business_name || customer.full_name;
          const live = list.filter((o) => o.status !== "cancelled");
          const ordered = live.reduce((s, o) => s + Number(o.total_amount), 0);
          const paid = live.reduce((s, o) => s + Number(o.paid_amount), 0);
          const left = Math.max(0, ordered - paid);
          return (
            <>
              <div className="mt-1 mb-5 flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-2xl sm:text-[1.75rem] leading-tight break-words">{name}</h2>
                  {customer.business_name && <p className="text-navy-900/75">{customer.full_name}</p>}
                  <ContactButtons phone={customer.phone} email={customer.email} className="mt-3" />
                </div>
                {customer.currently_assigned && left <= 0 && <Button to={orderForLink(customer.id, name)} icon="plus">Order for them</Button>}
              </div>
              {!customer.currently_assigned && <Notice className="mb-5">They're no longer with you, so only their fully paid orders show here.</Notice>}
              {live.length > 0 && (
                <dl className="panel grid grid-cols-3 divide-x divide-frost-200 mb-6">
                  {[["Ordered", ordered], ["Paid", paid], ["Left to pay", left]].map(([label, value]) => (
                    <div key={label} className="px-3 sm:px-5 py-4">
                      <dt className="text-sm text-navy-900/70">{label}</dt>
                      <dd className="price text-xl sm:text-2xl leading-tight"><Money value={value} /></dd>
                    </div>
                  ))}
                </dl>
              )}
              {list.length === 0 ? (
                <EmptyState icon="receipt" title="No orders to show">Orders they place, or you place for them, show here.</EmptyState>
              ) : (
                <ul className="flex flex-col gap-3">
                  {list.map((o) => {
                    const owed = o.status === "cancelled" ? 0 : Math.max(0, Number(o.total_amount) - Number(o.paid_amount));
                    return (
                      <li key={o.id} className="panel p-4 sm:p-5 relative hover:border-frost-400 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <Link to={`/orders/${o.id}`} className="font-bold tnum after:absolute after:inset-0 after:rounded-card">{o.order_number}</Link>
                            <p className="text-[15px] text-navy-900/70">{day(o.created_at)}</p>
                          </div>
                          <div className="text-right">
                            <p className="price text-xl leading-tight"><Money value={o.total_amount} /></p>
                            {o.status === "cancelled" ? <Badge className="mt-1.5">Cancelled</Badge> : <PaidBadge percent={o.payment_percent} className="mt-1.5" />}
                          </div>
                        </div>
                        {owed > 0 && (
                          <div className="mt-3 pt-3 border-t border-frost-200 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-[15px]"><strong><Money value={owed} /></strong> left, <Money value={o.paid_amount} /> paid</p>
                            <Button size="sm" icon="bell" className="relative z-10 !min-h-[44px]" onClick={() => setReminding({ id: o.id, order_number: o.order_number, owed, canSignIn: !placedByMe.has(o.id) })}>Remind them</Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {reminding && <RemindSheet customer={customer} order={reminding} onClose={() => setReminding(null)} />}
            </>
          );
        }}
      </Loaded>
    </div>
  );
}
