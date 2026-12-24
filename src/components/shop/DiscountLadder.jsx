import { discountLadder, naira, packsText } from "../../utils/pricing";
import Icon from "../ui/Icon";

// Distributors only: the price steps for one size and where this order stands.
// The step is set by ALL the packs in the order, whatever the flavour or size.
export default function DiscountLadder({ variant, totalPacks }) {
  const { tiers, now, next } = discountLadder(variant, totalPacks);
  if (tiers.length === 0) return null;
  const rows = [{ min: 0, price: Number(variant.packPrice), base: true }, ...tiers];
  const current = [...rows].reverse().find((r) => r.price === now && r.min <= totalPacks) || rows[0];
  return (
    <div>
      <p className="font-semibold text-[15px]">Your price a pack, by order size</p>
      <ol className="mt-2 flex gap-1.5 scroll-x -mx-1 px-1 pb-1">
        {rows.map((r) => {
          const on = r === current;
          return (
            <li key={r.min} aria-current={on ? "step" : undefined} className={`shrink-0 rounded-ctl px-3 py-2 min-w-[88px] ${on ? "bg-gold-500" : "bg-frost-100"}`}>
              <span className="block text-[13px] text-navy-900/80">{r.base ? "Under 5 packs" : `${r.min}+ packs`}</span>
              <span className="price block text-lg">{naira(r.price)}</span>
            </li>
          );
        })}
      </ol>
      {next && (
        <p className="mt-2 text-[15px] flex gap-2">
          <Icon name="tag" size={18} className="mt-0.5 text-gold-700" />
          <span>
            Add <strong>{packsText(next.packsAway)}</strong> of anything to this order and this size drops to <strong>{naira(next.price)}</strong> a pack.
          </span>
        </p>
      )}
    </div>
  );
}
