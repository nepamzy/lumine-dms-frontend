import { useMemo } from "react";
import wide from "../../assets/fridge/home-wide.webp";
import tall from "../../assets/fridge/home-tall.webp";
import { Button } from "../ui";
import { flavourKey, FLAVOURS } from "../../utils/flavours";
import { naira, packPriceFor, packUnits } from "../../utils/pricing";

// The photo is laid out in three equal columns (one flavour each) and three
// shelves (one size each). These are where each shelf's ticket rail starts and
// ends, as a percentage of the picture's height. They come from the scene the
// picture was made from, so tickets sit exactly on the rails at any screen size.
const COLUMNS = ["full", "lite", "sf"];
const SHELVES = [
  { size: "35cl", top: 0, wide: [22.63, 28.72], tall: [22.18, 28.81] },
  { size: "50cl", top: 28.72, wide: [54.8, 60.89], tall: [54.38, 61.01] },
  { size: "1L", top: 60.89, wide: [93.91, 100], tall: [93.37, 100] },
];

function Ticket({ variant, loading, price }) {
  const was = variant ? Number(variant.packPrice) : 0;
  const special = variant && price < was;
  const off = variant && variant.is_available === false;
  return (
    <span
      className={`max-w-full h-full inline-flex items-center justify-center gap-[0.5em] rounded-ticket px-[0.55em] sm:px-[0.8em] text-navy-900 shadow-ticket ${
        off ? "bg-frost-200" : special ? "bg-gold-500" : "bg-white group-hover:bg-gold-200"
      } transition-colors`}
    >
      {loading ? (
        <span className="skeleton block w-[3.4em] h-[0.9em]" />
      ) : off ? (
        <span className="font-bold text-[max(13px,0.7em)] leading-none whitespace-nowrap">Not available</span>
      ) : (
        <>
          <span className="ticket-size text-[max(13px,0.7em)] font-bold leading-none">{variant.size}</span>{" "}
          <span className="price leading-none">{naira(price)}</span>{" "}
          <span className="ticket-pack text-[max(13px,0.5em)] leading-[1.1] font-semibold text-left whitespace-nowrap">
            pack of{" "}
            <br />
            {packUnits(variant.size)} × {variant.size}
          </span>
        </>
      )}
    </span>
  );
}

function Shelves({ rail, products, isDistributor, totalPacks, onPick, className }) {
  const byKey = useMemo(() => Object.fromEntries((products || []).map((p) => [flavourKey(p.name), p])), [products]);
  return (
    <div className={`absolute inset-0 ${className}`}>
      {SHELVES.map((shelf, s) => {
        const [r0, r1] = shelf[rail];
        const start = s === 0 ? 0 : SHELVES[s - 1][rail][1];
        return COLUMNS.map((key, c) => {
          const product = byKey[key];
          const variant = product?.variants.find((v) => v.size === shelf.size);
          // Loaded, and this one isn't sold any more: leave the bottles, no ticket.
          if (products && !variant) return null;
          const price = variant ? packPriceFor(variant, isDistributor, totalPacks) : 0;
          const name = `${FLAVOURS[key].name} ${shelf.size}`;
          const label = !variant
            ? `${name}, price loading`
            : variant.is_available === false
              ? `${name}, not available right now`
              : `${name}, ${naira(price)}, pack of ${packUnits(shelf.size)} × ${shelf.size}. Choose how many`;
          const railH = r1 - r0;
          return (
            <button
              key={`${key}-${shelf.size}`}
              type="button"
              disabled={!variant}
              onClick={() => onPick(product, variant)}
              aria-label={label}
              className="group absolute rounded-md"
              style={{ left: `${(c * 100) / 3}%`, width: `${100 / 3}%`, top: `${start}%`, height: `${r1 - start}%` }}
            >
              <span aria-hidden="true" className="absolute inset-x-[2%] top-[4%] bottom-0 rounded-lg ring-0 ring-white/0 group-hover:ring-2 group-hover:ring-white/70 group-active:bg-white/10 transition-shadow" />
              <span
                aria-hidden="true"
                className="fridge-rail absolute inset-x-0 flex justify-center text-[clamp(14px,4.7vw,27px)] lg:text-[clamp(20px,1.95vw,34px)] px-[3%]"
                style={{ bottom: `${(railH * 0.11 * 100) / (r1 - start)}%`, height: `${(railH * 0.76 * 100) / (r1 - start)}%` }}
              >
                <Ticket variant={variant} loading={!variant} price={price} />
              </span>
            </button>
          );
        });
      })}
    </div>
  );
}

export default function FridgeHero({ products, isDistributor, totalPacks, onPick, signedIn }) {
  const shared = { products, isDistributor, totalPacks, onPick };
  return (
    <section className="relative overflow-hidden bg-navy-900 text-white lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,min(62vw,calc((100svh-118px)*1.206)))]">
      <div className="relative z-[1] flex flex-col justify-center px-5 sm:px-8 lg:pl-[max(1.5rem,calc((100vw-76rem)/2+1.5rem))] lg:pr-10 pt-9 pb-7 lg:py-12" style={{ background: "radial-gradient(120% 90% at 20% 0%, #1d4bbd 0%, #0f2f86 45%, #0a2357 100%)" }}>
        <h1 className="text-[clamp(3.4rem,17.5vw,5.6rem)] lg:text-[clamp(4.4rem,8.2vw,8.6rem)] leading-[0.86]">
          Fill the
          <br />
          fridge.
        </h1>
        <p className="mt-6 lg:mt-10 text-lg lg:text-xl leading-snug max-w-[25rem]">
          Lumine vanilla yoghurt, made in Kaduna. Order from a quarter pack and get it brought to your door.
        </p>
        <div className="flex flex-wrap gap-3 mt-6 lg:mt-9">
          <Button to="/catalog" size="lg">Shop yoghurt</Button>
          {!signedIn && (
            <Button to="/register" size="lg" variant="on-dark">
              Open an account
            </Button>
          )}
        </div>
        <p className="mt-6 lg:mt-10 text-[15px] text-white/85 max-w-[25rem]">
          <span className="lg:hidden">Tap</span>
          <span className="hidden lg:inline">Click</span> any bottle to order it. Prices are for a full pack: 24 bottles of 35cl or 50cl, 12 of 1 litre.
        </p>
      </div>

      {/* The open fridge. The white edge is its frame. */}
      <div className="relative border-t-[7px] lg:border-t-0 lg:border-l-[9px] border-frost-100">
        <div className="relative z-[1] grid grid-cols-3 h-[38px] lg:h-[46px] bg-navy-950 text-white shadow-[0_6px_14px_rgba(5,20,58,0.35)]">
          {COLUMNS.map((key) => (
            <span key={key} className="font-display font-extrabold text-[17px] sm:text-xl lg:text-2xl flex items-center justify-center">
              {FLAVOURS[key].name}
            </span>
          ))}
        </div>
        <div className="relative aspect-[990/1377] sm:aspect-[1800/1492]">
          <picture>
            <source media="(max-width: 639px)" srcSet={tall} width="990" height="1377" />
            <img src={wide} alt="" width="1800" height="1492" fetchpriority="high" className="absolute inset-0 w-full h-full" />
          </picture>
          <Shelves rail="tall" {...shared} className="sm:hidden" />
          <Shelves rail="wide" {...shared} className="hidden sm:block" />
        </div>
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{ boxShadow: "inset 0 14px 26px -12px rgba(5,20,58,.45), inset 14px 0 26px -16px rgba(5,20,58,.45)" }} />
        <div aria-hidden="true" className="fridge-dark absolute inset-0 bg-navy-950 pointer-events-none" />
      </div>
    </section>
  );
}
