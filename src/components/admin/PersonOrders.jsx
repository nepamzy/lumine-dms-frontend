import { useState } from "react";
import { Link } from "react-router-dom";
import { packsText, packUnits } from "../../utils/pricing";
import { prettyName, sizeLabel } from "../../utils/flavours";
import { day } from "../../utils/dates";
import { owedOn } from "../../utils/orderStage";
import { Badge, EmptyState, Icon, SearchBox } from "../ui";
import Money from "../Money";
import { useMore } from "../dash/MoreRows";
import { findIn } from "../dash/OrderBrowser";
import PaidBadge from "../dash/PaidBadge";

// "2 packs Full Cream 50cl, 1½ packs Lite 1 litre". One line can be split over
// several batches on the server, so add those back together first.
export function itemsText(items = []) {
  const lines = new Map();
  items.forEach((i) => {
    const key = `${i.productName}|${i.size || ""}`;
    const line = lines.get(key) || { name: prettyName(i.productName), size: i.size, bottles: 0 };
    line.bottles += Number(i.quantity);
    lines.set(key, line);
  });
  return [...lines.values()]
    .map((l) => (l.size ? `${packsText(l.bottles / packUnits(l.size))} ${l.name} ${sizeLabel(l.size)}` : `${l.bottles.toLocaleString()} bottles ${l.name}`))
    .join(", ");
}

// The orders on somebody's page. `whoOf(order)` names the buyer when the list
// holds other people's orders; `under(order)` adds a line below.
export default function PersonOrders({ orders, whoOf, under, empty = "No orders yet" }) {
  const [q, setQ] = useState("");
  const found = orders.filter((o) => findIn(q, o.order_number, whoOf?.(o), itemsText(o.items)));
  const { visible, more } = useMore(found, 12, q);
  if (orders.length === 0) return <EmptyState icon="receipt" title={empty} />;

  return (
    <>
      {orders.length > 8 && <SearchBox value={q} onChange={setQ} placeholder={whoOf ? "Search a name, yoghurt or order number" : "Search a yoghurt or order number"} className="mb-3" />}
      {found.length === 0 ? (
        <p className="panel p-5 text-[15px]">No orders match “{q}”.</p>
      ) : (
        <ul className="panel divide-y divide-frost-200">
          {visible.map((o) => {
            const who = whoOf?.(o);
            const extra = under?.(o);
            const owed = owedOn(o);
            const cancelled = o.status === "cancelled";
            return (
              <li key={o.id}>
                <Link to={`/orders/${o.id}`} className="flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                  <span className="flex-1 min-w-0">
                    <span className={`block font-bold leading-snug break-words ${who ? "" : "tnum"}`}>{who || o.order_number}</span>
                    <span className="block text-[15px] text-navy-900/70 tnum">{who ? `${o.order_number}, ` : ""}<span className="whitespace-nowrap">{day(o.created_at)}</span></span>
                    {extra && <span className="block text-sm text-navy-900/70">{extra}</span>}
                    {o.items?.length > 0 && <span className="block text-sm text-navy-900/70 mt-0.5">{itemsText(o.items)}</span>}
                  </span>
                  <span className="text-right shrink-0">
                    <span className={`price block text-xl leading-tight ${cancelled ? "text-navy-900/70 line-through" : ""}`}><Money value={o.total_amount} /></span>
                    {cancelled ? <Badge className="mt-1">Cancelled</Badge> : <PaidBadge percent={o.payment_percent} className="mt-1" />}
                    {owed > 0 && Number(o.paid_amount) > 0 && <span className="block text-sm text-navy-900/70 mt-0.5"><Money value={owed} /> left</span>}
                  </span>
                  <Icon name="caret-right" size={18} className="text-navy-900/40" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {more}
    </>
  );
}

// Ordered, paid and left, for the top of somebody's page. Cancelled orders
// don't count.
export function OrderFigures({ orders, paidLabel = "Paid" }) {
  const live = orders.filter((o) => o.status !== "cancelled");
  if (live.length === 0) return null;
  const sum = (key) => live.reduce((s, o) => s + Number(o[key] || 0), 0);
  const figures = [
    [live.length === 1 ? "1 order" : `${live.length} orders`, sum("total_amount")],
    [paidLabel, sum("paid_amount")],
    ["Left to pay", live.reduce((s, o) => s + owedOn(o), 0)],
  ];
  return (
    <dl className="panel grid grid-cols-3 divide-x divide-frost-200 mb-6">
      {figures.map(([label, value]) => (
        <div key={label} className="px-3 sm:px-5 py-4 min-w-0">
          <dt className="text-sm text-navy-900/70">{label}</dt>
          <dd className="price text-xl sm:text-2xl leading-tight break-words"><Money whole value={value} /></dd>
        </div>
      ))}
    </dl>
  );
}
