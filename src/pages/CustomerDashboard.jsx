import { listMyOrders } from "../api/orders";
import { useAuth } from "../context/AuthContext";
import useExpiring from "../hooks/useExpiring";
import useLoad from "../hooks/useLoad";
import { useOrderAgain } from "../hooks/useOrderAgain";
import { useUrlState } from "../hooks/useUrlState";
import { owedOn } from "../utils/orderStage";
import { Button, EmptyState } from "../components/ui";
import DashShell from "../components/dash/DashShell";
import ExpiringSoon from "../components/dash/ExpiringSoon";
import Loaded from "../components/dash/Loaded";
import MyOrderCard from "../components/dash/MyOrderCard";
import OwingCard from "../components/dash/OwingCard";
import { useMore } from "../components/dash/MoreRows";
import PaymentsTab from "../components/PaymentsTab";
import ExpiringBatchesList from "../components/ExpiringBatchesList";


export default function CustomerDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useUrlState("tab", "orders", ["orders", "payments", "expiring"]);
  const expiring = useExpiring();
  const first = (user?.full_name || "").trim().split(/\s+/)[0];

  return (
    <DashShell
      title={first ? `Hello, ${first}` : "Your orders"}
      intro={user?.customer_business_name}
      actions={<Button to="/catalog" icon="plus">New order</Button>}
      groups={[
        {
          items: [
            { key: "orders", label: "Orders", icon: "receipt" },
            { key: "payments", label: "Payments", icon: "wallet" },
            { key: "expiring", label: "Expiring batches", icon: "calendar-blank", count: expiring.soon.length, alert: expiring.urgent },
          ],
        },
      ]}
      tab={tab}
      onTab={setTab}
    >
      {tab === "orders" && (
        <>
          <ExpiringSoon expiring={expiring} own onOpen={() => setTab("expiring")} className="mb-5" />
          <Orders />
        </>
      )}
      {tab === "payments" && <PaymentsTab />}
      {tab === "expiring" && <ExpiringBatchesList />}
    </DashShell>
  );
}

function Orders() {
  const orders = useLoad(listMyOrders, [], { every: 60000 });
  return (
    <Loaded
      from={orders}
      rowClass="h-[134px]"
      empty={
        <EmptyState icon="receipt" title="No orders yet" action={<Button to="/catalog">Open the shop</Button>}>
          Your first order can be as small as a quarter pack. You can follow it here once it's placed.
        </EmptyState>
      }
    >
      {(rows) => <OrderList rows={rows} />}
    </Loaded>
  );
}

function OrderList({ rows }) {
  const again = useOrderAgain();
  const { visible, more } = useMore(rows, 15);
  const owing = rows.some((o) => owedOn(o) > 0);
  return (
    <div className={owing ? "grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] items-start" : "max-w-3xl"}>
      {owing && <OwingCard orders={rows} className="lg:order-2 lg:sticky lg:top-24" />}
      <div>
        <ul className="flex flex-col gap-3">
          {visible.map((o) => <MyOrderCard key={o.id} order={o} again={again} />)}
        </ul>
        {more}
      </div>
    </div>
  );
}
