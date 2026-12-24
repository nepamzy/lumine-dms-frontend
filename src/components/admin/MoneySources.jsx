import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon, SearchBox, Segmented } from "../ui";
import Money from "../Money";
import { findIn } from "../dash/OrderBrowser";
import { useMore } from "../dash/MoreRows";
import { personLink, shownName, teamTab } from "./book";

const VIEWS = [
  { value: "state", label: "States" },
  { value: "sales_rep", label: "Sales reps" },
  { value: "distributor", label: "Distributors" },
];
const NOWHERE = "No state saved";
const add = (rows, key) => rows.reduce((s, r) => s + Number(r[key]), 0);
const orderCount = (n) => `${n.toLocaleString()} ${n === 1 ? "order" : "orders"}`;

// A name and its money, with a bar that shows its size against the biggest.
function Amount({ name, value, top, children }) {
  const share = top > 0 ? Math.max(1, (Number(value) / top) * 100) : 0;
  return (
    <>
      <span className="flex items-baseline justify-between gap-4">
        <span className="font-bold group-hover:text-navy-700 min-w-0 break-words">{name}</span>
        <span className="price text-lg"><Money whole value={value} /></span>
      </span>
      <span aria-hidden="true" className="block mt-1.5 h-2 rounded-r-[4px] bg-navy-600" style={{ width: `${share}%` }} />
      <span className="block mt-1.5 text-sm text-navy-900/70">{children}</span>
    </>
  );
}

// Where the money comes from, biggest first: by the state the buyer is in, by
// sales rep or by distributor. A state opens the people there, and a person
// opens their page.
//   rows: one per sales rep or distributor, with orders and money in
//   byState: one per state the buyers are in, with orders and money in
//   people: every customer, sales rep and distributor, as { id, name, kind, state, to }
export default function MoneySources({ rows, byState, people, className = "" }) {
  const [view, setView] = useState("state");
  const [place, setPlace] = useState(null);
  const [q, setQ] = useState("");

  const states = useMemo(
    () => byState.map((s) => ({ state: s.state || NOWHERE, revenue: Number(s.revenue), orders: Number(s.order_count) })).sort((a, b) => b.revenue - a.revenue),
    [byState]
  );
  const open = view === "state" && states.find((s) => s.state === place);
  const team = rows.filter((r) => r.distributor_type === view).sort((a, b) => Number(b.revenue) - Number(a.revenue));
  const source = open ? people.filter((p) => (p.state || NOWHERE) === place) : view === "state" ? states : team;
  const found = source.filter((r) => findIn(q, r.name, r.full_name, r.business_name, r.state));
  const top = Math.max(0, ...source.map((r) => Number(r.revenue) || 0));
  const { visible, more } = useMore(found, 8, `${view}|${place}|${q}`);
  const show = (next, state = null) => { setView(next); setPlace(state); setQ(""); };

  return (
    <section aria-labelledby="money-from" className={`panel p-5 sm:p-6 ${className}`}>
      <h2 id="money-from" className="text-xl">Where the money comes from</h2>
      <Segmented label="Show by" options={VIEWS} value={view} onChange={(next) => show(next)} size="sm" className="mt-3.5 w-full sm:w-auto" />
      {view !== "state" && (
        <p className="mt-3 text-[15px] text-navy-900/75">
          {view === "sales_rep" ? "Orders from their customers, and their own" : "Orders distributors bought for themselves"}: <strong className="text-navy-900"><Money whole value={add(team, "revenue")} /></strong> from {orderCount(add(team, "order_count"))}.
        </p>
      )}
      {open && (
        <>
          <button type="button" onClick={() => show("state")} className="mt-2 flex items-center gap-1.5 font-bold text-navy-700 min-h-[44px]">
            <Icon name="caret-left" size={18} /> All states
          </button>
          <h3 className="text-lg">{open.state}</h3>
          <p className="text-[15px] text-navy-900/75"><strong className="text-navy-900"><Money whole value={open.revenue} /></strong> from {orderCount(open.orders)}. Everyone there:</p>
        </>
      )}
      {source.length > 8 && <SearchBox value={q} onChange={setQ} placeholder={open ? "Search a name" : view === "state" ? "Search a state" : "Search a name or state"} className="mt-3" />}
      {found.length === 0 && <p className="mt-4 text-[15px] text-navy-900/75">{source.length ? `Nothing matches “${q}”.` : open ? "Nobody there has an account now." : "No orders here yet."}</p>}

      <ul className="mt-2 divide-y divide-frost-200">
        {visible.map((r) =>
          open ? (
            <li key={r.id}>
              <Link to={r.to} state={{ inside: true }} className="group flex items-center gap-4 py-3">
                <span className="flex-1 min-w-0">
                  <span className="block font-bold leading-snug break-words group-hover:text-navy-700">{r.name}</span>
                  <span className="block text-sm text-navy-900/70">{r.kind}</span>
                </span>
                <Icon name="caret-right" size={18} className="text-navy-900/40" />
              </Link>
            </li>
          ) : view === "state" ? (
            <li key={r.state}>
              <button type="button" onClick={() => show("state", r.state)} className="group w-full text-left py-3">
                <Amount name={r.state} value={r.revenue} top={top}>{orderCount(r.orders)}</Amount>
              </button>
            </li>
          ) : (
            <li key={r.distributor_id}>
              <Link to={personLink(teamTab(r.distributor_type), r.distributor_id)} state={{ inside: true }} className="group block py-3">
                <Amount name={shownName(r)} value={r.revenue} top={top}>{r.state}, {Number(r.completed_count)} fully paid, {Number(r.pending_count)} not yet</Amount>
              </Link>
            </li>
          )
        )}
      </ul>
      {more}
    </section>
  );
}
