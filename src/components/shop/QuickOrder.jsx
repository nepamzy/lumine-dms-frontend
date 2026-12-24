import { useState } from "react";
import Bottle from "./Bottle";
import PackStepper from "./PackStepper";
import StickyBar from "./StickyBar";
import { Badge, Button } from "../ui";
import { quarterPackUnits } from "../../utils/packSizes";
import { flavourOf, prettyName, sizeLabel } from "../../utils/flavours";
import { naira, packPriceFor, packUnits, packsText } from "../../utils/pricing";

// Every bottle on one list, for people who already know what they want: set
// all the amounts, then add everything with one tap.
export default function QuickOrder({ products, isDistributor, packsInCart, onAddAll }) {
  const [amounts, setAmounts] = useState({}); // variantId -> quarters
  const rows = products.flatMap((p) => p.variants.map((v) => ({ product: p, variant: v })));
  const chosen = rows.filter((r) => amounts[r.variant.id] > 0);
  const packs = chosen.reduce((n, r) => n + amounts[r.variant.id] / 4, 0);
  const priceOf = (v) => packPriceFor(v, isDistributor, packsInCart + packs);
  const total = chosen.reduce((n, r) => n + (priceOf(r.variant) * amounts[r.variant.id]) / 4, 0);

  const addAll = () => {
    const ok = onAddAll(chosen.map((r) => ({ variant: r.variant, productName: r.product.name, quantity: amounts[r.variant.id] * quarterPackUnits(r.variant.size) })));
    if (ok) setAmounts({});
  };

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-3 lg:items-start">
        {products.map((p) => {
          const f = flavourOf(p.name);
          return (
            <section key={p.id} className="panel overflow-hidden">
              <h2 className="px-4 sm:px-5 py-3 text-2xl text-white" style={{ background: f.field }}>{prettyName(p.name)}</h2>
              <ul className="divide-y divide-frost-200">
                {p.variants.map((v) => {
                  const q = amounts[v.id] || 0;
                  const price = priceOf(v);
                  const base = Number(v.packPrice);
                  const off = v.is_available === false;
                  return (
                    <li key={v.id} className="px-3 sm:px-5 py-3 flex items-center gap-3 sm:gap-4 lg:gap-3">
                      <span className="w-7 shrink-0 flex justify-center">
                        <Bottle name={p.name} size={v.size} image={v.image_url || p.image_url || undefined} small alt="" cm="2.5px" className={off ? "opacity-40 grayscale" : ""} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-lg leading-tight">{sizeLabel(v.size)}</p>
                        <p className="text-[14px] sm:text-[15px] text-navy-900/80 tnum leading-snug">
                          {price < base && <s className="mr-1.5 text-navy-900/70">{naira(base)}</s>}
                          <span className="whitespace-nowrap">{naira(price)}</span> <span className="whitespace-nowrap">for {packUnits(v.size)}</span>
                        </p>
                      </div>
                      <p className="hidden sm:block lg:hidden w-28 text-right font-bold tnum" aria-live="polite">{q > 0 ? naira((price * q) / 4) : ""}</p>
                      {off ? (
                        <Badge tone="warning">Not available</Badge>
                      ) : q === 0 ? (
                        <Button variant="quiet" size="sm" icon="plus" className="!min-h-[42px] w-[110px]" aria-label={`Add ${prettyName(p.name)} ${sizeLabel(v.size)}`} onClick={() => setAmounts((a) => ({ ...a, [v.id]: 4 }))}>
                          Add
                        </Button>
                      ) : (
                        <PackStepper size="sm" min={0} quarters={q} onChange={(n) => setAmounts((a) => ({ ...a, [v.id]: n }))} label={`Packs of ${prettyName(p.name)} ${sizeLabel(v.size)}`} />
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      {chosen.length > 0 && (
        <StickyBar total={total} note={`${packsText(packs)}, ${chosen.length} ${chosen.length === 1 ? "kind" : "kinds"}`}>
          <Button onClick={addAll} icon="shopping-cart-simple">Add to cart</Button>
        </StickyBar>
      )}
    </>
  );
}
