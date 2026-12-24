import { createContext, useContext, useState, useCallback, useMemo, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { halfPackUnits } from "../utils/packSizes";

const CartContext = createContext(null);

// Pricing is per PACK. Customers and sales reps always pay the flat
// packPrice ("Normal Price") — no discount, ever, regardless of quantity.
// Only a true distributor buying for themselves gets the bulk pack-count
// discount tier — and that tier is chosen using the COMBINED pack count
// across every item in the cart (all products/sizes together), not this
// item's own pack count alone. Returns the PER-BOTTLE unit price either
// way, matching exactly how the backend computes the real order total.
export function packsFor(item) {
  const packSize = halfPackUnits(item.size) * 2;
  return item.quantity / packSize;
}

export function resolveUnitPrice(item, isDistributor, totalPacksInCart = packsFor(item)) {
  const packSize = halfPackUnits(item.size) * 2;
  let pricePerPack = Number(item.packPrice);

  if (isDistributor && item.priceTiers?.length) {
    // The highest step this many packs has reached. The steps are written as
    // ranges (5 to 10½, 11 to 30½) but orders move in quarter packs, so 10¾
    // falls between two of them and stays on the lower one.
    const reached = item.priceTiers
      .filter((t) => totalPacksInCart >= Number(t.min_qty))
      .sort((a, b) => Number(b.min_qty) - Number(a.min_qty))[0];
    if (reached) pricePerPack = Number(reached.price);
  }

  return pricePerPack / packSize;
}

function storageKey(userId) {
  return userId ? `lumine_cart_${userId}` : "lumine_cart_guest";
}

function loadCart(userId) {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { user, loading: signingIn } = useAuth();
  const [items, setItems] = useState(() => loadCart(undefined));
  const [owner, setOwner] = useState(null); // whose cart `items` is right now (null = nobody signed in)
  const [forCustomer, setForCustomerState] = useState(null); // { id, name, kind } — kind "customer" (rep/distributor ordering for someone assigned to them) or "distributor" (admin placing a distributor's own restock order)

  // Whenever the logged-in user changes (login/logout/switch account),
  // load that user's own cart instead of whatever was there before.
  useEffect(() => {
    let who = null;
    try {
      const raw = localStorage.getItem(`lumine_cart_for_${user?.id}`);
      who = raw ? JSON.parse(raw) : null;
    } catch {
      who = null;
    }
    const own = loadCart(user?.id);

    // Somebody who filled a cart before signing in keeps it. If the same
    // bottle is already in their saved cart, what they just picked wins.
    // Admins don't buy for themselves, and a cart being filled for a customer
    // must not pick up extra things, so both are left alone.
    const picked = user && user.role !== "admin" && !who ? loadCart(undefined) : [];
    if (picked.length > 0) {
      setItems([...own.filter((i) => !picked.some((g) => g.variantId === i.variantId)), ...picked]);
      try {
        localStorage.removeItem(storageKey(undefined));
      } catch {
        // storage blocked: nothing to tidy
      }
    } else {
      setItems(own);
    }
    setForCustomerState(who);
    setOwner(user?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Saved whenever the items change. Deliberately not when the user changes:
  // at that moment `items` still belongs to the previous person.
  useEffect(() => {
    try {
      localStorage.setItem(storageKey(user?.id), JSON.stringify(items));
    } catch {
      // storage full or blocked: the cart still works until the tab closes
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const setForCustomer = useCallback(
    (customer) => {
      setForCustomerState(customer);
      localStorage.setItem(`lumine_cart_for_${user?.id}`, JSON.stringify(customer));
    },
    [user?.id]
  );

  const addItem = useCallback((variant, productName, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === variant.id);
      if (existing) {
        return prev.map((i) =>
          i.variantId === variant.id ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          variantId: variant.id,
          productName,
          size: variant.size,
          priceTiers: variant.priceTiers,
          packPrice: variant.packPrice,
          quantity,
        },
      ];
    });
  }, []);

  const removeItem = useCallback((variantId) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const updateQuantity = useCallback((variantId, quantity) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setItems((prev) => prev.map((i) => (i.variantId === variantId ? { ...i, quantity } : i)));
  }, []);

  // Prices, discount steps and availability can change while something is
  // sitting in a cart. Bring the saved lines up to date with a price list that
  // has just come from the server, so the total shown is the total it will
  // charge. Returns true if any price moved.
  const syncWithCatalogue = useCallback(
    (products) => {
      let touched = false;
      let priceChanged = false;
      const next = items.map((i) => {
        let v = null;
        for (const p of products || []) v = v || p.variants.find((x) => String(x.id) === String(i.variantId));
        // Gone from the list altogether counts as not available.
        const fresh = v
          ? { packPrice: v.packPrice, priceTiers: v.priceTiers, unavailable: v.is_available === false }
          : { packPrice: i.packPrice, priceTiers: i.priceTiers, unavailable: true };
        const moved = Number(fresh.packPrice) !== Number(i.packPrice);
        const same =
          !moved &&
          JSON.stringify(fresh.priceTiers || []) === JSON.stringify(i.priceTiers || []) &&
          fresh.unavailable === Boolean(i.unavailable);
        if (same) return i;
        touched = true;
        priceChanged = priceChanged || moved;
        return { ...i, ...fresh };
      });
      if (touched) setItems(next);
      return priceChanged;
    },
    [items]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setForCustomerState(null);
    localStorage.removeItem(`lumine_cart_for_${user?.id}`);
  }, [user?.id]);

  const isDistributor =
    forCustomer?.kind === "distributor" ||
    (!forCustomer && user?.role === "distributor" && user?.distributor_type === "distributor");

  // False for the moment between opening the page and knowing whose cart this
  // is. Pages wait for it so a refresh doesn't look like an empty cart.
  const ready = !signingIn && owner === (user?.id ?? null);

  const totalPacksInCart = useMemo(() => items.reduce((sum, i) => sum + packsFor(i), 0), [items]);

  const total = useMemo(
    () => items.reduce((sum, i) => sum + resolveUnitPrice(i, isDistributor, totalPacksInCart) * i.quantity, 0),
    [items, isDistributor, totalPacksInCart]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        ready,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        syncWithCatalogue,
        total,
        forCustomer,
        setForCustomer,
        isDistributor,
        totalPacksInCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
