import { useEffect, useState } from "react";
import { naira, packUnits } from "../../utils/pricing";

function Figure({ label, value, unit, tone = "bg-frost-100" }) {
  return (
    <div className={`rounded-ctl px-3 py-2.5 min-w-0 ${tone}`}>
      <dt className="text-[13px] leading-tight">{label}</dt>
      <dd>
        <span className="price block text-[1.35rem] leading-tight mt-0.5">{value}</span>
        <span className="block text-[13px] leading-tight">{unit}</span>
      </dd>
    </div>
  );
}

// The shop types what it sells a bottle for and sees what a pack earns it.
// The starting figure is only an example (cost plus a fifth), and says so.
export default function ProfitCalculator({ size, packPrice, compact = false }) {
  const units = packUnits(size);
  const cost = packPrice / units;
  const example = Math.ceil((cost * 1.2) / 50) * 50;
  const [value, setValue] = useState(String(example));
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!touched) setValue(String(example));
  }, [example, touched]);

  const sell = Number(String(value).replace(/[^\d.]/g, "")) || 0;
  const perBottle = sell - cost;
  const perPack = perBottle * units;
  const loss = perBottle < 0;

  return (
    <div className={compact ? "" : "panel p-5"}>
      <label className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px]">
        <span className="font-semibold">I sell a bottle for</span>
        <span className="relative">
          <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 font-bold">₦</span>
          <input
            inputMode="numeric"
            value={value}
            onChange={(e) => { setTouched(true); setValue(e.target.value.replace(/[^\d]/g, "").slice(0, 6)); }}
            className="input !w-32 !pl-8 !py-2 font-bold tnum"
          />
        </span>
        {!touched && <span className="text-sm text-navy-900/70">Example. Type your own price.</span>}
      </label>
      <dl className="grid grid-cols-3 gap-2 mt-3" aria-live="polite">
        <Figure label="It costs you" value={naira(cost)} unit="a bottle" />
        <Figure label={loss ? "You lose" : "You make"} value={naira(Math.abs(perBottle))} unit="a bottle" tone={loss ? "bg-status-danger-soft text-status-danger" : undefined} />
        <Figure label={loss ? "You lose" : "You make"} value={naira(Math.abs(perPack))} unit="a pack" tone={loss ? "bg-status-danger-soft text-status-danger" : "bg-status-success-soft text-status-success"} />
      </dl>
    </div>
  );
}
