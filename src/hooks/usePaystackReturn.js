import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { verifyPayment } from "../api/orders";

const EVERY_MS = 4000;
const TRIES = 10;

// Back from Paystack's page (?paystack_ref=...). The address alone proves
// nothing, so the server asks Paystack directly. Bank transfers and USSD can
// take a little while to show, so keep asking for about 40 seconds before
// handing over to the server's own background check.
//
// state: null | "checking" | "paid" | "failed" | "waiting" | "unreachable"
export function usePaystackReturn(onOrder) {
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState(null);

  useEffect(() => {
    const ref = params.get("paystack_ref");
    if (!ref) return undefined;
    let stopped = false;
    let timer;
    setResult({ state: "checking" });

    const finish = (state, order) => {
      setParams({}, { replace: true });
      const payment = order?.payment?.payments?.find((p) => p.paystack_reference === ref);
      setResult({ state, amount: payment ? Number(payment.amount) : null });
    };

    const ask = (n) => {
      verifyPayment(ref)
        .then(({ order, paymentStatus }) => {
          if (stopped) return;
          onOrder(order);
          if (paymentStatus === "successful") finish("paid", order);
          else if (paymentStatus === "failed") finish("failed", order);
          else if (n >= TRIES) finish("waiting", order);
          else timer = setTimeout(() => ask(n + 1), EVERY_MS);
        })
        .catch(() => {
          if (stopped) return;
          if (n >= TRIES) setResult({ state: "unreachable" });
          else timer = setTimeout(() => ask(n + 1), EVERY_MS);
        });
    };
    ask(1);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
    // Runs once, for the reference this page was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return result;
}
