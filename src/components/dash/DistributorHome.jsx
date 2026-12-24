import { getMyReferral, getPayoutAccountStatus, listHierarchyCustomers, listHierarchySalesReps } from "../../api/distributor";
import { listMyOrders } from "../../api/orders";
import useExpiring from "../../hooks/useExpiring";
import useLoad from "../../hooks/useLoad";
import { useUrlState } from "../../hooks/useUrlState";
import { Button, EmptyState, Notice, SectionTitle, Stat } from "../ui";
import ExpiringBatchesList from "../ExpiringBatchesList";
import PaymentsTab from "../PaymentsTab";
import DashShell from "./DashShell";
import ExpiringSoon from "./ExpiringSoon";
import { HierarchyCustomers, HierarchySalesReps } from "./HierarchyPeople";
import Loaded from "./Loaded";
import OrderBrowser from "./OrderBrowser";
import OrderRow, { OrderRows } from "./OrderRow";
import OwingCard from "./OwingCard";
import PayoutAccount from "./PayoutAccount";
import PlaceOrder from "./PlaceOrder";
import ReferralCard from "./ReferralCard";
import RegisterCustomer from "./RegisterCustomer";
import RegisterSalesRep from "./RegisterSalesRep";

const TABS = ["overview", "orders", "place-order", "payments", "expiring", "customers", "sales-reps", "register-customer", "register-sales-rep", "payout-account"];

// For distributors who buy at distributor prices and can have their own sales
// reps and customers under them.
export default function DistributorHome({ user }) {
  const [tab, setTab] = useUrlState("tab", "overview", TABS);
  const orders = useLoad(listMyOrders, [], { every: 60000 });
  const payout = useLoad(getPayoutAccountStatus);
  const expiring = useExpiring();
  const noAccount = payout.data && !payout.data.configured;
  const go = (key) => setTab(key, { fresh: true });

  const groups = [
    { items: [{ key: "overview", label: "Overview", icon: "house" }] },
    {
      label: "Orders",
      items: [
        { key: "place-order", label: "Place an order", icon: "shopping-cart-simple" },
        { key: "orders", label: "All orders", icon: "receipt" },
        { key: "expiring", label: "Expiring batches", icon: "calendar-blank", count: expiring.soon.length, alert: expiring.urgent },
      ],
    },
    {
      label: "Money",
      items: [
        { key: "payments", label: "Payments", icon: "wallet" },
        { key: "payout-account", label: "Payout account", icon: "bank", count: noAccount ? 1 : 0, alert: true },
      ],
    },
    {
      label: "People",
      items: [
        { key: "customers", label: "Customers", icon: "users" },
        { key: "sales-reps", label: "Sales reps", icon: "identification-badge" },
        { key: "register-customer", label: "Register a customer", icon: "user-plus" },
        { key: "register-sales-rep", label: "Register a sales rep", icon: "handshake" },
      ],
    },
  ];
  const nameOf = (o) => (o.customer_id === user.id ? "Your own order" : o.customer_name);

  return (
    <DashShell
      title={`Hello, ${(user.full_name || "").trim().split(/\s+/)[0]}`}
      intro={user.distributor_business_name ? `${user.distributor_business_name}, Lumine distributor` : "Lumine distributor"}
      actions={tab !== "place-order" && <Button icon="plus" onClick={() => go("place-order")}>Place an order</Button>}
      groups={groups}
      tab={tab}
      onTab={go}
    >
      {tab === "overview" && <Overview user={user} orders={orders} expiring={expiring} noAccount={noAccount} nameOf={nameOf} go={go} />}
      {tab === "place-order" && <PlaceOrder user={user} orders={orders} onRegister={() => go("register-customer")} />}
      {tab === "orders" && (
        <section>
          <SectionTitle title="All orders">Yours, and the ones for customers you look after yourself.</SectionTitle>
          <Loaded from={orders} rowClass="h-[96px]" empty={<NoOrders go={go} />}>{(rows) => <OrderBrowser orders={rows} nameOf={nameOf} />}</Loaded>
        </section>
      )}
      {tab === "payments" && <PaymentsTab />}
      {tab === "expiring" && <ExpiringBatchesList />}
      {tab === "customers" && <HierarchyCustomers onRegister={() => go("register-customer")} />}
      {tab === "sales-reps" && <HierarchySalesReps onRegister={() => go("register-sales-rep")} />}
      {tab === "register-customer" && <RegisterCustomer />}
      {tab === "register-sales-rep" && <RegisterSalesRep />}
      {tab === "payout-account" && <PayoutAccount onChanged={payout.reload} />}
    </DashShell>
  );
}

const NoOrders = ({ go }) => (
  <EmptyState icon="receipt" title="No orders yet" action={<Button onClick={() => go("place-order")}>Place an order</Button>}>
    The more packs in an order, the lower your price for each one.
  </EmptyState>
);

function Overview({ user, orders, expiring, noAccount, nameOf, go }) {
  const referral = useLoad(getMyReferral);
  const customers = useLoad(listHierarchyCustomers);
  const reps = useLoad(listHierarchySalesReps);
  const own = (orders.data || []).filter((o) => o.customer_id === user.id);
  const count = (from) => (from.data ? from.data.length : from.error ? "?" : "…");

  return (
    <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_320px] items-start">
      <div className="flex flex-col gap-7 min-w-0">
        {noAccount && (
          <Notice tone="warning" icon="bank" title="Your customers and sales reps can't pay online yet" action={<Button size="sm" onClick={() => go("payout-account")} className="!min-h-[44px]">Add your bank account</Button>}>
            Tell us which account their payments should go to.
          </Notice>
        )}
        <ExpiringSoon expiring={expiring} own onOpen={() => go("expiring")} />
        <OwingCard orders={own} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Stat label="Customers" icon="users" value={count(customers)} onClick={() => go("customers")} />
          <Stat label="Sales reps" icon="identification-badge" value={count(reps)} onClick={() => go("sales-reps")} />
          <Stat label="Distributors you brought in" icon="handshake" value={referral.data?.referredCount ?? (referral.error ? "?" : "…")} className="col-span-2 sm:col-span-1" />
        </div>
        <section>
          <SectionTitle title="Latest orders" actions={(orders.data || []).length > 0 && <button type="button" onClick={() => go("orders")} className="link text-[15px] min-h-[44px]">All orders</button>} />
          <Loaded from={orders} rowClass="h-[96px]" empty={<NoOrders go={go} />}>
            {(rows) => (
              <OrderRows>{rows.slice(0, 5).map((o) => <OrderRow key={o.id} order={o} name={nameOf(o)} />)}</OrderRows>
            )}
          </Loaded>
        </section>
      </div>
      <aside>{referral.error && !referral.data ? null : <ReferralCard referral={referral.data} kind="distributor" />}</aside>
    </div>
  );
}
