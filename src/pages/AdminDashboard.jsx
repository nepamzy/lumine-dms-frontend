import { lazy, Suspense, useMemo, useState } from "react";
import { auditHierarchyLinks, listAllOrders, listCustomers, listDistributors } from "../api/admin";
import { getExpiringBatches } from "../api/products";
import { useAuth } from "../context/AuthContext";
import useLoad from "../hooks/useLoad";
import { useUrlState } from "../hooks/useUrlState";
import { owedOn } from "../utils/orderStage";
import { Button, SkeletonRows } from "../components/ui";
import DashShell from "../components/dash/DashShell";
import FindAnything from "../components/admin/FindAnything";
import { makeBook } from "../components/admin/book";
import Customers from "./admin/Customers";
import Expiring from "./admin/Expiring";
import Orders from "./admin/Orders";
import Overview from "./admin/Overview";
import Products from "./admin/Products";
import SalesMonitor from "./admin/SalesMonitor";
import TargetOverview from "./admin/TargetOverview";
import Team from "./admin/Team";
import Trash from "./admin/Trash";
import UnhandledOrders from "./admin/UnhandledOrders";

const AdminMap = lazy(() => import("./admin/AdminMap"));

const TABS = ["overview", "orders", "unhandled", "products", "expiring", "distributors", "salesreps", "customers", "map", "sales-monitor", "target-overview", "trash"];

// Orders, people and stock are loaded once and shared by every section, so
// moving between sections is instant and the counts in the menu always agree
// with the lists behind them.
export default function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useUrlState("tab", "overview", TABS);
  const [finding, setFinding] = useState(false);
  const go = (key) => setTab(key, { fresh: true });

  const orders = useLoad(() => listAllOrders(), [], { every: 60000 });
  const team = useLoad(() => listDistributors(), [], { every: 120000 });
  const customers = useLoad(() => listCustomers(), [], { every: 120000 });
  const batches = useLoad(() => getExpiringBatches(30));
  const audit = useLoad(auditHierarchyLinks);
  const book = useMemo(() => makeBook(customers.data, team.data), [customers.data, team.data]);
  const reloadAll = () => Promise.all([orders, team, customers, audit].map((l) => l.reload()));

  const waiting = (type) => (team.data || []).filter((d) => d.approval_status === "pending" && d.distributor_type === type).length;
  const noRep = (orders.data || []).filter((o) => o.buyerKind === "customer" && !o.distributor_id && o.status !== "cancelled").length;
  const owing = (orders.data || []).filter((o) => owedOn(o) > 0).length;
  const alone = (customers.data || []).filter((c) => !c.assigned_distributor_id).length;
  const broken = (audit.data?.orphanedCustomers?.length || 0) + (audit.data?.orphanedSalesReps?.length || 0);

  const groups = [
    { items: [{ key: "overview", label: "Overview", icon: "house" }] },
    {
      label: "Orders",
      items: [
        { key: "orders", label: "All orders", icon: "receipt", count: noRep, alert: true },
        { key: "unhandled", label: "Unhandled orders", icon: "hand-coins", count: owing },
      ],
    },
    {
      label: "People",
      items: [
        { key: "distributors", label: "Distributors", icon: "storefront", count: waiting("distributor"), alert: true },
        { key: "salesreps", label: "Sales reps", icon: "identification-badge", count: waiting("sales_rep"), alert: true },
        { key: "customers", label: "Customers", icon: "users", count: alone },
        { key: "map", label: "Map", icon: "map-trifold" },
      ],
    },
    {
      label: "Sales",
      items: [
        { key: "sales-monitor", label: "Sales monitor", icon: "ranking", count: broken, alert: true },
        { key: "target-overview", label: "Target overview", icon: "target" },
      ],
    },
    {
      label: "Stock",
      items: [
        { key: "products", label: "Products", icon: "package" },
        { key: "expiring", label: "Expiring batches", icon: "calendar-blank", count: batches.data?.length || 0, alert: (batches.data || []).some((b) => b.band === "red") },
      ],
    },
    { items: [{ key: "trash", label: "Trash", icon: "trash" }] },
  ];

  return (
    <DashShell
      title={`Hello, ${(user.full_name || "").trim().split(/\s+/)[0]}`}
      intro="Here's how Lumine is doing."
      actions={<Button variant="outline" icon="magnifying-glass" onClick={() => setFinding(true)}>Find a person or order</Button>}
      groups={groups}
      tab={tab}
      onTab={go}
    >
      {tab === "overview" && <Overview orders={orders} team={team} customers={customers} batches={batches} audit={audit} />}
      {tab === "orders" && <Orders orders={orders} team={team} book={book} />}
      {tab === "unhandled" && <UnhandledOrders orders={orders} book={book} />}
      {tab === "distributors" && <Team key="distributor" type="distributor" team={team} customers={customers} orders={orders} />}
      {tab === "salesreps" && <Team key="sales_rep" type="sales_rep" team={team} customers={customers} orders={orders} />}
      {tab === "customers" && <Customers team={team} customers={customers} orders={orders} />}
      {tab === "map" && <Suspense fallback={<SkeletonRows rows={1} className="h-[60vh]" />}><AdminMap book={book} /></Suspense>}
      {tab === "sales-monitor" && <SalesMonitor team={team} audit={audit} />}
      {tab === "target-overview" && <TargetOverview team={team} />}
      {tab === "products" && <Products />}
      {tab === "expiring" && <Expiring batches={batches} />}
      {tab === "trash" && <Trash reloadAll={reloadAll} />}
      {finding && <FindAnything book={book} orders={orders.data} onClose={() => setFinding(false)} />}
    </DashShell>
  );
}
