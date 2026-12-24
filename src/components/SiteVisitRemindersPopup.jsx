import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { listMyOrders, listExpiringOrders } from "../api/orders";
import { usePopupTurn } from "../hooks/usePopupTurn";
import { flavourList } from "../utils/flavours";
import { Badge, Button, Modal, ProgressBar } from "./ui";
import Money from "./Money";

// Comes up once each time the site is opened, by design, when the person has an
// order that isn't fully paid or stock that's getting close to its expiry date.
// Admin sees every order's expiry, a sales rep their customers', everybody else
// their own.
export default function SiteVisitRemindersPopup() {
  const { user } = useAuth();
  const { forCustomer } = useCart();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [unpaid, setUnpaid] = useState(null);
  const [expiring, setExpiring] = useState(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    setUnpaid(null);
    setExpiring(null);
    setClosed(false);
    if (!user) return;

    if (user.role !== "admin") {
      listMyOrders()
        .then((orders) => {
          // Reps and distributors also get their customers' orders in this
          // list, but only the buyer can pay.
          const mine = orders.filter((o) => o.customer_id === user.id && o.status !== "cancelled" && o.paymentPercent < 100);
          setUnpaid(mine.sort((a, b) => a.paymentPercent - b.paymentPercent)[0] || null);
        })
        .catch(() => {});
    }
    listExpiringOrders()
      .then((rows) => {
        // Green means more than 40 of its 50 days are left. That isn't news.
        const soon = rows.filter((r) => r.band !== "green").sort((a, b) => a.daysRemaining - b.daysRemaining);
        setExpiring(soon[0] || null);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Every dashboard already opens with this same news at the top, so the pop-up
  // would only cover it up there. It also waits while somebody is placing an
  // order for a customer.
  const onDashboard = ["/account", "/distributor", "/admin"].includes(pathname);
  const show = usePopupTurn("reminders", 1, user && !closed && !onDashboard && !forCustomer && (unpaid || expiring));
  if (!show) return null;

  const left = unpaid ? Math.max(0, Number(unpaid.total_amount) - Number(unpaid.paid_amount || 0)) : 0;
  const pay = () => {
    setClosed(true);
    navigate(`/orders/${unpaid.id}?pay=1`);
  };

  return (
    <Modal
      size="sm"
      title={unpaid ? "You have an order to finish paying" : "Some stock is close to expiring"}
      onClose={() => setClosed(true)}
      footer={
        <div className="flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={() => setClosed(true)}>{unpaid ? "Later" : "OK"}</Button>
          {unpaid && <Button className="flex-1" onClick={pay}>Pay now</Button>}
        </div>
      }
    >
      {unpaid && (
        <div>
          <p className="price text-4xl leading-none"><Money value={left} /></p>
          <p className="text-[15px] text-navy-900/75 mt-1.5">left on order {unpaid.order_number}</p>
          <ProgressBar percent={unpaid.paymentPercent} className="mt-3" label="How much is paid" />
          <p className="text-sm text-navy-900/70 mt-1.5">{Math.floor(unpaid.paymentPercent)}% paid</p>
        </div>
      )}
      {expiring && (
        <div className={unpaid ? "mt-4 pt-4 border-t border-frost-200" : ""}>
          <Badge tone={expiring.band === "red" ? "danger" : "warning"} icon="clock">
            {expiring.daysRemaining < 0 ? "Expired" : `${expiring.daysRemaining} ${expiring.daysRemaining === 1 ? "day" : "days"} to expiry`}
          </Badge>
          <p className="text-[15px] mt-2">
            {flavourList(expiring.product_names)}
            {user.role !== "customer" && <> for {expiring.customer_name}</>}, order {expiring.order_number}.
          </p>
        </div>
      )}
    </Modal>
  );
}
