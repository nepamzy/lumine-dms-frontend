import { useMemo, useState } from "react";
import { MASK, usePrivacy } from "../../context/PrivacyContext";
import Money from "../Money";

const monthName = (key, options) => new Date(`${key}-15T12:00:00Z`).toLocaleDateString("en-GB", options);
const LONG = { month: "long", year: "numeric" };
const thisMonth = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" }).slice(0, 7);

// The server only sends months that had a payment. Put the quiet ones back so
// the chart keeps true time.
function everyMonth(data) {
  const paid = new Map(data.map((d) => [d.month, d.revenue]));
  const last = [...paid.keys(), thisMonth()].sort().pop();
  const out = [];
  let [y, m] = (data[0]?.month || last).split("-").map(Number);
  for (;;) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    out.push({ month: key, revenue: paid.get(key) || 0 });
    if (key >= last) return out;
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
}

// The first round number at or above the biggest month, so the lines on the
// chart read ₦500k, ₦1M and not ₦437,512.
function roundTop(max) {
  if (max <= 0) return 1;
  const unit = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 3, 4, 5, 6, 8, 10].map((s) => s * unit).find((v) => v >= max);
}

const short = (n) => {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toLocaleString("en-NG", { maximumFractionDigits: 1 })}M`;
  if (n >= 1000) return `₦${Math.round(n / 1000)}k`;
  return `₦${Math.round(n)}`;
};

// Money that really came in, month by month. Tap a bar and the big figure
// changes to that month. The same numbers are there as a table.
export default function MoneyByMonth({ data, className = "" }) {
  const { hidden } = usePrivacy();
  const all = useMemo(() => everyMonth(data), [data]);
  const shown = all.slice(-12);
  const [picked, setPicked] = useState(null);
  const [table, setTable] = useState(false);
  const at = Math.max(0, picked ? shown.findIndex((m) => m.month === picked) : shown.length - 1);
  const now = shown[at];
  const before = shown[at - 1];
  const top = roundTop(Math.max(...shown.map((m) => m.revenue)));
  const best = shown.reduce((a, b) => (b.revenue > a.revenue ? b : a));
  const amount = (n) => (hidden ? `₦${MASK}` : `₦${Math.round(n).toLocaleString("en-NG")}`);
  const running = now.month === thisMonth();

  return (
    <section aria-labelledby="money-in" className={`rounded-card bg-navy-900 text-white p-5 sm:p-6 flex flex-col ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <h2 id="money-in" aria-live="polite" className="font-body font-normal text-[15px] text-white/85 leading-snug">
          Money in, {monthName(now.month, LONG)}{running ? " so far" : ""}
        </h2>
        <button type="button" onClick={() => setTable((t) => !t)} className="shrink-0 text-[15px] font-semibold underline underline-offset-4 decoration-white/40 hover:decoration-white min-h-[44px] -my-2.5 px-1">
          {table ? "Show the chart" : "Show as a table"}
        </button>
      </div>
      <p className="price text-[2.75rem] sm:text-5xl leading-none mt-1.5"><Money whole value={now.revenue} /></p>
      <p className="mt-2 text-[15px] text-white/85 min-h-[1.5rem]">
        {before && <><Money whole value={before.revenue} /> came in during {monthName(before.month, { month: "long" })}.</>}
      </p>

      {table ? (
        <table className="mt-4 w-full text-[15px]">
          <thead><tr className="text-left text-white/75"><th scope="col" className="font-semibold pb-1.5">Month</th><th scope="col" className="font-semibold pb-1.5 text-right">Money in</th></tr></thead>
          <tbody className="divide-y divide-white/15 border-t border-white/15">
            {[...all].reverse().map((m) => (
              <tr key={m.month}><th scope="row" className="font-normal text-left py-2">{monthName(m.month, LONG)}</th><td className="price text-lg text-right"><Money whole value={m.revenue} /></td></tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="mt-6 flex-1 flex gap-3" role="group" aria-label="Money in for each month. Choose a month to see its figure.">
          <div aria-hidden="true" className="relative w-11 text-right text-[13px] text-white/75 tnum mb-7">
            {[1, 0.5, 0].map((f) => <span key={f} className="absolute right-0 -translate-y-1/2 leading-none" style={{ top: `${(1 - f) * 100}%` }}>{hidden ? "₦••" : f ? short(top * f) : "₦0"}</span>)}
          </div>
          <div className="relative flex-1 min-w-0 flex flex-col">
            <div className="relative flex-1 min-h-[150px]">
              {[1, 0.5, 0].map((f) => <span key={f} aria-hidden="true" className={`absolute inset-x-0 h-px ${f ? "bg-white/15" : "bg-white/40"}`} style={{ top: `${(1 - f) * 100}%` }} />)}
              <div className="absolute inset-0 flex">
                {shown.map((m, i) => {
                  const on = i === at;
                  const height = `${m.revenue ? Math.max(1.5, (m.revenue / top) * 100) : 0}%`;
                  return (
                    <div key={m.month} className="relative flex-1 min-w-0">
                      <button type="button" aria-pressed={on} aria-label={`${monthName(m.month, LONG)}, ${amount(m.revenue)}`} onClick={() => setPicked(m.month)} className="group w-full h-full flex items-end justify-center rounded-ticket">
                        <span className={`block w-[62%] max-w-[24px] rounded-t-[4px] transition-[height,background-color] duration-300 ${on ? "bg-gold-500" : "bg-[#7399EE] group-hover:bg-white"}`} style={{ height }} />
                      </button>
                      {m === best && m.revenue > 0 && !hidden && <span aria-hidden="true" className="pointer-events-none absolute left-1/2 -translate-x-1/2 mb-1 text-[13px] font-semibold tnum whitespace-nowrap" style={{ bottom: height }}>{short(m.revenue)}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
            <div aria-hidden="true" className="flex h-7 items-end">
              {shown.map((m, i) => <span key={m.month} className={`flex-1 min-w-0 text-center text-[13px] leading-none ${i === at ? "font-bold" : "text-white/75"}`}>{monthName(m.month, { month: "short" })}</span>)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
