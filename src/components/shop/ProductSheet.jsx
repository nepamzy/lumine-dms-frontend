import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Modal from "../ui/Modal";
import Icon from "../ui/Icon";
import Button, { IconButton } from "../ui/Button";
import Bottle from "./Bottle";
import Crate from "./Crate";
import PackStepper from "./PackStepper";
import ProfitCalculator from "./ProfitCalculator";
import DiscountLadder from "./DiscountLadder";
import { quarterPackUnits } from "../../utils/packSizes";
import { flavourOf, prettyName, sizeLabel } from "../../utils/flavours";
import { naira, packPriceFor, packUnits, packsText } from "../../utils/pricing";

const CHIPS = [1, 2, 4, 8, 20];
const CHIP_LABEL = { 1: "¼", 2: "½", 4: "1", 8: "2", 20: "5", 40: "10" };

// Pick a size, fill the crate, add to cart.
export default function ProductSheet({ product, variant, onClose, onAdd, isDistributor = false, packsInCart = 0 }) {
  const [variantId, setVariantId] = useState(variant.id);
  const [quarters, setQuarters] = useState(1);
  const [showProfit, setShowProfit] = useState(false);

  const active = useMemo(() => product.variants.find((v) => v.id === variantId) || variant, [product, variantId, variant]);
  useEffect(() => setQuarters(1), [variantId]); // pack sizes differ, so start again at a quarter

  const f = flavourOf(product.name);
  const units = packUnits(active.size);
  const per = quarterPackUnits(active.size);
  const bottles = quarters * per;
  const packs = quarters / 4;
  const orderPacks = packsInCart + packs;
  const price = packPriceFor(active, isDistributor, orderPacks);
  const base = Number(active.packPrice);
  const total = (price / units) * bottles;
  const off = active.is_available === false;

  const fullCrates = Math.floor((quarters - 1) / 4);
  const inThisCrate = quarters - fullCrates * 4;

  const add = () => {
    onAdd(active, product.name, bottles);
    onClose();
  };

  return (
    <Modal
      onClose={onClose}
      size="lg"
      hideHeader
      title={null}
      bodyClassName="!p-0"
      footer={
        off ? null : (
          <div className="flex items-center gap-4">
            <div className="min-w-0">
              <p className="text-[13px] text-navy-900/70 leading-tight">{packsText(packs)}, {bottles} bottles</p>
              <p className="price text-[1.7rem] leading-none" aria-live="polite">{naira(total)}</p>
            </div>
            <Button size="lg" className="flex-1" icon="shopping-cart-simple" onClick={add}>
              Add to cart
            </Button>
          </div>
        )
      }
    >
      <div className="sm:grid sm:grid-cols-[230px_1fr]">
        <div className="relative text-white flex sm:flex-col items-end sm:items-center sm:justify-end gap-4 px-5 pt-5 sm:pt-8 overflow-hidden" style={{ background: f.field }}>
          <Bottle name={product.name} size={active.size} image={active.image_url || product.image_url || undefined} eager className="h-[190px] sm:h-[400px] sm:max-w-none w-auto shrink-0 -mb-1 drop-shadow-[0_10px_18px_rgba(5,20,58,0.35)]" />
          <div className="pb-5 sm:hidden min-w-0">
            <h2 className="text-3xl leading-none">{prettyName(product.name)}</h2>
            <p className="price text-2xl mt-2">{naira(price)}</p>
            <p className="text-sm text-white/90">
              a pack of {units}
              {price < base && <s className="ml-2 opacity-80">{naira(base)}</s>}
            </p>
          </div>
        </div>

        <IconButton name="x" label="Close" onClick={onClose} className="!absolute right-3 top-3 bg-white/90 text-navy-900 hover:bg-white shadow-ticket z-10" />

        <div className="p-5 sm:p-7 flex flex-col gap-5">
          <div className="hidden sm:block pr-10">
            <h2 className="text-4xl leading-none">{prettyName(product.name)}</h2>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="price text-3xl">{naira(price)}</span>
              <span className="text-[15px] text-navy-900/75">a pack of {units}</span>
              {price < base && <s className="text-[15px] text-navy-900/70 tnum">{naira(base)}</s>}
            </p>
          </div>

          <div role="group" aria-label="Bottle size" className="grid gap-2" style={{ gridTemplateColumns: `repeat(${product.variants.length}, minmax(0,1fr))` }}>
            {product.variants.map((v) => {
              const on = v.id === active.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setVariantId(v.id)}
                  className={`rounded-ctl border-2 px-2 py-2 text-center transition-colors ${on ? "border-navy-900 bg-navy-900 text-white" : "border-frost-200 hover:border-frost-400"}`}
                >
                  <span className="block font-display font-extrabold text-lg leading-tight">{sizeLabel(v.size)}</span>
                  <span className={`block text-[13px] ${on ? "text-white/85" : "text-navy-900/70"}`}>
                    {v.is_available === false ? "Not available" : `${naira(packPriceFor(v, isDistributor, orderPacks) / packUnits(v.size))} each`}
                  </span>
                </button>
              );
            })}
          </div>

          {off ? (
            <div className="rounded-card bg-status-warning-soft p-4">
              <p className="font-bold">Not available right now</p>
              <p className="text-[15px] mt-1">
                {prettyName(product.name)} {sizeLabel(active.size)} is off for the moment.{" "}
                <Link to={`/contact?stock=${encodeURIComponent(`${prettyName(product.name)} ${sizeLabel(active.size)}`)}`} className="link">Get in touch with the team</Link> to know when it will be back.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-4 items-center">
                <div>
                  <Crate size={active.size} bottles={inThisCrate * per} name={product.name} onPick={(q) => setQuarters(fullCrates * 4 + q)} />
                </div>
                <div>
                  <p className="font-display font-extrabold text-2xl leading-none">{packsText(packs)}</p>
                  <p className="text-[15px] text-navy-900/75 mt-1">{bottles} bottles</p>
                  {fullCrates > 0 ? (
                    <p className="text-sm text-navy-900/75 mt-1">{fullCrates} full {fullCrates === 1 ? "crate" : "crates"}, plus this one</p>
                  ) : (
                    <p className="text-sm text-navy-900/75 mt-1">{units} bottles fill the crate. Tap a row to fill it.</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <PackStepper quarters={quarters} onChange={setQuarters} className="flex-1 min-w-[220px]" label={`How many packs of ${prettyName(product.name)} ${sizeLabel(active.size)}`} />
                <div className="flex gap-1.5" role="group" aria-label="Quick amounts, in packs">
                  {CHIPS.map((q) => (
                    <button key={q} type="button" aria-pressed={quarters === q} aria-label={packsText(q / 4)} onClick={() => setQuarters(q)}
                      className={`w-11 h-11 rounded-ctl font-bold text-lg ${quarters === q ? "bg-navy-900 text-white" : "bg-frost-100 hover:bg-frost-200"}`}>
                      {CHIP_LABEL[q]}
                    </button>
                  ))}
                </div>
              </div>

              {isDistributor && <DiscountLadder variant={active} totalPacks={orderPacks} />}

              <div className="border-t border-frost-200 pt-3">
                <button type="button" aria-expanded={showProfit} onClick={() => setShowProfit((s) => !s)} className="w-full flex items-center gap-2.5 text-left font-semibold text-[15px] min-h-[44px]">
                  <Icon name="calculator" size={20} className="text-navy-700" />
                  <span className="flex-1">See what you'd make selling it</span>
                  <Icon name={showProfit ? "caret-up" : "caret-down"} size={18} />
                </button>
                {showProfit && <div className="mt-2"><ProfitCalculator size={active.size} packPrice={price} compact /></div>}
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
