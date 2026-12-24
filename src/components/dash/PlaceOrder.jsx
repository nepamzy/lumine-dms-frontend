import { useState } from "react";
import { listMyCustomers } from "../../api/distributor";
import useLoad from "../../hooks/useLoad";
import { owedOn } from "../../utils/orderStage";
import { SALES_REP_MAX_PACKS } from "../../utils/orderRules";
import { Button, EmptyState, Icon, SearchBox, SectionTitle } from "../ui";
import Money from "../Money";
import Loaded from "./Loaded";
import { findIn } from "./OrderBrowser";
import { orderForLink } from "./RegisterCustomer";
import RemindSheet from "./RemindSheet";

// Pick who the order is for. Anyone with money still owing is shown with what
// they owe, because the server won't take a new order from them until it's paid.
export default function PlaceOrder({ user, orders, isRep, onRegister, onReferral }) {
  const customers = useLoad(listMyCustomers);
  const [q, setQ] = useState("");
  const [reminding, setReminding] = useState(null);
  const rows = orders.data || [];
  const owingFor = (id) => rows.filter((o) => o.customer_id === id && owedOn(o) > 0).sort((a, b) => new Date(a.created_at) - new Date(b.created_at))[0];
  const mine = owingFor(user.id);

  return (
    <div className="flex flex-col gap-8">
      <section className="panel p-5 sm:p-6 flex flex-wrap items-center gap-x-5 gap-y-4">
        <Icon name="user-circle" size={34} className="text-navy-700" />
        <div className="flex-1 min-w-[13rem]">
          <h2 className="text-xl">Order for yourself</h2>
          <p className="text-[15px] text-navy-900/75 mt-0.5">
            {mine ? (
              <><Money value={owedOn(mine)} /> is left on {mine.order_number}. Finish paying it before you order again.</>
            ) : isRep ? (
              `Paid in full upfront, up to ${SALES_REP_MAX_PACKS} packs in one order.`
            ) : (
              "At your distributor prices. The more packs in the order, the less each one costs."
            )}
          </p>
        </div>
        {mine ? <Button variant="outline" to={`/orders/${mine.id}?pay=1`}>Pay it now</Button> : <Button to="/catalog">Open the shop</Button>}
      </section>

      <section>
        <SectionTitle title="Order for a customer" actions={<Button size="sm" variant="outline" icon="user-plus" onClick={onRegister} className="!min-h-[44px]">Register a customer</Button>}>
          The order goes in their name and shows on their account.
        </SectionTitle>
        <Loaded
          from={customers}
          rowClass="h-[72px]"
          empty={
            <EmptyState icon="users" title="No customers yet" action={<div className="flex flex-wrap justify-center gap-2.5"><Button onClick={onRegister}>Register a customer</Button>{onReferral && <Button variant="outline" onClick={onReferral}>Share your link</Button>}</div>}>
              Customers who sign up with your link, or who you register yourself, show here.
            </EmptyState>
          }
        >
          {(list) => {
            const found = list.filter((c) => findIn(q, c.full_name, c.business_name, c.phone, c.email));
            return (
              <>
                {list.length > 6 && <SearchBox value={q} onChange={setQ} placeholder="Search your customers" className="mb-3" />}
                {found.length === 0 ? (
                  <p className="panel p-5 text-[15px]">No customer matches “{q}”.</p>
                ) : (
                  <ul className="panel divide-y divide-frost-200">
                    {found.map((c) => {
                      const owing = owingFor(c.id);
                      const name = c.business_name || c.full_name;
                      return (
                        <li key={c.id} className="flex items-center gap-4 p-4 sm:px-5">
                          <div className="flex-1 min-w-0">
                            <p className="font-bold leading-snug break-words">{name}</p>
                            <p className="text-[15px] text-navy-900/70 break-words">{c.business_name ? c.full_name : c.phone}</p>
                            {owing && <p className="text-[15px] font-semibold text-status-danger mt-0.5"><Money value={owedOn(owing)} /> to pay before a new order</p>}
                          </div>
                          {!owing ? (
                            <Button variant="navy" to={orderForLink(c.id, name)} aria-label={`Order for ${name}`}>Order</Button>
                          ) : isRep ? (
                            <Button variant="outline" icon="bell" aria-label={`Remind ${name}`} onClick={() => setReminding({ customer: c, order: { id: owing.id, order_number: owing.order_number, owed: owedOn(owing), canSignIn: owing.placed_by_user_id === owing.customer_id } })}>Remind</Button>
                          ) : (
                            <Button variant="outline" to={`/orders/${owing.id}`}>See order</Button>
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
      </section>
      {reminding && <RemindSheet {...reminding} onClose={() => setReminding(null)} />}
    </div>
  );
}
