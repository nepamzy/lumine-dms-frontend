import { resolveUnitPrice } from "../context/CartContext";
import { quarterPackUnits } from "./packSizes";
import { naira } from "./naira";

export function packUnits(size) {
  return quarterPackUnits(size) * 4;
}

export { naira };

// Price of one full pack for this buyer, given how many packs the order holds.
export function packPriceFor(variant, isDistributor, totalPacks) {
  return resolveUnitPrice({ ...variant, quantity: packUnits(variant.size) }, isDistributor, totalPacks) * packUnits(variant.size);
}

// Where a distributor stands on the discount steps for one size: the price now,
// and what the next step needs. Follows the same lookup the server uses.
export function discountLadder(variant, totalPacks) {
  const tiers = [...(variant.priceTiers || [])]
    .map((t) => ({ min: Number(t.min_qty), max: t.max_qty === null ? null : Number(t.max_qty), price: Number(t.price) }))
    .sort((a, b) => a.min - b.min);
  const now = packPriceFor(variant, true, totalPacks);
  const next = tiers.find((t) => t.min > totalPacks && t.price < now) || null;
  return { tiers, now, next: next ? { ...next, packsAway: next.min - totalPacks } : null };
}

// Bottle prices are stored to the kobo (28,000 / 12 = 2,333.33), so adding
// bottles back up gives 27,999.96. Go through the whole-naira pack price.
export function lineFromOrderItem(item) {
  const units = packUnits(item.variant_size);
  const packPrice = Math.round(Number(item.unit_price) * units);
  const packs = Number(item.quantity) / units;
  return { units, packPrice, packs, total: packPrice * packs };
}

// The server splits one line over several production batches. Show it as one.
export function groupOrderItems(items = []) {
  const byVariant = new Map();
  for (const it of items) {
    const key = it.variant_id || it.id;
    const seen = byVariant.get(key);
    if (seen) seen.quantity += Number(it.quantity);
    else byVariant.set(key, { ...it, quantity: Number(it.quantity) });
  }
  return [...byVariant.values()];
}

// 2.5 -> "2½"
export function packsCount(packs) {
  const quarters = Math.round(Number(packs || 0) * 4);
  const whole = Math.floor(quarters / 4);
  const f = ["", "¼", "½", "¾"][quarters % 4];
  return whole || !f ? `${whole.toLocaleString()}${f}` : f;
}

export function packsText(packs) {
  return `${packsCount(packs)} ${Number(packs) > 0 && Number(packs) <= 1 ? "pack" : "packs"}`;
}
