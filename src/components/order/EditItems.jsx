import { useMemo, useState } from "react";
import { editOrderItems } from "../../api/orders";
import { useCatalogue, findVariant } from "../../hooks/useCatalogue";
import { apiErrorMessage } from "../../utils/apiError";
import { quarterPackUnits } from "../../utils/packSizes";
import { groupOrderItems, lineFromOrderItem, packPriceFor, packUnits, packsText } from "../../utils/pricing";
import { prettyName, sizeLabel } from "../../utils/flavours";
import { repMaxPacks } from "../../utils/orderRules";
import PackStepper from "../shop/PackStepper";
import { Button, Notice, useToast } from "../ui";
import Money from "../Money";
import ItemRow from "./ItemRow";

// Change how many packs, take a line off, or add another bottle, with the new
// total worked out as you go. The server prices the saved order itself.
export default function EditItems({ order, canCancel, onSaved, onClose }) {
  const toast = useToast();
  const { products } = useCatalogue();
  const [lines, setLines] = useState(() =>
    groupOrderItems(order.items).map((it) => ({ variantId: it.variant_id, name: it.product_name, size: it.variant_size, quantity: it.quantity, was: lineFromOrderItem(it).packPrice }))
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const isDistributor = order.buyerKind === "distributor";
  const packsOf = (l) => l.quantity / packUnits(l.size);
  const totalPacks = lines.reduce((sum, l) => sum + packsOf(l), 0);
  const priceOf = (l) => {
    const found = findVariant(products, l.variantId);
    return found ? packPriceFor(found.variant, isDistributor, totalPacks) : l.was;
  };
  const total = lines.reduce((sum, l) => sum + priceOf(l) * packsOf(l), 0);
  const maxPacks = repMaxPacks(order.customer_id);
  const tooManyForRep = order.buyerKind === "salesRepSelf" && totalPacks > maxPacks;

  const addable = useMemo(
    () => (products || []).flatMap((p) => p.variants.filter((v) => v.is_available !== false && v.packPrice != null && !lines.some((l) => String(l.variantId) === String(v.id))).map((v) => ({ product: p, variant: v }))),
    [products, lines]
  );

  const setQuantity = (variantId, quantity) => setLines((all) => all.map((l) => (l.variantId === variantId ? { ...l, quantity } : l)));
  const add = (variantId) => {
    const found = findVariant(products, variantId);
    if (found) setLines((all) => [...all, { variantId: found.variant.id, name: found.product.name, size: found.variant.size, quantity: packUnits(found.variant.size), was: 0 }]);
  };

  const save = async () => {
    const items = lines.filter((l) => l.quantity > 0).map((l) => ({ variantId: l.variantId, quantity: l.quantity }));
    if (items.length === 0) {
      setError(`An order needs at least one item. To drop it completely, ${canCancel ? "go back and cancel the order" : "ask Lumine to cancel it"}.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await editOrderItems(order.id, items);
      await onSaved();
      toast("Order updated");
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save the changes."));
      setBusy(false);
      // The 48 hours can run out while someone is editing. Fetch the order
      // again so the page can close this form if it's now locked.
      onSaved().catch(() => {});
    }
  };

  return (
    <div>
      <ul className="divide-y divide-frost-200">
        {lines.map((l) => {
          const q = quarterPackUnits(l.size);
          const gone = l.quantity === 0;
          return (
            <ItemRow key={l.variantId} name={l.name} size={l.size} faded={gone} detail={gone ? "Will be taken off" : <><Money value={priceOf(l)} /> a pack</>}
              below={
                <PackStepper size="sm" min={0} quarters={Math.round(l.quantity / q)} onChange={(n) => setQuantity(l.variantId, n * q)} label={`Packs of ${prettyName(l.name)} ${sizeLabel(l.size)}`} className="self-start mt-2" />
              }
            >
              {!gone && <p className="price text-xl leading-tight"><Money value={priceOf(l) * packsOf(l)} /></p>}
            </ItemRow>
          );
        })}
      </ul>

      {addable.length > 0 && (
        <select aria-label="Add another yoghurt to this order" className="input mt-2" value="" onChange={(e) => add(e.target.value)}>
          <option value="">Add another yoghurt</option>
          {addable.map(({ product, variant }) => (
            <option key={variant.id} value={variant.id}>
              {prettyName(product.name)} {sizeLabel(variant.size)}
            </option>
          ))}
        </select>
      )}

      <div className="flex items-end justify-between gap-4 border-t border-frost-200 mt-4 pt-4">
        <p className="text-[15px] text-navy-900/75">
          New total, {packsText(totalPacks)}
          <span className="block">It was <Money value={order.total_amount} /></span>
        </p>
        <p className="price text-3xl leading-none" aria-live="polite"><Money value={total} /></p>
      </div>

      {tooManyForRep && <Notice tone="warning" className="mt-4">Sales rep orders can hold up to {maxPacks} packs. This one has {packsText(totalPacks)}.</Notice>}
      {error && <p role="alert" className="mt-3 text-[15px] font-semibold text-status-danger">{error}</p>}
      <div className="flex gap-2.5 mt-4">
        <Button variant="outline" className="flex-1" onClick={onClose} disabled={busy}>Discard</Button>
        <Button className="flex-1" onClick={save} loading={busy} disabled={tooManyForRep}>Save changes</Button>
      </div>
    </div>
  );
}
