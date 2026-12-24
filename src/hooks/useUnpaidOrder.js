import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { listMyOrders } from "../api/orders";

// The buyer's own order that still has money owing, if there is one. The
// server refuses a new order until earlier ones are fully paid, so people
// should hear that before they fill in a checkout, not after.
//   buyerId: whose orders to look at (yourself, or the person you order for).
export function useUnpaidOrder(buyerId) {
  const { user } = useAuth();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    let live = true;
    setOrder(null);
    if (!user || !buyerId) return undefined;
    listMyOrders()
      .then((rows) => {
        if (!live) return;
        const owing = rows
          .filter((o) => o.customer_id === buyerId && o.status !== "cancelled" && o.paymentPercent < 100)
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        setOrder(owing[0] || null);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [user, buyerId]);

  return order;
}
