import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useCatalogue } from "./useCatalogue";
import { useToast } from "../components/ui";
import ProductSheet from "../components/shop/ProductSheet";
import { prettyName, sizeLabel } from "../utils/flavours";
import { packsText, packUnits } from "../utils/pricing";

// Brings the cart up to date with today's prices once they've loaded, and says
// so if anything changed while it was sitting there.
export function useFreshCart() {
  const { syncWithCatalogue, ready, items } = useCart();
  const { products, fresh } = useCatalogue();
  const toast = useToast();
  useEffect(() => {
    if (!ready || !fresh || items.length === 0) return;
    if (syncWithCatalogue(products)) toast("Prices have changed since you filled your cart. It now shows today's prices.", { tone: "info", duration: 8000 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, fresh, products]);
}

// Everything a page needs to sell from: products, the buyer's own prices, the
// "fill a crate" sheet and the add-to-cart message.
export function useShop() {
  const { user } = useAuth();
  const { addItem, isDistributor, totalPacksInCart, forCustomer, items } = useCart();
  const catalogue = useCatalogue();
  const toast = useToast();
  const [picked, setPicked] = useState(null);

  // Admins only order for somebody else, so they have to say who first.
  const needsBuyer = user?.role === "admin" && !forCustomer;

  const add = (variant, productName, quantity, { quiet = false } = {}) => {
    if (needsBuyer) {
      toast("Choose who the order is for first: Distributors, then Book order.", { tone: "info", duration: 7000, action: { label: "Open", to: "/admin?tab=distributors" } });
      return false;
    }
    addItem(variant, productName, quantity);
    if (!quiet) {
      toast(`Added ${packsText(quantity / packUnits(variant.size))} of ${prettyName(productName)} ${sizeLabel(variant.size)}`, {
        action: { label: "View cart", to: "/cart" },
      });
    }
    return true;
  };

  const cartPacks = {};
  items.forEach((i) => {
    cartPacks[i.variantId] = i.quantity / packUnits(i.size);
  });

  const sheet = picked ? (
    <ProductSheet
      key={picked.variant.id}
      product={picked.product}
      variant={picked.variant}
      onClose={() => setPicked(null)}
      onAdd={add}
      isDistributor={isDistributor}
      packsInCart={totalPacksInCart}
    />
  ) : null;

  return {
    ...catalogue,
    isDistributor,
    totalPacks: totalPacksInCart,
    cartPacks,
    needsBuyer,
    add,
    onPick: (product, variant) => setPicked({ product, variant }),
    sheet,
  };
}
