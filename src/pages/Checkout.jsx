import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useCart, resolveUnitPrice } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useFreshCart } from "../hooks/useShop";
import { createOrder } from "../api/orders";
import { acknowledgePaymentNotice } from "../api/auth";
import Seo from "../components/Seo";
import PageSkeleton from "../components/PageSkeleton";
import CartLine from "../components/shop/CartLine";
import CheckoutSteps from "../components/shop/CheckoutSteps";
import DeliverTo from "../components/shop/DeliverTo";
import { Button, Icon, Modal, Notice, PageTitle } from "../components/ui";
import { apiErrorMessage } from "../utils/apiError";
import { naira, packsText } from "../utils/pricing";
import { CUSTOMER_FIRST_PAYMENT_PERCENT, DELIVERY_WORKING_DAYS, EDIT_WINDOW_HOURS, isSalesRep, mayCancel } from "../utils/orderRules";

// Customers read and accept this once, before their first order.
function PaymentNotice({ onDone }) {
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const accept = async () => {
    setError(null);
    setBusy(true);
    try {
      await acknowledgePaymentNotice();
      await onDone();
    } catch (err) {
      setError(apiErrorMessage(err, "That didn't go through. Try again, or refresh the page."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-8 sm:py-14">
      <Seo title="Before you order" path="/checkout" />
      <div className="panel p-5 sm:p-8">
        <span className="w-14 h-14 rounded-full bg-gold-200 inline-flex items-center justify-center">
          <Icon name="shield-check-fill" size={30} />
        </span>
        <h1 className="text-3xl sm:text-4xl mt-4">Only pay on this site</h1>
        <div className="mt-3 space-y-3 text-navy-900/85 leading-relaxed">
          <p>
            All payment for your Lumine orders happens right here, from your order page. We don't accept cash, payment by hand, or payment through any other channel.
          </p>
          <p>
            If it didn't go through the Pay button on your order page, it isn't recorded as paid and won't count toward your order. This protects you: every payment you make is tracked, timed, and there for you to see at any time.
          </p>
        </div>
        <label className="mt-5 flex items-start gap-3 rounded-ctl bg-frost-100 p-4 cursor-pointer">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-1 w-5 h-5 accent-navy-900 shrink-0" />
          <span>I understand that all payment happens on this site, and that no payment made outside it is valid.</span>
        </label>
        {error && <p role="alert" className="mt-4 text-status-danger font-semibold">{error}</p>}
        <Button full size="lg" className="mt-5" disabled={!checked} loading={busy} onClick={accept}>
          Continue to my order
        </Button>
      </div>
    </div>
  );
}

export default function Checkout() {
  const { items, ready, total, clearCart, forCustomer, isDistributor, totalPacksInCart } = useCart();
  const { user, refreshUser } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [error, setError] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const navigate = useNavigate();
  useFreshCart();

  if (!ready || placed) return <PageSkeleton />;
  if (items.length === 0) return <Navigate to="/cart" replace />;
  if (user?.role === "customer" && !user?.acknowledged_payment_notice) return <PaymentNotice onDone={refreshUser} />;

  const repOwnOrder = isSalesRep(user) && !forCustomer;
  const bottles = items.reduce((n, i) => n + i.quantity, 0);

  const placeOrder = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const order = await createOrder(
        items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        forCustomer?.id,
        forCustomer?.kind
      );
      setPlaced(true);
      clearCart();
      navigate(`/orders/${order.id}`, { replace: true, state: { placed: true } });
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't place your order. Check your cart and try again."));
      setConfirming(false);
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-page mx-auto px-3 sm:px-6 py-7 sm:py-10">
      <Seo title="Place your order" path="/checkout" />
      <div className="px-1 sm:px-0">
        <CheckoutSteps current={1} />
        <PageTitle title="Check and place your order">You pay on the next page, once the order is placed.</PageTitle>
      </div>

      <div className="grid gap-5 lg:gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="flex flex-col gap-4 min-w-0">
          {forCustomer && (
            <Notice tone="gold" icon="user-circle" title={forCustomer.kind === "distributor" ? `Restock order for ${forCustomer.name}` : `Order for ${forCustomer.name}`}>
              {forCustomer.kind === "distributor"
                ? "They'll pay from their own order page, or you can record a payment as admin."
                : "Payment is made from the order page afterwards, by them, or by you if they don't have a login."}
            </Notice>
          )}
          {repOwnOrder && (
            <Notice tone="info">
              This is your own order, not one for a customer. Sales rep orders are paid <strong>100% upfront</strong>, with no part payments.
            </Notice>
          )}
          {!forCustomer && user?.role !== "admin" && <DeliverTo />}
          <ul className="panel divide-y divide-frost-200">
            {items.map((item) => (
              <CartLine key={item.variantId} item={item} unitPrice={resolveUnitPrice(item, isDistributor, totalPacksInCart)} readOnly />
            ))}
          </ul>
          <div>
            <Button to="/cart" variant="ghost" icon="caret-left" className="!px-2">Change something</Button>
          </div>
        </div>

        <aside className="panel p-5 lg:sticky lg:top-24" aria-label="Order total">
          <p className="flex justify-between text-[15px]">
            <span>{packsText(totalPacksInCart)}</span>
            <span className="text-navy-900/75">{bottles} bottles</span>
          </p>
          <p className="flex justify-between items-baseline gap-4 border-t border-frost-200 pt-3 mt-3">
            <span className="text-lg font-bold">Total</span>
            <span className="price text-[2rem] leading-none">{naira(total)}</span>
          </p>
          <ul className="mt-4 space-y-2.5 text-[15px] text-navy-900/85">
            <li className="flex gap-2.5"><Icon name="truck" size={20} className="mt-0.5 text-navy-700" /> Arrives within {DELIVERY_WORKING_DAYS} working days</li>
            <li className="flex gap-2.5"><Icon name="pencil-simple" size={20} className="mt-0.5 text-navy-700" /> {mayCancel(user) ? "Change or cancel it" : "Change it"} for {EDIT_WINDOW_HOURS} hours</li>
            {!repOwnOrder && !isDistributor && (
              <li className="flex gap-2.5"><Icon name="credit-card" size={20} className="mt-0.5 text-navy-700" /> Pay {CUSTOMER_FIRST_PAYMENT_PERCENT}% or more to start</li>
            )}
          </ul>
          {error && (
            <p role="alert" className="mt-4 rounded-ctl bg-status-danger-soft px-3.5 py-3 text-[15px] font-semibold text-status-danger">{error}</p>
          )}
          <Button full size="lg" className="mt-5" onClick={() => setConfirming(true)} disabled={submitting}>
            Place order
          </Button>
        </aside>
      </div>

      {confirming && (
        <Modal
          size="sm"
          title="Before you confirm"
          dismissible={!submitting}
          onClose={() => setConfirming(false)}
          footer={
            <div className="flex gap-2.5">
              <Button variant="outline" className="flex-1" onClick={() => setConfirming(false)} disabled={submitting}>Go back</Button>
              <Button className="flex-1" onClick={placeOrder} loading={submitting} data-autofocus>Place order</Button>
            </div>
          }
        >
          <p className="text-navy-900/85 leading-relaxed">
            You'll receive your yoghurt within <strong className="text-navy-900">{DELIVERY_WORKING_DAYS} working days</strong> of placing this order.
            {!repOwnOrder && !forCustomer && " If under 65% is paid by the time it arrives, you'll have 2 weeks to complete payment."}
          </p>
          <p className="price text-3xl mt-4">{naira(total)}</p>
        </Modal>
      )}
    </div>
  );
}
