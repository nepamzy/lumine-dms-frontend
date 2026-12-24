import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { listMyOrders } from "../../api/orders";
import { useOrderAgain } from "../../hooks/useOrderAgain";
import Money from "../Money";
import { Button, Skeleton } from "../ui";

const day = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

// For people who already buy from us: the one thing they most likely came to
// do, ready at the top of the page. Pay what's left, or repeat the last order.
export default function WelcomeStrip() {
  const { user } = useAuth();
  const [mine, setMine] = useState(null);
  const { orderAgain, busyId, ready } = useOrderAgain();

  useEffect(() => {
    let live = true;
    if (user.role === "admin") {
      setMine([]);
      return undefined;
    }
    listMyOrders()
      .then((rows) => live && setMine(rows.filter((o) => o.customer_id === user.id && o.status !== "cancelled")))
      .catch(() => live && setMine([]));
    return () => {
      live = false;
    };
  }, [user.id, user.role]);

  const first = (user.full_name || "").trim().split(/\s+/)[0];
  const owing = mine?.filter((o) => o.paymentPercent < 100).sort((a, b) => new Date(a.created_at) - new Date(b.created_at))[0];
  const last = mine?.[0];

  let text;
  let action;
  if (user.role === "admin") {
    text = "You're signed in as admin.";
    action = <Button to="/admin" size="sm">Open dashboard</Button>;
  } else if (mine === null) {
    text = <Skeleton className="h-5 w-52 inline-block align-middle" />;
    action = <Skeleton className="h-[38px] w-28 !rounded-ctl" />;
  } else if (owing) {
    text = (
      <>
        <span className="tnum">{owing.order_number}</span> is {owing.paymentPercent.toFixed(0)}% paid.{" "}
        <strong className="whitespace-nowrap">
          <Money value={Math.max(0, Number(owing.total_amount) - Number(owing.paid_amount))} /> left.
        </strong>
      </>
    );
    action = <Button to={`/orders/${owing.id}?pay=1`} size="sm">Pay now</Button>;
  } else if (last) {
    text = <>Your last order was on {day(last.created_at)}.</>;
    action = (
      <Button size="sm" icon="repeat" loading={busyId === last.id} disabled={!ready} onClick={() => orderAgain(last.id)}>
        Order it again
      </Button>
    );
  } else {
    text = "Your first order can be as small as a quarter pack.";
    action = <Button to="/catalog" size="sm">Start an order</Button>;
  }

  return (
    <div className="bg-white border-b border-frost-200">
      <div className="max-w-page mx-auto px-5 sm:px-6 min-h-[68px] py-3 flex items-center justify-between gap-4">
        <p className="text-[15px] sm:text-base leading-snug">
          {first && <strong className="block sm:inline">Hello, {first}. </strong>}
          {text}
        </p>
        <div className="shrink-0">{action}</div>
      </div>
    </div>
  );
}
