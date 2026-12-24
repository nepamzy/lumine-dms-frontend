import { useCallback, useEffect, useState } from "react";
import { listProducts, getProductVariants } from "../api/products";
import { byFlavour, bySize } from "../utils/flavours";

// One shared copy of the product list, sizes and prices for the whole app.
//
// The last good copy is kept on the phone, so on a slow network the shop opens
// straight away with the prices from last time while the current ones load
// behind it. `fresh` says whether what's on screen came from the server during
// this visit. The server always prices the real order itself.
const STORAGE_KEY = "lumine_catalogue_v1";
const REFRESH_AFTER_MS = 60 * 1000;

let state = { products: null, savedAt: null, fresh: false, loading: false, error: null };
const listeners = new Set();
let inflight = null;

function set(next) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn(state));
}

function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.products?.length) return saved;
  } catch {
    // unreadable copy: ignore it and load from the server
  }
  return null;
}

async function load() {
  if (inflight) return inflight;
  set({ loading: true, error: null });
  inflight = (async () => {
    try {
      const list = await listProducts();
      const products = await Promise.all(
        [...list].sort(byFlavour).map(async (p) => {
          const variants = await getProductVariants(p.id);
          return { id: p.id, name: p.name, category: p.category, image_url: p.image_url, variants: [...variants].sort(bySize) };
        })
      );
      const savedAt = Date.now();
      set({ products, savedAt, fresh: true, loading: false, error: null });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ products, savedAt }));
      } catch {
        // storage full or blocked: the shop still works, it just isn't saved
      }
    } catch (err) {
      set({ loading: false, error: err });
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

export function useCatalogue() {
  const [snap, setSnap] = useState(() => {
    if (!state.products) {
      const saved = readSaved();
      if (saved) state = { ...state, products: saved.products, savedAt: saved.savedAt, fresh: false };
    }
    return state;
  });

  useEffect(() => {
    listeners.add(setSnap);
    setSnap(state);
    if (!state.fresh || Date.now() - (state.savedAt || 0) > REFRESH_AFTER_MS) load();
    return () => listeners.delete(setSnap);
  }, []);

  const reload = useCallback(() => load(), []);
  return { ...snap, reload };
}

export function findVariant(products, variantId) {
  for (const p of products || []) {
    const v = p.variants.find((x) => String(x.id) === String(variantId));
    if (v) return { product: p, variant: v };
  }
  return null;
}
