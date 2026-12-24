import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useShop, useFreshCart } from "../hooks/useShop";
import { useUrlState } from "../hooks/useUrlState";
import Seo from "../components/Seo";
import OrderingFor from "../components/shop/OrderingFor";
import OrderSteps from "../components/shop/OrderSteps";
import QuickOrder from "../components/shop/QuickOrder";
import Shelf, { ShelfSkeleton } from "../components/shop/Shelf";
import StickyBar from "../components/shop/StickyBar";
import { Button, EmptyState, Notice, PageTitle, Segmented, useToast } from "../components/ui";
import { isSalesRep } from "../utils/orderRules";

const VIEWS = [
  { value: "shelf", label: "Shelves", icon: "stack" },
  { value: "list", label: "Quick order", icon: "list-bullets" },
];

export default function Catalog() {
  const { user } = useAuth();
  const { ready, items, total, totalPacksInCart, forCustomer, setForCustomer } = useCart();
  const shop = useShop();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useUrlState("view", "shelf", ["shelf", "list"]);
  // Picked on the quick list but not in the cart yet. Kept here so the price
  // steps count it, and so looking at the shelves doesn't lose it.
  const [picked, setPicked] = useState({});
  const pickedPacks = view === "list" ? Object.values(picked).reduce((n, quarters) => n + quarters / 4, 0) : 0;
  useFreshCart();

  // Opened from a dashboard's "order for this person" link.
  useEffect(() => {
    if (!ready) return;
    const id = searchParams.get("forCustomer");
    const name = searchParams.get("forCustomerName");
    if (!id || !name) return;
    setForCustomer({ id, name, kind: searchParams.get("forKind") || "customer" });
    // Read once, then dropped from the address, so refreshing the page can't
    // switch back to this person after the order was changed to somebody else.
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        ["forCustomer", "forCustomerName", "forKind"].forEach((k) => next.delete(k));
        return next;
      },
      { replace: true }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const addAll = (lines) => {
    const ok = lines.every((l) => shop.add(l.variant, l.productName, l.quantity, { quiet: true }));
    if (ok) toast(`Added ${lines.length} ${lines.length === 1 ? "kind" : "kinds"} of yoghurt`, { action: { label: "View cart", to: "/cart" } });
    return ok;
  };

  const { products, error, loading } = shop;
  const savedOn = shop.savedAt ? new Date(shop.savedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null;

  return (
    <div className="max-w-page mx-auto px-3 sm:px-6 py-7 sm:py-10">
      <Seo
        title="Shop yoghurt"
        description="Order Lumine Full Cream, Lite and Sugar Free vanilla yoghurt in 35cl, 50cl and 1 litre, from a quarter pack. Delivered across Nigeria."
        path="/catalog"
      />
      <PageTitle
        title="Shop yoghurt"
        className="px-1 sm:px-0"
        actions={<Segmented label="How to show the shop" options={VIEWS} value={view} onChange={setView} />}
      >
        {view === "list" ? "Set how many packs of each, then add them all together." : "Tap a bottle to choose how many."}
      </PageTitle>

      <div className="flex flex-col gap-3 mb-4 empty:hidden">
        <OrderingFor />
        {shop.needsBuyer && (
          <Notice tone="info" title="You're looking at the shop as admin">
            To book an order for a distributor, go to <Link to="/admin?tab=distributors" className="link">Distributors</Link> and choose Book order.
          </Notice>
        )}
        {isSalesRep(user) && !forCustomer && (
          <Notice tone="info">
            This is for your own order. To order for a customer, pick them under <Link to="/distributor?tab=place-order" className="link">Place order</Link> on your dashboard.
          </Notice>
        )}
        {error && products && (
          <Notice tone="warning" icon="wifi-slash" title={navigator.onLine === false ? "Prices from your last visit" : "We can't reach Lumine right now"} action={<Button size="sm" variant="outline" onClick={shop.reload} loading={loading}>Try again</Button>}>
            This phone or computer saved them on {savedOn}. Your order will use today's prices.
          </Notice>
        )}
        {shop.isDistributor && products && <OrderSteps products={products} totalPacks={totalPacksInCart + pickedPacks} />}
      </div>

      {!products && error && (
        <EmptyState icon="wifi-slash" title="The shop didn't load" action={<Button onClick={shop.reload} loading={loading} icon="arrows-clockwise">Try again</Button>}>
          We can't reach Lumine right now. Check your internet connection and try again.
        </EmptyState>
      )}

      {!products && !error && (
        <div className="flex flex-col gap-4">
          <ShelfSkeleton />
          <ShelfSkeleton />
        </div>
      )}

      {products && products.length === 0 && (
        <EmptyState icon="storefront" title="Nothing on the shelves right now" action={<Button to="/contact">Contact us</Button>}>
          Get in touch with the team to know when stock is back.
        </EmptyState>
      )}

      {products && products.length > 0 && (view === "list" ? (
        <QuickOrder products={products} isDistributor={shop.isDistributor} packsInCart={totalPacksInCart} amounts={picked} setAmounts={setPicked} onAddAll={addAll} />
      ) : (
        <div className="flex flex-col gap-3 sm:gap-4">
          {products.filter((p) => p.variants.length > 0).map((p, i) => (
            <Shelf key={p.id} product={p} isDistributor={shop.isDistributor} totalPacks={totalPacksInCart} cartPacks={shop.cartPacks} onPick={shop.onPick} eager={i === 0} />
          ))}
        </div>
      ))}

      {view === "shelf" && items.length > 0 && (
        <StickyBar total={total} packs={totalPacksInCart} className="lg:hidden">
          <Button to="/cart">View cart</Button>
        </StickyBar>
      )}
      {shop.sheet}
    </div>
  );
}
