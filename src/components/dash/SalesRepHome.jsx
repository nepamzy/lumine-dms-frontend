import { useState } from "react";
import { getMyReferral, listTrackRecordCustomers } from "../../api/distributor";
import { getMyRoute } from "../../api/deliveries";
import { listMyOrders } from "../../api/orders";
import useExpiring from "../../hooks/useExpiring";
import useLoad from "../../hooks/useLoad";
import { useUrlState } from "../../hooks/useUrlState";
import { ageText, owedOn } from "../../utils/orderStage";
import { Button, EmptyState, Notice, SectionTitle, Stat } from "../ui";
import ExpiringBatchesList from "../ExpiringBatchesList";
import Money from "../Money";
import PaymentsTab from "../PaymentsTab";
import CustomerBook from "./CustomerBook";
import DashShell from "./DashShell";
import ExpiringSoon from "./ExpiringSoon";
import Loaded from "./Loaded";
import OrderBrowser from "./OrderBrowser";
import OrderRow, { OrderRows } from "./OrderRow";
import OwingCard from "./OwingCard";
import PlaceOrder from "./PlaceOrder";
import ReferralCard from "./ReferralCard";
import RegisterCustomer from "./RegisterCustomer";
import RemindSheet from "./RemindSheet";
import TodaysRoute from "./TodaysRoute";

const TABS = ["overview", "route", "orders", "payments", "referral", "place-order", "register-customer", "payment-standing", "track-record", "expiring"];

export default function SalesRepHome({ user }) {
  const [tab, setTab] = useUrlState("tab", "overview", TABS);
  const orders = useLoad(listMyOrders, [], { every: 60000 });
  const route = useLoad(getMyRoute);
  const referral = useLoad(getMyReferral);
  const expiring = useExpiring();
  const people = useLoad(listTrackRecordCustomers);
  const deliveries = (route.data || []).filter((d) => d.gps_status !== "delivered" && d.gps_status !== "failed").length;
  const byId = new Map((people.data || []).map((p) => [p.id, p]));
  const mine = (o) => o.customer_id === user.id;
  const nameOf = (o) => (mine(o) ? "Your own order" : byId.get(o.customer_id)?.business_name || o.customer_name);
  const underOf = (o) => (!mine(o) && nameOf(o) !== o.customer_name ? o.customer_name : null);
  const go = (key) => setTab(key, { fresh: true });

  const groups = [
    { items: [{ key: "overview", label: "Overview", icon: "house" }, { key: "route", label: "Today's route", icon: "truck", count: deliveries, hidden: deliveries === 0 && tab !== "route" }] },
    {
      label: "Orders",
      items: [
        { key: "place-order", label: "Place an order", icon: "shopping-cart-simple" },
        { key: "orders", label: "All orders", icon: "receipt" },
        { key: "expiring", label: "Expiring batches", icon: "calendar-blank", count: expiring.soon.length, alert: expiring.urgent },
        { key: "payments", label: "My own payments", icon: "wallet" },
      ],
    },
    {
      label: "Customers",
      items: [
        { key: "payment-standing", label: "Payment standing", icon: "hand-coins" },
        { key: "track-record", label: "Track record", icon: "users" },
        { key: "register-customer", label: "Register a customer", icon: "user-plus" },
        { key: "referral", label: "Referral link", icon: "share-network" },
      ],
    },
  ];

  return (
    <DashShell
      title={`Hello, ${(user.full_name || "").trim().split(/\s+/)[0]}`}
      intro="Sales rep"
      actions={tab !== "place-order" && tab !== "overview" && <Button icon="plus" onClick={() => go("place-order")}>Place an order</Button>}
      groups={groups}
      tab={tab}
      onTab={go}
    >
      {tab === "overview" && <Overview orders={orders} mine={mine} nameOf={nameOf} byId={byId} referral={referral} expiring={expiring} deliveries={deliveries} go={go} />}
      {tab === "route" && <TodaysRoute route={route} />}
      {tab === "place-order" && <PlaceOrder user={user} orders={orders} isRep onRegister={() => go("register-customer")} onReferral={() => go("referral")} />}
      {tab === "orders" && (
        <section>
          <SectionTitle title="All orders">Your customers' orders and your own. Fully paid ones leave this list when the month closes.</SectionTitle>
          <Loaded
            from={orders}
            rowClass="h-[96px]"
            empty={<EmptyState icon="receipt" title="No orders yet" action={<Button onClick={() => go("place-order")}>Place an order</Button>}>Orders your customers place, or you place for them, show here.</EmptyState>}
          >
            {(rows) => <OrderBrowser orders={rows} nameOf={nameOf} underOf={underOf} />}
          </Loaded>
        </section>
      )}
      {tab === "payments" && <PaymentsTab />}
      {tab === "expiring" && <ExpiringBatchesList />}
      {tab === "payment-standing" && <CustomerBook view="standing" user={user} orders={orders} onRegister={() => go("register-customer")} />}
      {tab === "track-record" && <CustomerBook view="record" user={user} orders={orders} onRegister={() => go("register-customer")} />}
      {tab === "register-customer" && <RegisterCustomer />}
      {tab === "referral" && <Referral referral={referral} />}
    </DashShell>
  );
}

function Overview({ orders, mine, nameOf, byId, referral, expiring, deliveries, go }) {
  const [reminding, setReminding] = useState(null);

  return (
    <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_320px] items-start">
      <div className="flex flex-col gap-7 min-w-0">
        <Loaded from={orders} rows={2} rowClass="h-40">
          {(rows) => {
            const owing = rows.filter((o) => !mine(o) && owedOn(o) > 0).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
            const total = owing.reduce((s, o) => s + owedOn(o), 0);
            const buyers = new Set(owing.map((o) => o.customer_id)).size;
            return (
              <>
                {deliveries > 0 && (
                  <Notice tone="info" icon="truck" title={`${deliveries} ${deliveries === 1 ? "delivery" : "deliveries"} to make`} action={<Button size="sm" variant="outline" onClick={() => go("route")}>See today's route</Button>} />
                )}
                <ExpiringSoon expiring={expiring} onOpen={() => go("expiring")} />
                <section aria-label="Still to pay" className="rounded-card bg-navy-900 text-white p-5 sm:p-6">
                  <p className="text-[15px] text-white/85">{total > 0 ? "Your customers still have to pay" : "Nothing left for your customers to pay"}</p>
                  <p className="price text-[2.75rem] sm:text-5xl leading-none mt-1.5"><Money value={total} /></p>
                  <p className="mt-2.5 text-[15px] text-white/85">
                    {total > 0 ? `${buyers} ${buyers === 1 ? "customer has" : "customers have"} money left on an order. They can't order again until it's paid.` : "Everyone can place a new order today."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Button onClick={() => go("place-order")}>Place an order</Button>
                    <Button variant="on-dark" onClick={() => go("register-customer")}>Register a customer</Button>
                  </div>
                </section>

                <OwingCard orders={rows.filter(mine)} quiet />

                {owing.length > 0 && (
                  <section>
                    <SectionTitle title="Customers to remind" actions={<button type="button" onClick={() => go("payment-standing")} className="link text-[15px] min-h-[44px]">Payment standing</button>} />
                    <ul className="panel divide-y divide-frost-200">
                      {owing.slice(0, 5).map((o) => {
                        const person = byId.get(o.customer_id);
                        return (
                          <li key={o.id} className="flex items-center gap-4 p-4 sm:px-5">
                            <div className="flex-1 min-w-0">
                              <p className="font-bold leading-snug break-words">{nameOf(o)}</p>
                              <p className="text-[15px] text-navy-900/75"><strong className="text-navy-900"><Money value={owedOn(o)} /></strong> left, ordered {ageText(o.created_at)}</p>
                            </div>
                            <Button variant="outline" icon="bell" disabled={!person} aria-label={`Remind ${nameOf(o)}`}
                              onClick={() => setReminding({ customer: person, order: { id: o.id, order_number: o.order_number, owed: owedOn(o), canSignIn: o.placed_by_user_id === o.customer_id } })}>
                              Remind
                            </Button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                <section>
                  <SectionTitle title="Latest orders" actions={rows.length > 0 && <button type="button" onClick={() => go("orders")} className="link text-[15px] min-h-[44px]">All orders</button>} />
                  {rows.length === 0 ? (
                    <EmptyState icon="receipt" title="No orders yet">Orders your customers place, or you place for them, show here.</EmptyState>
                  ) : (
                    <OrderRows>
                      {rows.slice(0, 5).map((o) => <OrderRow key={o.id} order={o} name={nameOf(o)} />)}
                    </OrderRows>
                  )}
                </section>
              </>
            );
          }}
        </Loaded>
      </div>
      <aside>{referral.error && !referral.data ? null : <ReferralCard referral={referral.data} kind="rep" />}</aside>
      {reminding && <RemindSheet {...reminding} onClose={() => setReminding(null)} />}
    </div>
  );
}

function Referral({ referral }) {
  return (
    <section className="max-w-2xl">
      <SectionTitle title="Referral link" />
      <Loaded from={referral} rows={1} rowClass="h-56">
        {(r) => (
          <>
            <ReferralCard referral={r} kind="rep" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Stat label="Signed up with your link" value={r.referredCount ?? 0} />
              <Stat label="With you now" value={r.assignedCount ?? 0} />
            </div>
            <p className="mt-3 text-[15px] text-navy-900/75">
              The two can differ. Lumine sometimes gives a customer to another rep who is closer to them, and still keeps the record that you brought them in.
            </p>
          </>
        )}
      </Loaded>
    </section>
  );
}
