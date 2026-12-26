import { useCallback, useEffect, useState } from "react";
import { listProducts, getProductVariants } from "../api/products";
import { byFlavour, bySize } from "../utils/flavours";
import { useAuth } from "../context/AuthContext";

// One shared copy of the product list, sizes and prices for the whole app.
//
// The last good copy is kept on the phone, so on a slow network the shop opens
// straight away with the prices from last time while the current ones load
// behind it. `fresh` says whether what's on screen came from the server during
// this visit. The server always prices the real order itself.
//
// Approved distributors are sent extra price steps, so each copy remembers who
// it was loaded for, and nobody else is shown the steps in it.
const STORAGE_KEY = "lumine_catalogue_v2";
const REFRESH_AFTER_MS = 60 * 1000;

let state = { products: null, savedAt: null, viewer: null, fresh: false, loading: true, error: null };
const listeners = new Set();
let inflight = null;

function set(next) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn(state));
}

function readSaved() {
  try {
    localStorage.removeItem("lumine_catalogue_v1");
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.products?.length) return saved;
  } catch {
    // unreadable copy: ignore it and load from the server
  }
  return null;
}

function withoutSteps(products) {
  return products.map((p) => ({ ...p, variants: p.variants.map((v) => ({ ...v, priceTiers: [] })) }));
}

// The saved copy as `viewer` may see it (null until we know who that is).
function savedFor(viewer) {
  const saved = readSaved();
  if (!saved) return { products: null, savedAt: null };
  const own = viewer !== null && saved.viewer === viewer;
  return { products: own ? saved.products : withoutSteps(saved.products), savedAt: saved.savedAt };
}

async function load() {
  const viewer = state.viewer;
  if (viewer === null) return;
  if (inflight?.viewer === viewer) return inflight.done;
  const mine = { viewer };
  inflight = mine;
  set({ loading: true, error: null });
  mine.done = (async () => {
    try {
      const list = await listProducts();
      const products = await Promise.all(
        [...list].sort(byFlavour).map(async (p) => {
          const variants = await getProductVariants(p.id);
          return { id: p.id, name: p.name, category: p.category, image_url: p.image_url, variants: [...variants].sort(bySize) };
        })
      );
      if (inflight !== mine) return; // someone signed in or out meanwhile
      const savedAt = Date.now();
      set({ products, savedAt, fresh: true, loading: false, error: null });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ products, savedAt, viewer }));
      } catch {
        // storage full or blocked: the shop still works, it just isn't saved
      }
    } catch (err) {
      if (inflight === mine) set({ loading: false, error: err });
    } finally {
      if (inflight === mine) inflight = null;
    }
  })();
  return mine.done;
}

export function useCatalogue() {
  const { user, loading: signingIn } = useAuth();
  const viewer = signingIn ? null : String(user?.id ?? "guest");
  const [snap, setSnap] = useState(() => {
    if (!state.products) state = { ...state, ...savedFor(null) };
    return state;
  });

  useEffect(() => {
    listeners.add(setSnap);
    setSnap(state);
    if (viewer !== null) {
      if (state.viewer !== viewer) {
        set({ ...savedFor(viewer), viewer, fresh: false });
        load();
      } else if (!state.fresh || Date.now() - (state.savedAt || 0) > REFRESH_AFTER_MS) load();
    }
    return () => listeners.delete(setSnap);
  }, [viewer]);

  const reload = useCallback(() => load(), []);
  return { ...snap, fresh: snap.fresh && snap.viewer === viewer, reload };
}

export function findVariant(products, variantId) {
  for (const p of products || []) {
    const v = p.variants.find((x) => String(x.id) === String(variantId));
    if (v) return { product: p, variant: v };
  }
  return null;
}
