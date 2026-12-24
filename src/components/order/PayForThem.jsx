import { useState } from "react";
import { Button } from "../ui";
import RemindSheet from "../dash/RemindSheet";
import PayForm from "./PayForm";

// A sales rep or distributor looking at a customer's unpaid order. Customers
// they registered themselves have no sign-in, so they can pay for those here.
// Everyone else pays from their own account, and gets a reminder instead.
export default function PayForThem({ order, remaining }) {
  const [paying, setPaying] = useState(false);
  const [reminding, setReminding] = useState(false);
  const customer = { id: order.customer_id, full_name: order.customer_name, phone: order.customer_phone, email: order.customer_email };

  return (
    <div className="flex flex-col gap-3">
      <Button full size="lg" icon="bell" variant={paying ? "outline" : "primary"} onClick={() => setReminding(true)}>Remind them to pay</Button>
      {paying ? (
        <div className="pt-4 border-t border-frost-200"><PayForm order={order} remaining={remaining} forThem /></div>
      ) : (
        <>
          <Button full variant="outline" onClick={() => setPaying(true)}>Pay for this customer</Button>
          <p className="text-sm text-navy-900/70">You can pay for customers you registered yourself. Anyone with their own sign-in pays from their account.</p>
        </>
      )}
      {reminding && (
        <RemindSheet
          customer={customer}
          order={{ id: order.id, order_number: order.order_number, owed: remaining, canSignIn: order.placed_by_user_id === order.customer_id }}
          onClose={() => setReminding(false)}
        />
      )}
    </div>
  );
}
