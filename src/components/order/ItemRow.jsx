import Bottle from "../shop/Bottle";
import { flavourOf, prettyName, sizeLabel } from "../../utils/flavours";

// One product line on an order: bottle, name, and whatever the caller puts
// on the right.
export default function ItemRow({ name, size, detail, faded = false, children, below }) {
  return (
    <li className="flex gap-3 sm:gap-4 py-3">
      <div className={`w-14 h-[74px] shrink-0 rounded-ctl flex items-end justify-center overflow-hidden ${faded ? "grayscale opacity-60" : ""}`} style={{ background: flavourOf(name).field }}>
        <Bottle name={name} size={size} small alt="" cm="2.55px" />
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={`font-display font-extrabold text-lg leading-tight ${faded ? "line-through text-navy-900/70" : ""}`}>
              {prettyName(name)} {sizeLabel(size)}
            </p>
            {detail && <p className="text-[15px] text-navy-900/75 tnum">{detail}</p>}
          </div>
          {children}
        </div>
        {below}
      </div>
    </li>
  );
}
