import { memo } from "react";
import { quarterPackUnits } from "../../utils/packSizes";
import { flavourOf } from "../../utils/flavours";

// A crate seen from above: one bottle cap for every bottle in the pack.
// 35cl and 50cl come 24 to a pack (4 rows of 6); 1 litre comes 12 to a pack
// (4 columns of 3). Either way one row or column is a quarter pack.
function layoutFor(size) {
  return size === "1L" ? { cols: 4, rows: 3, byColumn: true } : { cols: 6, rows: 4, byColumn: false };
}

const QUARTER_NAMES = ["a quarter pack", "half a pack", "three quarters of a pack", "a full pack"];

function CrateBase({ size, bottles, name, onPick, className = "" }) {
  const { cols, rows, byColumn } = layoutFor(size);
  const per = quarterPackUnits(size);
  const [cap, hi, lo] = flavourOf(name).cap;
  const slots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const n = byColumn ? c * rows + r : r * cols + c;
      slots.push(
        <span key={`${r}-${c}`} className="crate-slot">
          <span className="crate-cap" data-on={n < bottles} style={{ transitionDelay: n < bottles ? `${(n % per) * 22}ms` : "0ms" }} />
        </span>
      );
    }
  }
  return (
    <div className={`relative ${className}`}>
      <div
        aria-hidden="true"
        className="crate"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, "--cap": cap, "--cap-hi": hi, "--cap-lo": lo }}
      >
        {slots}
      </div>
      {onPick && (
        // Tap a row to fill the crate up to it. The − and + buttons beside the
        // crate do the same job for keyboards and screen readers.
        <div aria-hidden="true" className={`absolute inset-[5%] flex ${byColumn ? "flex-row" : "flex-col"}`}>
          {[1, 2, 3, 4].map((q) => (
            <button key={q} type="button" tabIndex={-1} title={`Fill to ${QUARTER_NAMES[q - 1]}`} onClick={() => onPick(q)} className="flex-1 cursor-pointer rounded-md hover:bg-white/10" />
          ))}
        </div>
      )}
    </div>
  );
}

export default memo(CrateBase);

// Tiny flat version for cart lines and lists: four strips, one per quarter.
export function MiniCrate({ quarters, name, className = "" }) {
  const [cap] = flavourOf(name).cap;
  const light = flavourOf(name).key === "lite";
  return (
    <span aria-hidden="true" className={`inline-grid grid-cols-2 gap-[2px] p-[3px] rounded-[5px] bg-navy-900 w-6 h-6 ${className}`}>
      {[1, 2, 3, 4].map((q) => (
        <span key={q} className="rounded-[2px]" style={{ background: q <= quarters ? (light ? "#7cc6fb" : cap === "#2340c0" ? "#5d78ea" : cap) : "rgba(255,255,255,0.14)" }} />
      ))}
    </span>
  );
}
