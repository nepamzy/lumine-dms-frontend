import { Link } from "react-router-dom";
import { inventoryReport, monthlyRevenue, repRevenueBreakdown, salesReport, userTotals } from "../../api/admin";
import useLoad from "../../hooks/useLoad";
import { owedOn } from "../../utils/orderStage";
import { Notice, Skeleton } from "../../components/ui";
import Money from "../../components/Money";
import Loaded from "../../components/dash/Loaded";
import MoneyByMonth from "../../components/admin/MoneyByMonth";
import MoneySources from "../../components/admin/MoneySources";
import NeedsYou, { todo } from "../../components/admin/NeedsYou";
import OnTheShelf from "../../components/admin/OnTheShelf";
import { KINDS, personLink, shownName, teamTab } from "../../components/admin/book";

// Everybody with an account, for the list of who is in a state.
const everyone = (customers, team) => [
  ...(team || []).filter((d) => d.approval_status === "approved").map((d) => ({ id: d.id, name: shownName(d), kind: KINDS[d.distributor_type], state: d.state, to: personLink(teamTab(d.distributor_type), d.id) })),
  ...(customers || []).map((c) => ({ id: c.id, name: shownName(c), kind: c.assigned_distributor_id ? `Customer, with ${c.assigned_distributor_name || c.assigned_distributor_full_name}` : "Customer, no sales rep yet", state: c.state, to: personLink("customers", c.id) })),
];

// Each part loads by itself, so one slow or failed answer never blanks the rest.
export default function Overview({ orders, team, customers, batches, audit }) {
  const months = useLoad(monthlyRevenue);
  const sales = useLoad(salesReport);
  const stock = useLoad(inventoryReport);
  const sources = useLoad(repRevenueBreakdown);
  const people = useLoad(userTotals);
  const owed = (orders.data || []).reduce((s, o) => s + owedOn(o), 0);
  const items = todo({ orders: orders.data, team: team.data, customers: customers.data, batches: batches.data, audit: audit.data, lowStock: stock.data?.lowStock });
  const failed = [orders, team, customers].find((l) => l.error && l.data === null);

  return (
    <div className="flex flex-col gap-6">
      {failed && <Notice tone="danger" icon="wifi-slash" title="Some of this couldn't load">{failed.error}</Notice>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,23rem)] items-stretch">
        <Loaded from={months} rows={1} rowClass="h-[340px]">
          {(rows) => <MoneyByMonth data={rows} className="max-xl:order-2" />}
        </Loaded>
        <NeedsYou items={items} loading={!failed && (orders.data === null || team.data === null || customers.data === null)} />
      </div>

      <Loaded from={sales} rows={1} rowClass="h-24">
        {(s) => (
          <dl className="panel grid grid-cols-2 lg:grid-cols-4 max-lg:[&>*:nth-child(n+3)]:border-t lg:divide-x divide-frost-200 [&>*]:border-frost-200 max-lg:[&>*:nth-child(even)]:border-l">
            <Figure label="Money in since the start"><Money whole value={s.summary.total_revenue} /></Figure>
            <Figure label="Still to be paid">{orders.data === null ? "…" : <Money whole value={owed} />}</Figure>
            <Figure label="Orders since the start">{Number(s.summary.order_count).toLocaleString()}</Figure>
            <Figure label="Accounts" hint={people.data && (
              <>
                <Link className="link" to="/admin?tab=customers">{people.data.customers} customers</Link>, <Link className="link" to="/admin?tab=distributors">{people.data.distributors} distributors</Link>, <Link className="link" to="/admin?tab=salesreps">{people.data.salesReps} sales reps</Link>
              </>
            )}>{people.data ? people.data.total.toLocaleString() : people.error ? "?" : "…"}</Figure>
          </dl>
        )}
      </Loaded>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,23rem)] items-start">
        <Loaded from={sources} rows={1} rowClass="h-80">
          {(rows) => (
            <Loaded from={sales} rows={1} rowClass="h-80">
              {(s) => <MoneySources rows={rows} byState={s.byState} people={everyone(customers.data, team.data)} />}
            </Loaded>
          )}
        </Loaded>
        {stock.data ? <OnTheShelf stock={stock.data.stockByProduct} low={stock.data.lowStock} sold={sales.data?.byProduct} /> : stock.error ? null : <Skeleton className="h-80 !rounded-card" />}
      </div>
    </div>
  );
}

function Figure({ label, hint, children }) {
  return (
    <div className="px-4 sm:px-5 py-4">
      <dt className="text-sm text-navy-900/70">{label}</dt>
      <dd>
        <span className="price block text-[1.7rem] leading-tight">{children}</span>
        {hint && <span className="block text-sm mt-1 leading-relaxed">{hint}</span>}
      </dd>
    </div>
  );
}
