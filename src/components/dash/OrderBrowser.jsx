import { useMemo } from "react";
import { useUrlState } from "../../hooks/useUrlState";
import { orderStage, owedOn, waitingToLeave } from "../../utils/orderStage";
import { localPhone } from "../../utils/phone";
import { Button, EmptyState, SearchBox } from "../ui";
import OrderRow, { OrderRows } from "./OrderRow";
import { useMore } from "./MoreRows";

const FILTERS = [
  { value: "all", label: "All orders", test: () => true },
  { value: "owing", label: "Not fully paid", test: (o) => owedOn(o) > 0 },
  { value: "placed", label: "Just placed", test: (o) => orderStage(o).key === "placed" },
  { value: "production", label: "In production", test: (o) => orderStage(o).key === "production" },
  { value: "ready", label: "Paid, still to be sent", test: waitingToLeave },
  { value: "transport", label: "On the way", test: (o) => orderStage(o).key === "transport" },
  { value: "received", label: "Received", test: (o) => orderStage(o).key === "received" },
  { value: "cancelled", label: "Cancelled", test: (o) => o.status === "cancelled" },
];

const digits = (s) => localPhone(s).replace(/\D/g, "").replace(/^234/, "0");

// Does any of these contain what was typed? Phone numbers match however either
// side writes them ("+234 803…" finds "0803…").
export const findIn = (text, ...fields) => {
  const q = text.trim().toLowerCase();
  if (!q) return true;
  const number = /^[\d\s+()-]{4,}$/.test(q) ? digits(q) : null;
  return fields.some((f) => {
    const s = String(f || "").toLowerCase();
    return s.includes(q) || (number && digits(s).includes(number));
  });
};

const NONE = [];

// A list of orders with a search box and a "Show" menu that says how many
// orders are at each stage. What's chosen is kept in the address, so Back
// from an order returns to the same list.
//   extraFilters: more choices for the menu, same shape as FILTERS
//   findMore(order): anything else the search should look through
export default function OrderBrowser({ orders, nameOf, underOf, actionOf, extraFilters = NONE, findMore, searchLabel = "Search a name or order number" }) {
  const filters = useMemo(() => [...FILTERS, ...extraFilters], [extraFilters]);
  const [show, setShow] = useUrlState("show", "all", filters.map((f) => f.value));
  const [q, setQ] = useUrlState("q", "");
  const counts = useMemo(() => Object.fromEntries(filters.map((f) => [f.value, orders.filter(f.test).length])), [orders, filters]);
  const filter = filters.find((f) => f.value === show);
  const list = useMemo(
    () => orders.filter((o) => filter.test(o) && findIn(q, o.customer_name, o.order_number, o.sales_rep_name, nameOf?.(o), ...(findMore?.(o) || NONE))),
    [orders, filter, q, nameOf, findMore]
  );
  const { visible, more } = useMore(list, 25, `${show}|${q}`);

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <SearchBox value={q} onChange={setQ} placeholder={searchLabel} className="flex-1" />
        <select aria-label="Which orders to show" value={show} onChange={(e) => setShow(e.target.value)} className="input sm:!w-64 font-semibold">
          {filters.filter((f) => f.value === "all" || f.value === show || counts[f.value] > 0).map((f) => (
            <option key={f.value} value={f.value}>{f.label} ({counts[f.value]})</option>
          ))}
        </select>
      </div>
      {list.length === 0 ? (
        <EmptyState icon="magnifying-glass" title="No orders match" action={<Button variant="outline" onClick={() => { setQ(""); setShow("all"); }}>Show all orders</Button>}>
          Try another name, or show all orders.
        </EmptyState>
      ) : (
        <>
          <OrderRows>
            {visible.map((o) => <OrderRow key={o.id} order={o} name={nameOf?.(o)} under={underOf?.(o)} action={actionOf?.(o)} />)}
          </OrderRows>
          {more}
        </>
      )}
    </div>
  );
}
