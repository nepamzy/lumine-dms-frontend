import { Link, useNavigate } from "react-router-dom";
import { useCart, resolveUnitPrice } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useCatalogue } from "../hooks/useCatalogue";
import { useFreshCart } from "../hooks/useShop";
import { useUnpaidOrder } from "../hooks/useUnpaidOrder";
import Seo from "../components/Seo";
import PageSkeleton from "../components/PageSkeleton";
import Bottle from "../components/shop/Bottle";
import CartLine from "../components/shop/CartLine";
import CheckoutSteps from "../components/shop/CheckoutSteps";
import OrderingFor from "../components/shop/OrderingFor";
import OrderSteps from "../components/shop/OrderSteps";
import StickyBar from "../components/shop/StickyBar";
import { Button, Notice, PageTitle, useToast } from "../components/ui";
import { prettyName, sizeLabel } from "../utils/flavours";
import { naira, packUnits, packsText } from "../utils/pricing";
import { CUSTOMER_FIRST_PAYMENT_PERCENT, isSalesRep, repMaxPacks } from "../utils/orderRules";

function EmptyCart({ user }) {
  return (
    <div className="max-w-page mx-auto px-6 py-14 sm:py-20 flex flex-col items-center text-center">
      <Seo title="Your cart" path="/cart" />
      <div aria-hidden="true" className="flex items-end justify-center gap-2">
        <Bottle name="lite" size="35cl" alt="" eager cm="8px" />
        <Bottle name="full cream" size="1L" alt="" eager cm="8px" />
        <Bottle name="sugar free" size="50cl" alt="" eager cm="8px" />
      </div>
      <h1 className="text-4xl mt-7">Your cart is empty</h1>
      <p className="mt-2 text-lg text-navy-900/80">A quarter pack is enough to start.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button to="/catalog" size="lg">Shop yoghurt</Button>
        {user?.role === "customer" && <Button to="/account" size="lg" variant="outline">Repeat a past order</Button>}
      </div>
    </div>
  );
}

export default function Cart() {
  const { items, ready, addItem, updateQuantity, removeItem, total, forCustomer, isDistributor, totalPacksInCart } = useCart();
  const { user } = useAuth();
  const { products } = useCatalogue();
  const navigate = useNavigate();
  const toast = useToast();
  useFreshCart();

  const buyerId = forCustomer?.id || (user && user.role !== "admin" ? user.id : null);
  const unpaid = useUnpaidOrder(buyerId);

  if (!ready) return <PageSkeleton />;
  if (items.length === 0) return <EmptyCart user={user} />;

  const lines = items.map((item) => ({ item, unitPrice: resolveUnitPrice(item, isDistributor, totalPacksInCart) }));
  const normal = items.reduce((sum, i) => sum + (Number(i.packPrice) / packUnits(i.size)) * i.quantity, 0);
  const saving = normal - total;
  const bottles = items.reduce((n, i) => n + i.quantity, 0);
  const off = items.filter((i) => i.unavailable);
  const repOwnOrder = isSalesRep(user) && !forCustomer;
  const maxPacks = repMaxPacks(user?.id);
  const overRepLimit = repOwnOrder && totalPacksInCart > maxPacks;
  const needsBuyer = user?.role === "admin" && !forCustomer;
  const blocked = Boolean(unpaid) || off.length > 0 || overRepLimit || needsBuyer;
  const paysInParts = !isDistributor && !repOwnOrder;

  const remove = (item) => {
    removeItem(item.variantId);
    toast(`Removed ${prettyName(item.productName)} ${sizeLabel(item.size)}`, {
      tone: "info",
      action: {
        label: "Undo",
        onClick: () => addItem({ id: item.variantId, size: item.size, priceTiers: item.priceTiers, packPrice: item.packPrice }, item.productName, item.quantity),
      },
    });
  };

  const checkout = () => (user ? navigate("/checkout") : navigate("/login", { state: { from: "/cart" } }));
  const action = user ? "Check out" : "Sign in to check out";

  return (
    <div className="max-w-page mx-auto px-3 sm:px-6 py-7 sm:py-10">
      <Seo title="Your cart" path="/cart" />
      <div className="px-1 sm:px-0">
        <CheckoutSteps current={0} />
        <PageTitle title="Your cart" />
      </div>

      <div className="grid gap-5 lg:gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="flex flex-col gap-4 min-w-0">
          <OrderingFor />

          {unpaid && (
            <Notice
              tone="warning"
              title={forCustomer ? `${forCustomer.name} has an order to finish paying` : "Finish paying your last order first"}
              action={<Button size="sm" to={`/orders/${unpaid.id}?pay=1`}>Go to {unpaid.order_number}</Button>}
            >
              Order {unpaid.order_number} is {unpaid.paymentPercent.toFixed(0)}% paid. A new order can be placed once it's paid in full. This cart will keep until then.
            </Notice>
          )}
          {off.length > 0 && (
            <Notice tone="danger" title={off.length === 1 ? "One item isn't available right now" : `${off.length} items aren't available right now`}>
              Remove {off.map((i) => `${prettyName(i.productName)} ${sizeLabel(i.size)}`).join(", ")} to carry on, or <Link to={`/contact?stock=${encodeURIComponent(off.map((i) => `${prettyName(i.productName)} ${sizeLabel(i.size)}`).join(", "))}`} className="link">ask the team</Link> when it'll be back.
            </Notice>
          )}
          {overRepLimit && (
            <Notice tone="danger" title={`Sales rep orders stop at ${maxPacks} packs`}>
              Take out {packsText(totalPacksInCart - maxPacks)} to carry on.
            </Notice>
          )}
          {needsBuyer && (
            <Notice tone="info" title="Choose who this order is for">
              Go to <Link to="/admin?tab=distributors" className="link">Distributors</Link> and choose Book order next to their name.
            </Notice>
          )}
          {isDistributor && products && <OrderSteps products={products} totalPacks={totalPacksInCart} />}

          <ul className="panel divide-y divide-frost-200">
            {lines.map(({ item, unitPrice }) => (
              <CartLine key={item.variantId} item={item} unitPrice={unitPrice} onQuantity={(q) => updateQuantity(item.variantId, q)} onRemove={() => remove(item)} />
            ))}
          </ul>
          <div>
            <Button to="/catalog" variant="ghost" icon="plus" className="!px-2">Add more yoghurt</Button>
          </div>
        </div>

        <aside className="panel p-5 lg:sticky lg:top-24" aria-label="Order total">
          <dl className="flex flex-col gap-2.5 text-[15px]">
            <div className="flex justify-between gap-4">
              <dt>{packsText(totalPacksInCart)}</dt>
              <dd className="text-navy-900/75">{bottles} bottles</dd>
            </div>
            {saving > 0.5 && (
              <>
                <div className="flex justify-between gap-4">
                  <dt>Normal price</dt>
                  <dd className="tnum">{naira(normal)}</dd>
                </div>
                <div className="flex justify-between gap-4 text-status-success font-bold">
                  <dt>Your distributor saving</dt>
                  <dd className="tnum">−{naira(saving)}</dd>
                </div>
              </>
            )}
            <div className="flex justify-between items-baseline gap-4 border-t border-frost-200 pt-3">
              <dt className="text-lg font-bold">Total</dt>
              <dd className="price text-[2rem] leading-none">{naira(total)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[15px] text-navy-900/80">
            {repOwnOrder
              ? "Sales rep orders are paid in full before they go out."
              : paysInParts
                ? <>You pay after placing the order. Start with <strong className="text-navy-900">{naira(Math.ceil((total * CUSTOMER_FIRST_PAYMENT_PERCENT) / 100))}</strong> ({CUSTOMER_FIRST_PAYMENT_PERCENT}%) or pay it all.</>
                : "You pay after placing the order, from the order page."}
          </p>
          <Button full size="lg" className="mt-5 hidden lg:inline-flex" onClick={checkout} disabled={blocked}>
            {action}
          </Button>
          {!user && (
            <p className="mt-4 text-[15px] text-center">
              New to Lumine? <Link to="/register" className="link">Open an account</Link>
            </p>
          )}
        </aside>
      </div>

      <StickyBar total={total} packs={totalPacksInCart} className="lg:hidden">
        <Button onClick={checkout} disabled={blocked}>{action}</Button>
      </StickyBar>
    </div>
  );
}
