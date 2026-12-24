import { discountLadder, naira, packsText } from "../../utils/pricing";

// Distributors: how far this order is from the next price drop. The steps
// count every pack in the order together, whatever the flavour or size.
export default function OrderSteps({ products, totalPacks }) {
  const sample = products?.[0]?.variants?.find((v) => v.priceTiers?.length);
  if (!sample) return null;
  const { tiers, now, next } = discountLadder(sample, totalPacks);
  if (tiers.length === 0) return null;
  const onStep = tiers.find((t) => t.price === now && t.min <= totalPacks);

  return (
    <div className="rounded-card bg-navy-900 text-white p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="text-lg font-bold">
          {totalPacks > 0 ? `${packsText(totalPacks)} in this order` : "Your price drops as your order grows"}
        </p>
        <p className="text-[15px] text-white/85">
          {next ? (
            <>
              Add <strong className="text-gold-500">{packsText(next.packsAway)}</strong> to reach the {next.min}-pack price
            </>
          ) : (
            "You're on the lowest price"
          )}
        </p>
      </div>
      <ol className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${tiers.length}, minmax(0,1fr))` }}>
        {tiers.map((t, i) => {
          const start = i === 0 ? 0 : tiers[i - 1].min;
          const fill = Math.max(0, Math.min(1, (totalPacks - start) / (t.min - start)));
          return (
            <li key={t.min} aria-current={t === onStep ? "step" : undefined}>
              <span className="block h-2 rounded-full bg-white/20 overflow-hidden">
                <span className="block h-full bg-gold-500 rounded-full transition-[width] duration-300" style={{ width: `${fill * 100}%` }} />
              </span>
              <span className={`block mt-1.5 text-[13px] sm:text-[15px] tnum ${t === onStep ? "font-bold text-gold-500" : "text-white/80"}`}>{t.min}+</span>
            </li>
          );
        })}
      </ol>
      {onStep && <p className="sr-only">Current price for the first bottle: {naira(now)} a pack</p>}
    </div>
  );
}
