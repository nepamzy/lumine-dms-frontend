import { useState, lazy, Suspense } from "react";
import Overview from "./admin/Overview";
import Products from "./admin/Products";
import Orders from "./admin/Orders";
import UnhandledOrders from "./admin/UnhandledOrders";
import DistributorTypeList from "./admin/DistributorTypeList";
import Customers from "./admin/Customers";
import ExpiringProductBatchesList from "../components/ExpiringProductBatchesList";
import Trash from "./admin/Trash";
import TargetOverview from "./admin/TargetOverview";
import SalesMonitor from "./admin/SalesMonitor";
import Transfers from "./admin/Transfers";
import { useUrlState } from "../hooks/useUrlState";

const AdminMap = lazy(() => import("./admin/AdminMap"));

const TABS = [
  { key: "overview", label: "Overview", Component: Overview },
  { key: "products", label: "Products", Component: Products },
  { key: "orders", label: "Orders", Component: Orders },
  { key: "transfers", label: "Transfers", Component: Transfers },
  { key: "unhandled", label: "Unhandled Orders", Component: UnhandledOrders },
  {
    key: "distributors",
    label: "Distributors",
    Component: () => <DistributorTypeList distributorType="distributor" label="Distributors" />,
  },
  {
    key: "salesreps",
    label: "Sales Reps",
    Component: () => <DistributorTypeList distributorType="sales_rep" label="Sales Reps" />,
  },
  { key: "customers", label: "Customers", Component: Customers },
  { key: "sales-monitor", label: "Sales Monitor", Component: SalesMonitor },
  { key: "target-overview", label: "Target Overview", Component: TargetOverview },
  { key: "expiring", label: "Expiring Batches", Component: ExpiringProductBatchesList },
  { key: "trash", label: "Trash", Component: Trash },
  {
    key: "map",
    label: "Map",
    Component: () => (
      <Suspense fallback={<p className="text-navy-900/70">Loading map…</p>}>
        <AdminMap />
      </Suspense>
    ),
  },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useUrlState("tab", "overview", TABS.map((t) => t.key));
  const ActiveComponent = TABS.find((t) => t.key === activeTab).Component;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <h1 className="font-display font-bold text-2xl text-navy-900 mb-1">Admin Dashboard</h1>
      <p className="text-navy-900/70 text-sm mb-6">Lumine DMS control center — Bonchris Industry Nig. Ltd</p>

      <div className="flex gap-1 overflow-x-auto border-b border-navy-900/10 mb-8">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === tab.key
                ? "border-gold-500 text-navy-900"
                : "border-transparent text-navy-900/70 hover:text-navy-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <ActiveComponent />
    </div>
  );
}
