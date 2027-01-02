import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { cancelOrder, confirmReceived, confirmTransport, getOrder, setOrderStage } from "../api/orders";
import { deleteOrder } from "../api/admin";
import useAutoRefresh from "../hooks/useAutoRefresh";
import { useOrderAgain } from "../hooks/useOrderAgain";
import { usePaystackReturn } from "../hooks/usePaystackReturn";
import { apiErrorMessage } from "../utils/apiError";
import { dayTime } from "../utils/dates";
import { homeFor, mayCancel, DELIVERY_WORKING_DAYS, EDIT_WINDOW_HOURS } from "../utils/orderRules";
import { assignedLabel, buyerRoleLabel, isPersonalOrder } from "../utils/roleLabels";
import { groupOrderItems, lineFromOrderItem, packsText } from "../utils/pricing";
import { Button, ConfirmModal, EmptyState, IconButton, Icon, Notice, SectionTitle, Skeleton, SkeletonRows, useToast } from "../components/ui";
import Money from "../components/Money";
import { awaitingHalf, isBatchB } from "../utils/orderStage";
import OrderTracker from "../components/order/OrderTracker";
import PaymentPanel from "../components/order/PaymentPanel";
import EditItems from "../components/order/EditItems";
import ItemRow from "../components/order/ItemRow";
import { RecordShortfall, ShortfallList } from "../components/order/Shortfall";

export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [failed, setFailed] = useState(null); // null | "missing" | message
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(null); // which confirm box is open
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const { orderAgain, busyId, ready } = useOrderAgain();

  const refresh = useCallback(async () => {
    const fresh = await getOrder(id);
    setOrder(fresh);
    setFailed(null);
    return fresh;
  }, [id]);

  const load = useCallback(() => {
    setFailed(null);
    refresh().catch((err) => {
      const status = err?.response?.status;
      setFailed(status === 404 || status === 403 || status === 400 ? "missing" : apiErrorMessage(err, "Couldn't open this order."));
    });
  }, [refresh]);

  useEffect(() => {
    setOrder(null);
    setEditing(false);
    load();
  }, [load]);

  const paystack = usePaystackReturn(setOrder);
  useAutoRefresh(() => {
    if (order && !editing && paystack?.state !== "checking") refresh().catch(() => {});
  }, 60000);

  // "Pay" links from other pages end in ?pay=1: bring the payment into view.
  const wantsPay = searchParams.get("pay") === "1";
  const orderReady = Boolean(order);
  useEffect(() => {
    if (wantsPay && orderReady) document.getElementById("payment-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [wantsPay, orderReady]);

  const home = homeFor(user);
  const cameBackFromPaystack = useRef(Boolean(searchParams.get("paystack_ref")));
  const goBack = () => {
    // From inside the app, go back to the exact tab they came from. Opened
    // directly or returning from Paystack, "back" would leave the site.
    if (location.key !== "default" && !cameBackFromPaystack.current && !location.state?.placed) navigate(-1);
    else navigate(home);
  };

  if (failed && !order) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        {failed === "missing" ? (
          <EmptyState icon="receipt" title="We can't find that order" action={<Button to={home}>Go to my orders</Button>}>
            It may have been removed, or it belongs to another account.
          </EmptyState>
        ) : (
          <EmptyState icon="wifi-slash" title="Couldn't open this order" action={<Button icon="arrows-clockwise" onClick={load}>Try again</Button>}>
            {failed}
          </EmptyState>
        )}
      </div>
    );
  }
  if (!order) return <OrderSkeleton />;

  const isAdmin = user?.role === "admin";
  const isBuyer = order.customer_id === user?.id;
  const isPlacer = order.placed_by_user_id === user?.id;
  const isAssignedStaff = order.buyerKind === "customer" && user?.role === "distributor" && order.distributor_id === user?.distributor_id;
  const cancelled = order.status === "cancelled";
  const open = ["pending", "paid"].includes(order.status);
  const canModify = open && !order.stage.production && (isBuyer || isPlacer || isAdmin);
  const canCancel = canModify && mayCancel(user);
  const changeIt = canCancel ? "change or cancel" : "change";
  const hoursLeft = Math.max(1, Math.ceil(EDIT_WINDOW_HOURS - (Date.now() - new Date(order.created_at).getTime()) / 3_600_000));
  const paid = order.payment.totalPaid;
  const settled = order.payment.percent >= 100;
  const role = buyerRoleLabel(order.buyerKind);
  const toConfirm = [
    !order.stage.received.admin && ["admin", "Admin"],
    order.buyerKind === "customer" && !order.stage.received.staff && ["staff", "Sales rep"],
    !order.stage.received.buyer && ["buyer", role],
  ].filter(Boolean);
  const items = groupOrderItems(order.items);
  const packs = items.reduce((sum, it) => sum + lineFromOrderItem(it).packs, 0);
  const buyerToConfirm = isBuyer && !cancelled && !order.stage.received.buyer && order.stage.transport;
  const staffToConfirm = isAssignedStaff && !cancelled && !order.stage.received.staff;

  const pdf = async (make) => {
    try {
      const receipts = await import("../utils/receipt");
      await make(receipts, { generatedFor: isAdmin ? "Admin copy" : isAssignedStaff ? "Sales rep copy" : "Customer copy" });
    } catch {
      toast("Couldn't make the PDF. Check your connection and try again.", { tone: "error" });
    }
  };
  const maySeeReceipts = isBuyer || isAdmin || isAssignedStaff;

  const ACTIONS = {
    transport: { title: "Mark this order as on the way?", body: <>Do this when {order.order_number} for <strong>{order.customer_name}</strong> has left. Its expiry countdown starts now. Tap On the way on the tracker to undo.</>, confirm: "Yes, it's on the way", run: () => confirmTransport(order.id), done: "Marked as on the way" },
    admin: { title: "Confirm it was received?", body: <>This is the admin confirmation for {order.order_number}. Tap Received on the tracker twice to undo.</>, confirm: "Yes, confirm", run: () => confirmReceived(order.id, "admin"), done: "Received confirmed for admin" },
    staff: { title: isAdmin ? "Confirm for the sales rep?" : "Confirm it was received?", body: isAdmin ? <>Records that {order.sales_rep_name || "the sales rep"} says {order.order_number} was received.</> : <>Tells Lumine that <strong>{order.customer_name}</strong> has order {order.order_number}. It can't be undone.</>, confirm: "Yes, confirm", run: () => confirmReceived(order.id, "staff"), done: "Received confirmed" },
    buyer: { title: `Confirm for the ${role.toLowerCase()}?`, body: <>Records that <strong>{order.customer_name}</strong> says {order.order_number} was received.</>, confirm: "Yes, confirm", run: () => confirmReceived(order.id, "buyer"), done: `Received confirmed for the ${role.toLowerCase()}` },
    mine: { title: "Has your order reached you?", body: <>Confirm only when you have everything in {order.order_number}. This can't be undone.</>, confirm: "Yes, I have it", run: () => confirmReceived(order.id), done: "Thank you. Marked as received" },
    cancel: {
      title: "Cancel this order?",
      body: (
        <>
          <p>Order {order.order_number} will be cancelled. This can't be undone.</p>
          {paid > 0 && <p className="mt-2 font-semibold"><Money value={paid} /> has already been paid on it. Cancelling doesn't send that back by itself, so {isAdmin ? "arrange the refund with the buyer." : "call the team on +234 703 110 2978 about it."}</p>}
        </>
      ),
      confirm: "Cancel order", cancel: "Keep it", danger: true, run: () => cancelOrder(order.id), done: "Order cancelled",
    },
    remove: { title: "Delete this order?", body: <>{order.order_number} for <strong>{order.customer_name}</strong> moves to Trash. You can bring it back from the Trash tab.</>, confirm: "Delete order", danger: true, run: () => deleteOrder(order.id), done: "Order moved to Trash", leave: true },
  };
  const action = asking && ACTIONS[asking];

  const runAction = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await action.run();
      toast(action.done);
      setAsking(null);
      if (action.leave) navigate(home);
      else await refresh();
    } catch (err) {
      setActionError(apiErrorMessage(err, "That didn't work. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  const toggleStage = async (stage, done) => {
    setBusy(true);
    try {
      setOrder(await setOrderStage(order.id, stage, done));
      const name = { production: "In production", transport: "On the way", received: "Received" }[stage];
      toast(done ? `Marked: ${name}` : `Unmarked: ${name}`);
    } catch (err) {
      toast(apiErrorMessage(err, "That didn't work. Please try again."), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };
  const ask = (name) => {
    setActionError(null);
    setAsking(name);
  };

  return (
    <div className="max-w-page mx-auto px-4 sm:px-6 pt-5 pb-14">
      <button type="button" onClick={goBack} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-navy-700 min-h-[44px] -ml-1">
        <Icon name="caret-left" size={18} /> Back to orders
      </button>

      <header className="mt-1 mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-1 !font-body">
            <span className="price text-[1.8rem] sm:text-[2.6rem] leading-none">{order.order_number}</span>
            <IconButton name="copy" label="Copy the order number" iconSize={20} className="text-navy-900/70 hover:bg-frost-100"
              onClick={() => navigator.clipboard?.writeText(order.order_number).then(() => toast("Order number copied"), () => {})} />
          </h1>
          <p className="mt-1.5 text-[15px] text-navy-900/75">
            Placed {dayTime(order.created_at)}
            {!isBuyer && <> for <strong className="text-navy-900">{order.customer_name}</strong></>}
          </p>
        </div>
        {isBuyer && (settled || cancelled) && items.length > 0 && (
          <Button variant="outline" icon="repeat" loading={busyId === order.id} disabled={!ready} onClick={() => orderAgain(order.id)}>Order this again</Button>
        )}
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] items-start">
        <div className="flex flex-col gap-5 min-w-0">
          <PaystackResult result={paystack} />
          {location.state?.placed && paid === 0 && !paystack && !cancelled && (
            <Notice tone="success" icon="check-circle-fill" title="Order placed">
              Pay below to finish. It arrives within {DELIVERY_WORKING_DAYS} working days of ordering, and you can follow it on this page.
            </Notice>
          )}
          {cancelled ? (
            <Notice tone="danger" icon="prohibit" title="This order was cancelled">
              Nothing more needs to be paid on it.{paid > 0 && <> <Money value={paid} /> had been paid. For a refund, talk to the team.</>}
            </Notice>
          ) : (
            <OrderTracker order={order} isBuyer={isBuyer} showConfirmations={isAdmin} onToggle={isAdmin ? toggleStage : undefined} busy={busy} />
          )}

          {isBuyer && !cancelled && isBatchB(order) && !settled && !order.stage.transport && (
            <Notice tone="warning" icon="wallet" title="Pay at least 50% before production starts">
              Your order will not leave the factory until it is paid 100%.
            </Notice>
          )}

          {staffToConfirm && !order.stage.transport && (
            <div className="panel p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[15px] flex-1 min-w-[180px]">Already handed over to {order.customer_name}?</p>
              <Button variant="outline" icon="check" onClick={() => ask("staff")}>Confirm it was received</Button>
            </div>
          )}

          {(buyerToConfirm || (staffToConfirm && order.stage.transport)) && (
            <div className="rounded-card bg-gold-500 p-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              <p className="flex-1 min-w-[200px] font-display font-extrabold text-xl leading-tight">
                {buyerToConfirm ? "Has your order reached you?" : `Has ${order.customer_name} received it?`}
              </p>
              <Button variant="navy" icon="check" onClick={() => ask(buyerToConfirm ? "mine" : "staff")}>Yes, confirm it</Button>
            </div>
          )}

          {isAdmin && (
            <section aria-label="Admin actions" className="panel p-4 sm:p-5">
              <SectionTitle title="Admin" />
              <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
                {!cancelled && !order.stage.transport && <Button variant="navy" icon="truck" className="max-sm:w-full" onClick={() => ask("transport")}>Mark as on the way</Button>}
                {!cancelled && toConfirm.length > 0 && (
                  <div role="group" aria-labelledby="received-for">
                    <p id="received-for" className="text-[15px] text-navy-900/75 mb-2">Mark as received for</p>
                    <div className="flex flex-wrap gap-2">
                      {toConfirm.map(([key, label]) => <Button key={key} size="sm" className="!min-h-[44px]" variant="outline" icon="check" aria-label={`Mark as received for the ${label.toLowerCase()}`} onClick={() => ask(key)}>{label}</Button>)}
                    </div>
                  </div>
                )}
                <Button variant="danger-outline" icon="trash" className="sm:ml-auto" onClick={() => ask("remove")}>Delete</Button>
              </div>
            </section>
          )}
        </div>

        <div className="lg:row-span-2 lg:sticky lg:top-24 min-w-0">
          <PaymentPanel
            order={order}
            canPay={isBuyer}
            isTheirRep={isAssignedStaff || (isPlacer && !isBuyer && !isAdmin)}
            isAdmin={isAdmin}
            onChanged={refresh}
            onReceipt={maySeeReceipts ? (p) => pdf((r, o) => r.downloadPaymentReceipt(order, p, o)) : undefined}
            onInvoice={maySeeReceipts ? () => pdf((r, o) => r.downloadOrderReceipt(order, o)) : undefined}
          />
        </div>

        <div className="flex flex-col gap-5 min-w-0">
          <section aria-label="What's in the order" className="panel p-4 sm:p-5">
            <SectionTitle title={editing && canModify ? "Change your order" : `${packsText(packs)} in this order`} className="!mb-1" />
            {editing && canModify ? (
              <EditItems order={order} canCancel={canCancel} onSaved={refresh} onClose={() => setEditing(false)} />
            ) : (
              <>
                <ul className="divide-y divide-frost-200">
                  {items.map((it) => {
                    const l = lineFromOrderItem(it);
                    return (
                      <ItemRow key={it.id} name={it.product_name} size={it.variant_size} detail={<>{packsText(l.packs)}, {it.quantity} bottles <span className="hidden sm:inline">at <Money value={l.packPrice} /> a pack</span></>}>
                        <p className="price text-xl leading-tight"><Money value={l.total} /></p>
                      </ItemRow>
                    );
                  })}
                </ul>
                <div className="flex items-baseline justify-between border-t border-frost-200 pt-3 mt-1">
                  <span className="font-bold">Total</span>
                  <span className="price text-2xl"><Money value={order.total_amount} /></span>
                </div>
                {canModify && (
                  <div className="mt-4 pt-4 border-t border-frost-200">
                    <p className="text-[15px] text-navy-900/80 mb-3 flex gap-2">
                      <Icon name="clock" size={20} className="text-navy-700" />
                      <span>
                        {awaitingHalf(order) ? <>You can {changeIt} this order until production starts.</> : hoursLeft <= 1 ? <>Less than an hour left to {changeIt} this order.</> : <><strong>{hoursLeft} hours left</strong> to {changeIt} this order. After that it goes into production.</>}
                        {!canCancel && <> To cancel it, <Link to={`/contact?cancel=${encodeURIComponent(order.order_number)}`} className="link">ask Lumine</Link>.</>}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <Button variant="outline" icon="pencil-simple" onClick={() => setEditing(true)}>Change order</Button>
                      {canCancel && <Button variant="danger-outline" onClick={() => ask("cancel")}>Cancel order</Button>}
                    </div>
                  </div>
                )}
                {!canModify && !isAdmin && open && order.stage.production && (
                  <p className="mt-3 text-sm text-navy-900/70">It has gone into production, so it can't be changed or cancelled any more.</p>
                )}
              </>
            )}
          </section>

          {order.shortfalls?.length > 0 && <ShortfallList shortfalls={order.shortfalls} />}
          {isAdmin && open && <RecordShortfall order={order} onSaved={refresh} />}
          <People order={order} isBuyer={isBuyer} role={role} />
        </div>
      </div>

      {action && (
        <ConfirmModal title={action.title} confirmLabel={action.confirm} cancelLabel={action.cancel} danger={action.danger} busy={busy} error={actionError} onConfirm={runAction} onClose={() => setAsking(null)}>
          {action.body}
        </ConfirmModal>
      )}
    </div>
  );
}

function People({ order, isBuyer, role }) {
  const personal = isPersonalOrder(order);
  if (isBuyer && personal) return null;
  const phone = order.customer_phone;
  return (
    <section aria-label="Who is on this order" className="panel p-4 sm:p-5">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-[15px]">
        {!isBuyer && (
          <>
            <dt className="text-navy-900/70">{role}</dt>
            <dd className="text-right">
              <strong className="block">{order.customer_name}</strong>
              {phone && <a href={`tel:${phone}`} className="link tnum inline-flex items-center gap-1.5 min-h-[44px] lg:min-h-[36px]"><Icon name="phone" size={16} />{phone}</a>}
            </dd>
          </>
        )}
        {!personal && (
          <>
            <dt className="text-navy-900/70">{assignedLabel(order)}</dt>
            <dd className="text-right font-semibold">{order.sales_rep_name || "Not assigned yet"}</dd>
          </>
        )}
      </dl>
    </section>
  );
}

// What came back from Paystack, said plainly.
function PaystackResult({ result }) {
  if (!result) return null;
  const amount = result.amount ? <Money value={result.amount} /> : "Your payment";
  if (result.state === "checking") {
    return (
      <Notice tone="gold" icon="hourglass-medium" title="Confirming your payment" role="status">
        Checking with Paystack. This can take up to a minute, so keep this page open.
      </Notice>
    );
  }
  if (result.state === "paid") {
    return (
      <Notice tone="success" icon="check-circle-fill" title="Payment received" role="status">
        {amount} is on this order now. Your receipt is in the payments list.
      </Notice>
    );
  }
  if (result.state === "failed") {
    return (
      <Notice tone="danger" title="That payment didn't go through">
        Nothing was added to this order. If money did leave your account, press "Recheck with Paystack" in the payments list, or call +234 703 110 2978.
      </Notice>
    );
  }
  if (result.state === "waiting") {
    return (
      <Notice tone="warning" icon="hourglass-medium" title="Still waiting for Paystack">
        Some payments take a few minutes. We keep checking by ourselves, and you can press "Recheck with Paystack" in the payments list.
      </Notice>
    );
  }
  return (
    <Notice tone="danger" icon="wifi-slash" title="Couldn't confirm the payment">
      We can't reach Lumine right now. When your connection is back, press "Recheck with Paystack" in the payments list.
    </Notice>
  );
}

function OrderSkeleton() {
  return (
    <div className="max-w-page mx-auto px-4 sm:px-6 pt-10 pb-14" role="status" aria-label="Opening the order">
      <Skeleton className="h-10 w-72 max-w-full mb-6" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <SkeletonRows rows={2} className="h-44" />
        <Skeleton className="h-96 !rounded-card" />
      </div>
    </div>
  );
}
