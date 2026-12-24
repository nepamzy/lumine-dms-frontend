import Bottle from "./Bottle";
import PackStepper from "./PackStepper";
import { Badge, IconButton } from "../ui";
import { quarterPackUnits } from "../../utils/packSizes";
import { flavourOf, prettyName, sizeLabel } from "../../utils/flavours";
import { naira, packUnits, packsText } from "../../utils/pricing";

export default function CartLine({ item, unitPrice, onQuantity, onRemove, readOnly = false }) {
  const f = flavourOf(item.productName);
  const units = packUnits(item.size);
  const quarter = quarterPackUnits(item.size);
  const base = Number(item.packPrice);
  const pack = unitPrice * units;
  const lineTotal = unitPrice * item.quantity;
  const name = `${prettyName(item.productName)} ${sizeLabel(item.size)}`;

  return (
    <li className="flex gap-3 sm:gap-5 p-3 sm:p-4">
      <div className="w-[72px] sm:w-[88px] h-[104px] sm:h-[112px] shrink-0 rounded-ctl flex items-end justify-center overflow-hidden" style={{ background: f.field }}>
        <Bottle name={item.productName} size={item.size} small alt="" cm="3.6px" className={item.unavailable ? "grayscale opacity-60" : ""} />
      </div>
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-display font-extrabold text-xl leading-tight">{name}</p>
            <p className="text-[15px] text-navy-900/80 tnum mt-0.5">
              {naira(pack)} a pack
              {pack < base && <s className="ml-1.5 text-navy-900/70">{naira(base)}</s>}
              <span className="hidden sm:inline text-navy-900/70">, {naira(unitPrice)} a bottle</span>
            </p>
            {item.unavailable && <Badge tone="danger" className="mt-1.5">Not available right now</Badge>}
          </div>
          {!readOnly && <IconButton name="trash" label={`Remove ${name}`} onClick={onRemove} className="-mt-1 -mr-1 text-navy-900/60 hover:text-status-danger hover:bg-status-danger-soft" />}
        </div>
        <div className="mt-auto pt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {readOnly ? (
            <p className="text-[15px]">
              <strong>{packsText(item.quantity / units)}</strong> <span className="text-navy-900/75">({item.quantity} bottles)</span>
            </p>
          ) : (
            <PackStepper size="sm" quarters={Math.round(item.quantity / quarter)} onChange={(q) => onQuantity(q * quarter)} label={`Packs of ${name}`} />
          )}
          <p className="price text-xl sm:text-2xl leading-none" aria-live={readOnly ? undefined : "polite"}>{naira(lineTotal)}</p>
        </div>
      </div>
    </li>
  );
}
