import { flavourOf, byFlavour, prettyName } from "../../utils/flavours";
import { Icon } from "../ui";
import Money from "../Money";
import Bottle from "../shop/Bottle";

const n = (v) => Number(v || 0).toLocaleString();

// Each flavour standing on the shelf: how many bottles are in stock, and how
// much of it people have ordered since the start.
export default function OnTheShelf({ stock, sold, low, className = "" }) {
  const lowIds = new Set((low || []).map((p) => p.id));
  const bySku = new Map((sold || []).map((s) => [s.sku, s]));
  const list = [...stock].sort(byFlavour);
  const shown = list.slice(0, 4);
  return (
    <section aria-labelledby="on-the-shelf" className={`panel overflow-hidden ${className}`}>
      <h2 id="on-the-shelf" className="text-xl px-5 pt-5">On the shelf</h2>
      <div className="mt-4 px-3 grid" style={{ gridTemplateColumns: `repeat(${shown.length}, minmax(0, 1fr))` }}>
        {shown.map((p) => (
          <span key={p.id} className="flex justify-center items-end rounded-t-ctl pt-3" style={{ background: flavourOf(p.name).tint }}>
            <Bottle name={p.name} size="50cl" cm="5.4px" small alt="" />
          </span>
        ))}
      </div>
      <div className="shelf-lip" aria-hidden="true" />
      <ul className="divide-y divide-frost-200">
        {list.map((p) => {
          const s = bySku.get(p.sku);
          return (
            <li key={p.id} className="px-5 py-3">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-bold">{prettyName(p.name)}</span>
                <span className={`text-[15px] font-semibold inline-flex items-center gap-1 ${lowIds.has(p.id) ? "text-status-danger" : ""}`}>
                  {lowIds.has(p.id) && <Icon name="warning-circle" size={16} />}
                  {n(p.total_stock)} in stock
                </span>
              </p>
              <p className="text-sm text-navy-900/70 mt-0.5">{s ? <>{n(s.units_sold)} bottles ordered so far, worth about <Money value={Math.round(s.revenue / 100) * 100} /></> : "Not ordered yet"}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
