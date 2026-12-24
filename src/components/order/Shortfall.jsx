import { useState } from "react";
import { recordOrderShortfall } from "../../api/orders";
import { apiErrorMessage } from "../../utils/apiError";
import { naira } from "../../utils/naira";
import { quarterPackUnits } from "../../utils/packSizes";
import { groupOrderItems, packUnits, packsText } from "../../utils/pricing";
import { prettyName, sizeLabel } from "../../utils/flavours";
import PackStepper from "../shop/PackStepper";
import { Button, Field, Notice, SectionTitle } from "../ui";
import Money from "../Money";
import ItemRow from "./ItemRow";

// What couldn't be produced, for everyone on the order.
export function ShortfallList({ shortfalls }) {
  return (
    <section className="panel p-5">
      <SectionTitle title="Couldn't be produced">The order total has already been brought down to match.</SectionTitle>
      <ul className="divide-y divide-frost-200">
        {shortfalls.map((s) => (
          <ItemRow key={s.id} name={s.product_name} size={s.variant_size} faded detail={<>{packsText(s.quantity / packUnits(s.variant_size))}{s.note ? `. ${s.note}` : ""}</>}>
            <p className="price text-lg text-status-danger">−<Money value={Math.round(Number(s.amount))} /></p>
          </ItemRow>
        ))}
      </ul>
    </section>
  );
}

// Admin: mark packs that couldn't be made. Works at any stage, even after the
// 48-hour editing window.
export function RecordShortfall({ order, onSaved }) {
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(null);

  const start = () => {
    setLines(groupOrderItems(order.items).map((it) => ({ variantId: it.variant_id, name: it.product_name, size: it.variant_size, onOrder: it.quantity, short: 0 })));
    setNote("");
    setError(null);
    setSaved(null);
    setOpen(true);
  };

  const save = async () => {
    const items = lines.filter((l) => l.short > 0).map((l) => ({ variantId: l.variantId, quantity: l.short }));
    if (items.length === 0) {
      setError("Mark at least one item as short, or discard if everything was produced.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await recordOrderShortfall(order.id, items, note.trim() || undefined);
      await onSaved();
      setOpen(false);
      setSaved({ overpaidBy: result.overpaidBy });
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't record the shortfall."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel p-5">
      <SectionTitle title="Production fell short?">Mark what couldn't be made. The total, and what's left to pay, update by themselves.</SectionTitle>
      {saved && (
        <Notice tone="success" className="mb-3">
          Shortfall recorded and the total adjusted.
          {saved.overpaidBy > 0 && <> The buyer has now paid <strong>{naira(saved.overpaidBy)}</strong> more than the new total, so arrange a refund or credit with them.</>}
        </Notice>
      )}
      {!open ? (
        <Button variant="danger-outline" onClick={start}>Record a shortfall</Button>
      ) : (
        <div>
          <ul className="divide-y divide-frost-200">
            {lines.map((l) => {
              const q = quarterPackUnits(l.size);
              return (
                <ItemRow key={l.variantId} name={l.name} size={l.size} detail={`${packsText(l.onOrder / packUnits(l.size))} on the order`}
                  below={
                    <div className="flex items-center gap-3 mt-2">
                      <PackStepper size="sm" min={0} max={Math.round(l.onOrder / q)} quarters={Math.round(l.short / q)} label={`Packs short of ${prettyName(l.name)} ${sizeLabel(l.size)}`}
                        onChange={(n) => setLines((all) => all.map((x) => (x.variantId === l.variantId ? { ...x, short: n * q } : x)))} />
                      <span className={`text-[15px] ${l.short > 0 ? "font-semibold text-status-danger" : "text-navy-900/70"}`}>{l.short > 0 ? "short" : "none short"}</span>
                    </div>
                  }
                />
              );
            })}
          </ul>
          <Field label="Note" optional className="mt-3">
            {(p) => <input {...p} type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why it fell short" className="input" />}
          </Field>
          {error && <p role="alert" className="mt-3 text-[15px] font-semibold text-status-danger">{error}</p>}
          <div className="flex gap-2.5 mt-4">
            <Button variant="outline" className="flex-1" onClick={() => setOpen(false)} disabled={busy}>Discard</Button>
            <Button variant="danger" className="flex-1" onClick={save} loading={busy}>Save shortfall</Button>
          </div>
        </div>
      )}
    </section>
  );
}
