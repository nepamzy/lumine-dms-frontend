import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getHierarchyCustomerHistory, listHierarchyCustomers, listHierarchySalesReps } from "../../api/distributor";
import useLoad from "../../hooks/useLoad";
import { day } from "../../utils/dates";
import { Badge, Button, EmptyState, Icon, SearchBox, SectionTitle } from "../ui";
import Money from "../Money";
import BackLink from "./BackLink";
import ContactButtons from "./ContactButtons";
import Loaded from "./Loaded";
import { findIn } from "./OrderBrowser";
import PaidBadge from "./PaidBadge";

// Everyone who buys under a distributor, directly or through one of their
// sales reps. Looking only: payments and changes are handled by Lumine.
export function HierarchyCustomers({ onRegister }) {
  const [params] = useSearchParams();
  const person = params.get("person");
  const customers = useLoad(listHierarchyCustomers);
  const [q, setQ] = useState("");
  if (person) return <Customer id={person} known={(customers.data || []).find((c) => c.id === person)} />;

  return (
    <section>
      <SectionTitle title="Customers" actions={<Button size="sm" variant="outline" icon="user-plus" onClick={onRegister} className="!min-h-[44px]">Register a customer</Button>}>
        Everyone under you or one of your sales reps. Lumine handles payments and changes to orders.
      </SectionTitle>
      <Loaded
        from={customers}
        rowClass="h-[76px]"
        empty={<EmptyState icon="users" title="No customers yet" action={<Button onClick={onRegister}>Register a customer</Button>}>Customers you or your sales reps bring in show here.</EmptyState>}
      >
        {(list) => {
          const found = list.filter((c) => findIn(q, c.full_name, c.business_name, c.phone, c.email, c.assigned_rep_name));
          return (
            <>
              {list.length > 6 && <SearchBox value={q} onChange={setQ} placeholder="Search customers" className="mb-3" />}
              {found.length === 0 ? (
                <p className="panel p-5 text-[15px]">No customer matches “{q}”.</p>
              ) : (
                <ul className="panel divide-y divide-frost-200">
                  {found.map((c) => (
                    <li key={c.id}>
                      <Link to={`/distributor?tab=customers&person=${c.id}`} state={{ inside: true }} className="flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                        <span className="flex-1 min-w-0">
                          <span className="block font-bold leading-snug break-words">{c.business_name || c.full_name}</span>
                          <span className="block text-[15px] text-navy-900/70">{[c.business_name && c.full_name, c.phone].filter(Boolean).join(", ")}</span>
                        </span>
                        <span className="text-[15px] text-navy-900/75 text-right">{c.assigned_rep_name ? `with ${c.assigned_rep_name}` : "with you"}</span>
                        <Icon name="caret-right" size={18} className="text-navy-900/40" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </Loaded>
    </section>
  );
}

function Customer({ id, known }) {
  const history = useLoad(() => getHierarchyCustomerHistory(id), [id]);
  return (
    <div>
      <BackLink to="/distributor?tab=customers">Customers</BackLink>
      <Loaded from={history} rows={2} rowClass="h-32">
        {(h) => {
          const c = h.customer || known || {};
          return (
            <>
              <div className="mt-1 mb-5">
                <h2 className="text-2xl sm:text-[1.75rem] leading-tight break-words">{c.business_name || c.full_name || "Customer"}</h2>
                {c.business_name && <p className="text-navy-900/75">{c.full_name}</p>}
                {known?.assigned_rep_name && <p className="text-[15px] text-navy-900/75 mt-1">Looked after by {known.assigned_rep_name}</p>}
                <ContactButtons phone={c.phone} email={c.email} className="mt-3" />
              </div>
              {h.orders.length === 0 ? (
                <EmptyState icon="receipt" title="No orders yet">Their orders show here once they place one.</EmptyState>
              ) : (
                <ul className="panel divide-y divide-frost-200">
                  {h.orders.map((o) => (
                    <li key={o.id}>
                      <Link to={`/orders/${o.id}`} className="flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                        <span className="flex-1 min-w-0">
                          <span className="block font-bold tnum">{o.order_number}</span>
                          <span className="block text-[15px] text-navy-900/70">{day(o.created_at)}</span>
                        </span>
                        <span className="text-right">
                          <span className="price block text-xl leading-tight"><Money value={o.total_amount} /></span>
                          {o.status === "cancelled" ? <Badge className="mt-1">Cancelled</Badge> : <PaidBadge percent={o.payment_percent} className="mt-1" />}
                        </span>
                        <Icon name="caret-right" size={18} className="text-navy-900/40" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </Loaded>
    </div>
  );
}

export function HierarchySalesReps({ onRegister }) {
  const reps = useLoad(listHierarchySalesReps);
  return (
    <section>
      <SectionTitle title="Sales reps" actions={<Button size="sm" variant="outline" icon="user-plus" onClick={onRegister} className="!min-h-[44px]">Register a sales rep</Button>}>
        The people selling for you. Lumine handles changes to their accounts.
      </SectionTitle>
      <Loaded
        from={reps}
        rowClass="h-[120px]"
        empty={<EmptyState icon="identification-badge" title="No sales reps yet" action={<Button onClick={onRegister}>Register a sales rep</Button>}>Add somebody and they can sign in and start selling the same day.</EmptyState>}
      >
        {(list) => (
          <ul className="grid gap-3 xl:grid-cols-2">
            {list.map((r) => (
              <li key={r.id} className="panel p-4 sm:p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-bold text-lg leading-snug break-words">{r.full_name}</p>
                    {r.business_name && <p className="text-[15px] text-navy-900/70">{r.business_name}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="price text-xl leading-tight"><Money value={r.total_revenue} /></p>
                    <p className="text-sm text-navy-900/70">paid in, {Number(r.customer_count)} {Number(r.customer_count) === 1 ? "customer" : "customers"}</p>
                  </div>
                </div>
                <ContactButtons phone={r.phone} email={r.email} className="mt-3.5" />
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}
