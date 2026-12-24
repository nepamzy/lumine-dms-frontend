import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon, SearchBox, Segmented } from "../ui";
import Money from "../Money";
import { findIn } from "../dash/OrderBrowser";
import { useMore } from "../dash/MoreRows";
import { KINDS, personLink, shownName, teamTab } from "./book";

const VIEWS = [
  { value: "state", label: "States" },
  { value: "sales_rep", label: "Sales reps" },
  { value: "distributor", label: "Distributors" },
];
const add = (rows, key) => rows.reduce((s, r) => s + Number(r[key]), 0);
const orderCount = (n) => `${n.toLocaleString()} ${n === 1 ? "order" : "orders"}`;

function Bar({ value, top }) {
  return <span aria-hidden="true" className="block mt-1.5 h-2 rounded-r-[4px] bg-navy-600" style={{ width: `${top > 0 ? Math.max(1, (value / top) * 100) : 0}%` }} />;
}

// Who and where the money comes from, biggest first: by state, by sales rep
// or by distributor. A state opens its people, and a person opens their page.
//   rows: one per sales rep or distributor, with state, orders and money in
export default function MoneySources({ rows, className = "" }) {
  const [view, setView] = useState("state");
  const [place, setPlace] = useState(null);
  const [q, setQ] = useState("");

  const states = useMemo(() => {
    const by = new Map();
    rows.forEach((r) => {
      const s = by.get(r.state) || { state: r.state || "No state saved", revenue: 0, orders: 0 };
      s.revenue += Number(r.revenue);
      s.orders += Number(r.order_count);
      by.set(r.state, s);
    });
    return [...by.values()].sort((a, b) => b.revenue - a.revenue);
  }, [rows]);

  const people = rows
    .filter((r) => (view === "state" ? (r.state || "No state saved") === place : r.distributor_type === view))
    .sort((a, b) => Number(b.revenue) - Number(a.revenue));
  const listStates = view === "state" && !place;
  const source = listStates ? states : people;
  const found = source.filter((r) => (listStates ? findIn(q, r.state) : findIn(q, r.full_name, r.business_name, r.state)));
  const top = Math.max(0, ...source.map((r) => Number(r.revenue)));
  const { visible, more } = useMore(found, 8, `${view}|${place}|${q}`);
  const change = (next) => { setView(next); setPlace(null); setQ(""); };

  return (
    <section aria-labelledby="money-from" className={`panel p-5 sm:p-6 ${className}`}>
      <h2 id="money-from" className="text-xl">Where the money comes from</h2>
      <Segmented label="Show by" options={VIEWS} value={view} onChange={change} size="sm" className="mt-3.5 w-full sm:w-auto" />
      {view !== "state" && (
        <p className="mt-3 text-[15px] text-navy-900/75">
          {view === "sales_rep" ? "Orders their customers placed" : "Orders distributors bought for themselves"}: <strong className="text-navy-900"><Money whole value={add(people, "revenue")} /></strong> from {orderCount(add(people, "order_count"))}.
        </p>
      )}
      {place && (
        <button type="button" onClick={() => { setPlace(null); setQ(""); }} className="mt-2 flex items-center gap-1.5 font-bold text-navy-700 min-h-[44px]">
          <Icon name="caret-left" size={18} /> All states
        </button>
      )}
      {place && <h3 className="text-lg">{place}</h3>}
      {source.length > 8 && <SearchBox value={q} onChange={setQ} placeholder={listStates ? "Search a state" : "Search a name or state"} className="mt-3" />}
      {found.length === 0 && <p className="mt-4 text-[15px] text-navy-900/75">{source.length ? `Nothing matches “${q}”.` : "No orders here yet."}</p>}

      <ul className="mt-2 divide-y divide-frost-200">
        {listStates
          ? visible.map((s) => (
              <li key={s.state}>
                <button type="button" onClick={() => { setPlace(s.state); setQ(""); }} className="group w-full text-left py-3">
                  <span className="flex items-baseline justify-between gap-4">
                    <span className="font-bold group-hover:text-navy-700">{s.state}</span>
                    <span className="price text-lg"><Money whole value={s.revenue} /></span>
                  </span>
                  <Bar value={s.revenue} top={top} />
                  <span className="block mt-1.5 text-sm text-navy-900/70">{orderCount(s.orders)}</span>
                </button>
              </li>
            ))
          : visible.map((r) => (
              <li key={r.distributor_id}>
                <Link to={personLink(teamTab(r.distributor_type), r.distributor_id)} state={{ inside: true }} className="group block py-3">
                  <span className="flex items-baseline justify-between gap-4">
                    <span className="font-bold group-hover:text-navy-700 min-w-0 break-words">{shownName(r)}</span>
                    <span className="price text-lg"><Money whole value={r.revenue} /></span>
                  </span>
                  <Bar value={Number(r.revenue)} top={top} />
                  <span className="block mt-1.5 text-sm text-navy-900/70">
                    {view === "state" ? KINDS[r.distributor_type] : r.state}, {Number(r.completed_count)} fully paid, {Number(r.pending_count)} not yet
                  </span>
                </Link>
              </li>
            ))}
      </ul>
      {more}
    </section>
  );
}
