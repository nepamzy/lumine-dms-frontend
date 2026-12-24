import { useState } from "react";
import { addBatch, deleteBatch, updateBatchQuantity } from "../../api/admin";
import { getProduct } from "../../api/products";
import useAction from "../../hooks/useAction";
import useLoad from "../../hooks/useLoad";
import { day } from "../../utils/dates";
import { prettyName } from "../../utils/flavours";
import { Button, Field, Icon, IconButton, Modal, Notice, useToast } from "../ui";
import Loaded from "../dash/Loaded";
import ConfirmAction from "./ConfirmAction";

const n = (v) => Number(v || 0).toLocaleString();
const daysTo = (date) => Math.ceil((new Date(date) - Date.now()) / 86_400_000);

function daysText(date) {
  const d = daysTo(date);
  if (d <= 0) return "expired";
  return d === 1 ? "1 day left" : `${d} days left`;
}

// The stock behind one flavour, batch by batch. Batches with bottles in them
// come first; the emptied ones are folded away underneath.
export default function StockModal({ product, onChanged, onClose }) {
  const toast = useToast();
  const load = useLoad(() => getProduct(product.id), [product.id]);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const refresh = () => Promise.all([load.reload(), onChanged()]);
  const name = prettyName(product.name);

  return (
    <Modal
      size="lg"
      title={`${name} stock`}
      description={load.data ? `${n(load.data.batches.reduce((s, b) => s + Number(b.quantity_on_hand), 0))} bottles, all sizes together` : undefined}
      onClose={onClose}
      dismissible={!removing}
    >
      <p className="text-[15px] text-navy-900/75">
        Lumine adds a fresh batch of 10,000 bottles every day and empties the one before it, so you only add stock here for something extra.
      </p>
      {adding ? (
        <AddBatch product={product} onCancel={() => setAdding(false)} onSaved={async (number) => { await refresh(); setAdding(false); toast(`Batch ${number} added`); }} />
      ) : (
        <Button variant="outline" icon="plus" className="mt-4" onClick={() => setAdding(true)}>Add a batch</Button>
      )}
      <div className="mt-5">
        <Loaded from={load} rows={2} rowClass="h-20" isEmpty={(d) => d.batches.length === 0} empty={<p className="text-[15px]">No batches yet.</p>}>
          {({ batches }) => {
            const full = batches.filter((b) => Number(b.quantity_on_hand) > 0);
            const empty = batches.filter((b) => Number(b.quantity_on_hand) <= 0).sort((a, b) => new Date(b.expiry_date) - new Date(a.expiry_date));
            return (
              <>
                <h3 className="text-lg mb-1">In stock</h3>
                {full.length === 0 && <p className="text-[15px] text-navy-900/75">Nothing in stock right now.</p>}
                <ul className="divide-y divide-frost-200">
                  {full.map((b) => <Batch key={b.id} batch={b} product={product} onSaved={refresh} onRemove={() => setRemoving(b)} />)}
                </ul>
                {empty.length > 0 && (
                  <details className="mt-4 group">
                    <summary className="inline-flex items-center gap-2 font-bold text-navy-700 min-h-[44px] cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                      <Icon name="caret-right" size={18} className="transition-transform group-open:rotate-90" /> Emptied batches ({empty.length})
                    </summary>
                    <ul className="divide-y divide-frost-200">
                      {empty.map((b) => <Batch key={b.id} batch={b} product={product} onSaved={refresh} onRemove={() => setRemoving(b)} />)}
                    </ul>
                  </details>
                )}
              </>
            );
          }}
        </Loaded>
      </div>
      {removing && (
        <ConfirmAction
          title={`Delete batch ${removing.batch_number}?`}
          confirmLabel="Delete batch"
          danger
          onConfirm={async () => {
            await deleteBatch(product.id, removing.id);
            await refresh();
            toast(`Batch ${removing.batch_number} deleted`);
          }}
          onClose={() => setRemoving(null)}
        >
          {Number(removing.quantity_on_hand) > 0 && <strong className="block mb-2">It still has {n(removing.quantity_on_hand)} bottles, and they leave your stock with it.</strong>}
          This can't be undone.
        </ConfirmAction>
      )}
    </Modal>
  );
}

function Batch({ batch, product, onSaved, onRemove }) {
  const toast = useToast();
  const [text, setText] = useState(String(Number(batch.quantity_on_hand)));
  const { busy, error, run } = useAction();
  const changed = text.trim() !== "" && Number(text) !== Number(batch.quantity_on_hand);
  const save = async (e) => {
    e.preventDefault();
    const ok = await run(async () => {
      await updateBatchQuantity(product.id, batch.id, Number(text));
      await onSaved();
    }, "Couldn't change this batch. Please try again.");
    if (ok) toast(`Batch ${batch.batch_number} now has ${n(text)} bottles`);
  };
  return (
    <li className="py-3">
      <form onSubmit={save} className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex-1 min-w-[10rem]">
          <p className="font-bold tnum">Batch {batch.batch_number}</p>
          <p className="text-sm text-navy-900/70">Good until {day(batch.expiry_date)}, {daysText(batch.expiry_date)}</p>
        </div>
        <div className="flex items-center gap-2">
          <input type="number" inputMode="numeric" min="0" step="1" required aria-label={`Bottles in batch ${batch.batch_number}`} value={text} onChange={(e) => setText(e.target.value)} className="input tnum !w-28" />
          {changed ? <Button type="submit" variant="navy" loading={busy}>Save</Button> : <span className="text-[15px] text-navy-900/70 w-[58px]">bottles</span>}
          <IconButton name="trash" label={`Delete batch ${batch.batch_number}`} size={44} onClick={onRemove} className="text-status-danger hover:bg-status-danger-soft" />
        </div>
      </form>
      {error && <Notice tone="danger" className="mt-2">{error}</Notice>}
    </li>
  );
}

function AddBatch({ product, onCancel, onSaved }) {
  const [form, setForm] = useState({ batchNumber: "", quantity: "", expiryDate: "" });
  const { busy, error, run } = useAction();
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      await addBatch(product.id, { ...form, batchNumber: form.batchNumber.trim(), quantity: Number(form.quantity) });
      await onSaved(form.batchNumber.trim());
    }, "Couldn't add this batch. Please try again.");
  };
  return (
    <form onSubmit={submit} className="mt-4 rounded-card bg-frost-100 p-4 grid sm:grid-cols-3 gap-4">
      <Field label="Batch number">{(p) => <input {...p} required value={form.batchNumber} onChange={set("batchNumber")} className="input" autoComplete="off" />}</Field>
      <Field label="Bottles">{(p) => <input {...p} required type="number" inputMode="numeric" min="1" step="1" value={form.quantity} onChange={set("quantity")} className="input tnum" />}</Field>
      <Field label="Good until">{(p) => <input {...p} required type="date" value={form.expiryDate} onChange={set("expiryDate")} className="input" />}</Field>
      {error && <Notice tone="danger" className="sm:col-span-3">{error}</Notice>}
      <div className="sm:col-span-3 flex gap-2.5">
        <Button type="submit" variant="navy" loading={busy}>Add batch</Button>
        <Button variant="outline" disabled={busy} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
