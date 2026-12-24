import { useState } from "react";
import Bottle from "../shop/Bottle";
import ProfitCalculator from "../shop/ProfitCalculator";
import { Button, Segmented, Skeleton } from "../ui";
import { flavourOf, prettyName, sizeLabel } from "../../utils/flavours";
import { packPriceFor } from "../../utils/pricing";

// For shops: what a pack would earn at the price they sell for.
export default function ProfitSection({ products, isDistributor, totalPacks, onPick }) {
  const [productId, setProductId] = useState(null);
  const [size, setSize] = useState("50cl");
  const product = products?.find((p) => p.id === productId) || products?.[0];
  const variant = product?.variants.find((v) => v.size === size) || product?.variants[0];
  const f = flavourOf(product?.name);

  return (
    <section className="max-w-page mx-auto px-5 sm:px-6 py-14 lg:py-20 grid gap-8 lg:gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
      <div>
        <h2 className="text-4xl lg:text-5xl leading-[0.98]">Selling it on? Work out your profit first.</h2>
        <p className="mt-4 text-lg text-navy-900/80 max-w-[30rem]">
          Pick a bottle, type the price on your own shelf, and see what each pack puts in your pocket.
        </p>
      </div>

      <div className="panel overflow-hidden grid sm:grid-cols-[180px_1fr]">
        <div className="relative flex items-end justify-center pt-6 h-[210px] sm:h-auto transition-[background] duration-300" style={{ background: f.field }}>
          {variant && <Bottle name={product.name} size={variant.size} alt="" className="h-[180px] sm:h-[290px] w-auto -mb-1" />}
        </div>
        <div className="p-5 sm:p-6 flex flex-col gap-4">
          {!variant ? (
            <>
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-28" />
            </>
          ) : (
            <>
              <Segmented label="Flavour" options={products.map((p) => ({ value: p.id, label: prettyName(p.name) }))} value={product.id} onChange={setProductId} className="w-full" size="sm" />
              <Segmented label="Bottle size" options={product.variants.map((v) => ({ value: v.size, label: sizeLabel(v.size) }))} value={variant.size} onChange={setSize} className="w-full" size="sm" />
              <ProfitCalculator size={variant.size} packPrice={packPriceFor(variant, isDistributor, totalPacks)} compact />
              <Button variant="navy" onClick={() => onPick(product, variant)}>
                Order {prettyName(product.name)} {sizeLabel(variant.size)}
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
