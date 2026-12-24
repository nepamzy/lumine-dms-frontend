import Bottle from "./Bottle";
import PriceTicket from "./PriceTicket";
import Icon from "../ui/Icon";
import { flavourOf, prettyName, sizeLabel } from "../../utils/flavours";
import { naira, packPriceFor, packUnits, packsText } from "../../utils/pricing";

// How many bottles of each size stand side by side: one on phones, two on
// tablets, three on desktops. It's the same picture repeated, so a full shelf
// costs no extra data.
const FACINGS = ["", "hidden sm:block", "hidden lg:block"];

function SizeGroup({ product, variant, price, was, inCart, onPick, eager, dim }) {
  const off = variant.is_available === false;
  const label = off
    ? `${prettyName(product.name)} ${sizeLabel(variant.size)}, not available right now`
    : `${prettyName(product.name)} ${sizeLabel(variant.size)}, ${naira(price)} for a pack of ${packUnits(variant.size)}. Choose how many`;
  return (
    <button type="button" onClick={() => onPick(product, variant)} aria-label={label} className="group flex flex-col items-center min-w-0 rounded-lg">
      <span className={`flex items-end justify-center gap-[calc(0.55*var(--cm))] ${off ? "opacity-45 grayscale" : ""} ${dim ? "opacity-60" : ""}`}>
        {FACINGS.map((cls, i) => (
          <span key={i} className={`relative ${cls}`}>
            <span aria-hidden="true" className="absolute left-1/2 -translate-x-1/2 bottom-[-0.35em] w-[112%] h-[0.8em] rounded-[50%] bg-navy-950/55 blur-[5px]" />
            <Bottle
              name={product.name}
              size={variant.size}
              image={variant.image_url || product.image_url || undefined}
              cm="var(--cm)"
              eager={eager}
              alt=""
              className={`relative transition-transform duration-200 ease-out ${i === 1 || (i === 0) ? "group-hover:-translate-y-1.5 group-active:translate-y-0" : ""}`}
            />
          </span>
        ))}
      </span>
      <span className="sr-only">{label}</span>
    </button>
  );
}

function TicketCell({ product, variant, price, was, inCart, onPick, loading }) {
  const off = variant.is_available === false;
  return (
    <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => onPick(product, variant)} className="w-full max-w-[210px] mx-auto flex flex-col gap-2 group">
      <PriceTicket size={variant.size} price={price} was={was} unavailable={off} loading={loading} />
      {!off && (
        <span
          className={`w-full inline-flex items-center justify-center gap-1.5 rounded-ctl min-h-[44px] font-bold text-[14px] sm:text-[15px] transition-colors ${
            inCart ? "bg-white text-navy-900" : "bg-navy-950/55 text-white border border-white/30 group-hover:bg-white group-hover:text-navy-900"
          }`}
        >
          <Icon name={inCart ? "check" : "plus"} size={16} />
          {inCart ? `${packsText(inCart).replace(/ packs?$/, "")} in cart` : "Add"}
        </span>
      )}
    </button>
  );
}

// One flavour, one fridge shelf: bottles to scale, price tickets on the edge.
export default function Shelf({ product, isDistributor = false, totalPacks = 0, cartPacks = {}, onPick, eager = false, showTitle = true, titleAs: Title = "h2", headerRight, ticketsLoading = false }) {
  const f = flavourOf(product.name);
  const variants = product.variants;
  const cols = variants.map((v) => (v.size === "1L" ? "1.18fr" : "1fr")).join(" ");
  const priced = variants.map((v) => {
    const price = packPriceFor(v, isDistributor, Math.max(totalPacks, 0));
    return { v, price, was: Number(v.packPrice) };
  });

  return (
    <section
      aria-label={`${prettyName(product.name)} yoghurt`}
      className="relative overflow-hidden rounded-[20px] text-white [--cm:3.35vw] sm:[--cm:1.85vw] lg:[--cm:min(1.08vw,13.5px)]"
      style={{ background: f.field }}
    >
      <div className="relative pt-5 sm:pt-7 px-3 sm:px-8">
        {showTitle && (
          <div className="absolute left-4 sm:left-8 top-4 sm:top-6 right-4 z-[1] flex items-start justify-between gap-4 pointer-events-none">
            <Title className="text-[2rem] sm:text-5xl leading-none drop-shadow-[0_2px_10px_rgba(5,20,58,0.35)]">{prettyName(product.name)}</Title>
            {headerRight}
          </div>
        )}
        <div className="grid items-end gap-x-2 sm:gap-x-6" style={{ gridTemplateColumns: cols, minHeight: "calc(29 * var(--cm))" }}>
          {priced.map(({ v, price, was }) => (
            <SizeGroup key={v.id} product={product} variant={v} price={price} was={was} inCart={cartPacks[v.id]} onPick={onPick} eager={eager} />
          ))}
        </div>
      </div>
      <div className="shelf-lip relative" aria-hidden="true" />
      <div className="bg-navy-950/35 px-3 sm:px-8 pt-2.5 pb-4 sm:pt-3 sm:pb-5">
        <div className="grid gap-x-2 sm:gap-x-6" style={{ gridTemplateColumns: cols }}>
          {priced.map(({ v, price, was }) => (
            <TicketCell key={v.id} product={product} variant={v} price={price} was={was} inCart={cartPacks[v.id]} onPick={onPick} loading={ticketsLoading} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function ShelfSkeleton() {
  return (
    <div className="rounded-[20px] bg-frost-200 overflow-hidden [--cm:3.35vw] sm:[--cm:1.85vw] lg:[--cm:min(1.08vw,13.5px)]" role="status" aria-label="Loading the shelf">
      <div className="px-3 sm:px-8 pt-7 grid grid-cols-3 items-end gap-6" style={{ minHeight: "calc(31 * var(--cm))" }}>
        {[17, 20, 26].map((h) => (
          <span key={h} className="skeleton mx-auto w-1/2 !rounded-t-[30px]" style={{ height: `calc(${h} * var(--cm))` }} />
        ))}
      </div>
      <div className="shelf-lip" />
      <div className="px-3 sm:px-8 py-4 grid grid-cols-3 gap-2 sm:gap-6">
        {[0, 1, 2].map((i) => <span key={i} className="skeleton h-[118px] w-full max-w-[210px] mx-auto" />)}
      </div>
    </div>
  );
}
