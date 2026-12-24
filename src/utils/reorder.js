import { getOrder } from "../api/orders";
import { findVariant } from "../hooks/useCatalogue";
import { prettyName, sizeLabel } from "./flavours";

// Works out what "Order again" should put in the cart. The server splits one
// line over several production batches, so add those back together first, then
// price everything from today's list. Sizes that are off right now are left out
// and named, never added silently.
export async function linesFromOrder(orderId, products) {
  const order = await getOrder(orderId);
  const totals = new Map();
  for (const item of order.items || []) {
    if (!item.variant_id) continue;
    const seen = totals.get(item.variant_id) || { quantity: 0, name: item.product_name, size: item.variant_size };
    seen.quantity += Number(item.quantity);
    totals.set(item.variant_id, seen);
  }

  const lines = [];
  const missing = [];
  for (const [variantId, line] of totals) {
    const found = findVariant(products, variantId);
    if (!found || found.variant.is_available === false) {
      missing.push(`${prettyName(line.name)} ${sizeLabel(line.size)}`);
    } else {
      lines.push({ variant: found.variant, productName: found.product.name, quantity: line.quantity });
    }
  }
  return { lines, missing };
}
