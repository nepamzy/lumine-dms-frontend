import { useRef, useState } from "react";
import { setPrices } from "../../api/admin";
import useAction from "../../hooks/useAction";
import { bySize, prettyName, sizeLabel } from "../../utils/flavours";
import { naira } from "../../utils/naira";
import { Button, Modal, Notice, Segmented, useToast } from "../ui";

// The server refuses anything outside these, to catch a missing or extra zero.
const LEAST = 1000;
const MOST = 1000000;

const digits = (text) => text.replace(/\D/g, "").slice(0, 7);
const grouped = (text) => (text ? Number(text).toLocaleString() : "");

// One size as rows to fill in: the normal price first, then what distributors
// pay on each step, smallest order first.
function rowsOf(variant) {
  const steps = [...(variant.priceTiers || [])].sort((a, b) => Number(a.min_qty) - Number(b.min_qty));
  return [
    { key: "normal", label: "Normal price", was: Number(variant.packPrice ?? variant.pack_price) || 0 },
    ...steps.map((s) => ({ key: String(Number(s.min_qty)), label: `From ${Number(s.min_qty)} packs`, was: Number(s.price) })),
  ];
}

// What's wrong with each price, by row. No step may cost more than the one
// above it, or ordering more would make a pack dearer.
function problemsIn(rows, typed) {
  const wrong = {};
  let above = null;
  for (const r of rows) {
    const price = Number(typed[r.key]);
    if (price < LEAST || price > MOST) wrong[r.key] = `Type a price from ${naira(LEAST)} to ${naira(MOST)}`;
    else if (above && price > above.price) wrong[r.key] = `Can't be more than the ${naira(above.price)} above`;
    if (!wrong[r.key]) above = { price };
  }
  return wrong;
}

export default function PriceModal({ product, sizes, onSaved, onClose }) {
  const toast = useToast();
  const { busy, error, run } = useAction();
  const list = [...sizes].sort(bySize).map((v) => ({ id: v.id, size: v.size, rows: rowsOf(v) }));
  const [typed, setTyped] = useState(() => Object.fromEntries(list.map((s) => [s.id, Object.fromEntries(s.rows.map((r) => [r.key, r.was ? String(r.was) : ""]))])));
  const [sizeId, setSizeId] = useState(list[0].id);
  const [strict, setStrict] = useState(false); // after the first try, say what's wrong as they type
  const [checking, setChecking] = useState(false);
  const form = useRef(null);
  const name = prettyName(product.name);

  const size = list.find((s) => s.id === sizeId);
  const wrong = strict ? problemsIn(size.rows, typed[size.id]) : {};
  const changesIn = (s) => s.rows.filter((r) => Number(typed[s.id][r.key]) !== r.was);
  const changed = list.filter((s) => changesIn(s).length > 0);

  const check = (e) => {
    e.preventDefault();
    const bad = list.find((s) => Object.keys(problemsIn(s.rows, typed[s.id])).length > 0);
    setStrict(true);
    if (!bad) return setChecking(true);
    setSizeId(bad.id);
    const row = Object.keys(problemsIn(bad.rows, typed[bad.id]))[0];
    return requestAnimationFrame(() => form.current?.querySelector(`[data-row="${row}"]`)?.focus());
  };

  const save = async () => {
    const ok = await run(async () => {
      const saved = await setPrices(
        product.id,
        changed.map((s) => ({
          variantId: s.id,
          packPrice: Number(typed[s.id].normal),
          steps: s.rows.slice(1).map((r) => ({ minQty: Number(r.key), price: Number(typed[s.id][r.key]) })),
        }))
      );
      onSaved(saved);
    }, "Couldn't save the new prices. Please try again.");
    if (!ok) return;
    toast(`New ${name} prices are in the shop`);
    onClose();
  };

  if (checking) {
    return (
      <Modal
        title={`Change these ${name} prices?`}
        onClose={onClose}
        dismissible={!busy}
        footer={
          <div className="flex gap-2.5">
            <Button variant="outline" className="flex-1" onClick={() => setChecking(false)} disabled={busy}>Go back</Button>
            <Button className="flex-1" onClick={save} loading={busy} data-autofocus>Save new prices</Button>
          </div>
        }
      >
        {changed.map((s) => (
          <table key={s.id} className="w-full text-[15px] mb-5">
            <caption className="text-left font-bold text-lg mb-1">{sizeLabel(s.size)}, a pack</caption>
            <thead className="sr-only">
              <tr><th scope="col">Price</th><th scope="col">Now</th><th scope="col">New</th></tr>
            </thead>
            <tbody className="divide-y divide-frost-200 border-y border-frost-200">
              {changesIn(s).map((r) => (
                <tr key={r.key}>
                  <th scope="row" className="text-left font-normal py-2.5 pr-3">{r.label}</th>
                  <td className="text-right text-navy-900/70 pr-4"><s className="tnum">{naira(r.was)}</s></td>
                  <td className="text-right price text-xl w-[1%] whitespace-nowrap">{naira(typed[s.id][r.key])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
        <p className="text-[15px] text-navy-900/80">Shoppers pay the new prices as soon as you save. Orders already placed keep their price, unless somebody changes what's in them.</p>
        {error && <Notice tone="danger" className="mt-4">{error}</Notice>}
      </Modal>
    );
  }

  return (
    <Modal
      title={`${name} prices`}
      description="For one full pack, in naira"
      onClose={onClose}
      footer={<Button full type="submit" form="price-form" disabled={changed.length === 0}>{changed.length === 0 ? "Nothing changed yet" : "Check the changes"}</Button>}
    >
      <form id="price-form" ref={form} onSubmit={check} noValidate>
        {list.length > 1 && <Segmented label="Bottle size" className="flex w-full mb-5" value={sizeId} onChange={setSizeId} options={list.map((s) => ({ value: s.id, label: sizeLabel(s.size) }))} />}
        <PriceRow key={`${size.id}-normal`} row={size.rows[0]} note="Customers and sales reps pay this" value={typed[size.id].normal} error={wrong.normal} onChange={(v) => setTyped((all) => ({ ...all, [size.id]: { ...all[size.id], normal: v } }))} />
        {size.rows.length > 1 && (
          <fieldset className="mt-5 pt-4 border-t border-frost-200">
            <legend className="sr-only">What distributors pay</legend>
            <p className="font-bold">What distributors pay</p>
            <p className="text-sm text-navy-900/70">It depends on how many packs are in the whole order.</p>
            <div className="mt-3 flex flex-col gap-2.5">
              {size.rows.slice(1).map((r) => (
                <PriceRow key={`${size.id}-${r.key}`} row={r} value={typed[size.id][r.key]} error={wrong[r.key]} onChange={(v) => setTyped((all) => ({ ...all, [size.id]: { ...all[size.id], [r.key]: v } }))} />
              ))}
            </div>
          </fieldset>
        )}
      </form>
    </Modal>
  );
}

function PriceRow({ row, note, value, error, onChange }) {
  const id = `price-${row.key}`;
  const moved = Number(value) !== row.was;
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="min-w-0">
          <span className={`block ${row.key === "normal" ? "font-bold" : "text-[15px]"}`}>{row.label}</span>
          {note && <span className="block text-sm text-navy-900/70">{note}</span>}
        </label>
        <span className="relative shrink-0">
          <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 font-bold">₦</span>
          <input
            id={id}
            data-row={row.key}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={grouped(value)}
            onChange={(e) => onChange(digits(e.target.value))}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={error || moved ? `${id}-say` : undefined}
            className="input !w-36 !pl-8 font-bold tnum"
          />
        </span>
      </div>
      {(error || moved) && (
        <p id={`${id}-say`} role={error ? "alert" : undefined} className={`mt-1 text-right text-sm ${error ? "font-semibold text-status-danger" : "text-navy-900/70"}`}>
          {error || `It was ${naira(row.was)}`}
        </p>
      )}
    </div>
  );
}
