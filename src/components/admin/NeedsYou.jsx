import { Link } from "react-router-dom";
import { orderStage, owedOn, waitingToLeave } from "../../utils/orderStage";
import { prettyName } from "../../utils/flavours";
import { Icon, SkeletonRows } from "../ui";
import Money from "../Money";
import { hasBank, personLink, shownName, teamTab } from "./book";

const DAYS = 86_400_000;
const many = (n, one, more) => `${n.toLocaleString()} ${n === 1 ? one : more}`;

// What an admin should deal with today, most pressing first. Each line opens
// the place where it's done. A line only shows when there's something in it.
export function todo({ orders, team, customers, batches, audit, lowStock }) {
  const list = [];
  const add = (when, item) => when && list.push(item);

  ["distributor", "sales_rep"].forEach((type) => {
    const waiting = (team || []).filter((d) => d.approval_status === "pending" && d.distributor_type === type);
    const what = type === "distributor" ? ["distributor is", "distributors are"] : ["sales rep is", "sales reps are"];
    add(waiting.length > 0, {
      key: `approve-${type}`,
      icon: "user-plus",
      title: `${many(waiting.length, ...what)} waiting for approval`,
      text: waiting.slice(0, 2).map(shownName).join(", ") + (waiting.length > 2 ? ` and ${waiting.length - 2} more` : ""),
      to: `/admin?tab=${teamTab(type)}`,
    });
  });

  const recent = (orders || []).filter((o) => waitingToLeave(o) && Date.now() - new Date(o.created_at) < 30 * DAYS);
  add(recent.length > 0, {
    key: "ready",
    icon: "truck",
    title: recent.length === 1 ? "1 paid order hasn't left yet" : `${recent.length} paid orders haven't left yet`,
    text: "Placed in the last 30 days",
    to: "/admin?tab=orders&show=ready",
  });

  const noRep = (orders || []).filter((o) => o.buyerKind === "customer" && !o.distributor_id && orderStage(o).key !== "cancelled");
  add(noRep.length > 0, {
    key: "order-rep",
    icon: "identification-badge",
    title: `${many(noRep.length, "order has", "orders have")} no sales rep`,
    text: "Choose who looks after it",
    to: "/admin?tab=orders&show=norep",
  });

  const late = (orders || []).filter((o) => o.payment_due_at && owedOn(o) > 0 && new Date(o.payment_due_at) < Date.now());
  add(late.length > 0, {
    key: "late",
    icon: "clock",
    title: `${many(late.length, "delivered order is", "delivered orders are")} past the day to finish paying`,
    text: <><Money whole value={late.reduce((s, o) => s + owedOn(o), 0)} /> still to come</>,
    to: "/admin?tab=unhandled&ufilter=partial",
  });

  const owing = (orders || []).filter((o) => owedOn(o) > 0);
  add(owing.length > 0, {
    key: "owing",
    icon: "hand-coins",
    title: `${many(owing.length, "order isn't", "orders aren't")} fully paid`,
    text: <><Money whole value={owing.reduce((s, o) => s + owedOn(o), 0)} /> still to come</>,
    to: "/admin?tab=unhandled",
  });

  const alone = (customers || []).filter((c) => !c.assigned_distributor_id);
  add(alone.length > 0, {
    key: "customer-rep",
    icon: "users",
    title: `${many(alone.length, "customer has", "customers have")} no sales rep`,
    text: alone.slice(0, 2).map(shownName).join(", ") + (alone.length > 2 ? ` and ${alone.length - 2} more` : ""),
    to: "/admin?tab=customers&with=nobody",
  });

  const broken = [...(audit?.orphanedCustomers || []), ...(audit?.orphanedSalesReps || [])];
  add(broken.length > 0, {
    key: "links",
    icon: "warning",
    title: `${many(broken.length, "person is", "people are")} still with somebody who left`,
    text: "Give them to somebody else",
    to: "/admin?tab=sales-monitor",
  });

  const noBank = (team || []).filter(
    (d) =>
      d.distributor_type === "distributor" && d.approval_status === "approved" && !hasBank(d) &&
      ((customers || []).some((c) => c.assigned_distributor_id === d.id) || team.some((r) => r.registered_by_distributor_id === d.id))
  );
  add(noBank.length > 0, {
    key: "bank",
    icon: "bank",
    title: noBank.length === 1 ? `${shownName(noBank[0])} has no bank account yet` : `${noBank.length} distributors have no bank account yet`,
    text: "Customers under them can't pay online",
    to: noBank.length === 1 ? personLink("distributors", noBank[0].id) : "/admin?tab=distributors",
  });

  add((batches || []).length > 0, {
    key: "expiring",
    icon: "calendar-blank",
    title: `${many((batches || []).length, "batch is", "batches are")} close to the expiry date`,
    text: batches?.[0] && `${prettyName(batches[0].product_name)} first, ${many(Math.max(0, batches[0].daysRemaining), "day", "days")} left`,
    to: "/admin?tab=expiring",
  });

  add((lowStock || []).length > 0, {
    key: "stock",
    icon: "package",
    title: `${(lowStock || []).map((p) => prettyName(p.name)).join(" and ")} ${lowStock?.length === 1 ? "is" : "are"} running low`,
    text: (lowStock || []).map((p) => `${Number(p.total_stock).toLocaleString()} bottles left`).join(", "),
    to: "/admin?tab=products",
  });
  return list;
}

export default function NeedsYou({ items, loading, className = "" }) {
  return (
    <section aria-labelledby="needs-you" className={`panel overflow-hidden ${className}`}>
      <h2 id="needs-you" className="text-xl px-5 pt-5 pb-3">Needs you</h2>
      {loading ? (
        <div className="px-5 pb-5"><SkeletonRows rows={3} className="h-14" /></div>
      ) : items.length === 0 ? (
        <p className="px-5 pb-6 flex items-center gap-3 text-[15px]">
          <Icon name="check-circle-fill" size={28} className="text-status-success" /> Nothing is waiting for you. Well done.
        </p>
      ) : (
        <ul className="divide-y divide-frost-200 border-t border-frost-200">
          {items.map((i) => (
            <li key={i.key}>
              <Link to={i.to} className="flex items-center gap-3.5 px-5 py-3.5 hover:bg-frost-50 transition-colors">
                <span className="shrink-0 w-10 h-10 rounded-full bg-gold-200 text-navy-900 inline-flex items-center justify-center"><Icon name={i.icon} size={21} /></span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bold leading-snug">{i.title}</span>
                  {i.text && <span className="block text-[15px] text-navy-900/70 leading-snug mt-0.5 break-words">{i.text}</span>}
                </span>
                <Icon name="caret-right" size={18} className="text-navy-900/40" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
