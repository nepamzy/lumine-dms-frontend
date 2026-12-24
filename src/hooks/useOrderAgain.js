import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useCatalogue } from "./useCatalogue";
import { linesFromOrder } from "../utils/reorder";
import { apiErrorMessage } from "../utils/apiError";
import { useToast } from "../components/ui";

// One tap puts a past order back in the cart and opens the cart to check it.
export function useOrderAgain() {
  const { products } = useCatalogue();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const toast = useToast();
  const [busyId, setBusyId] = useState(null);

  const orderAgain = async (orderId) => {
    setBusyId(orderId);
    try {
      const { lines, missing } = await linesFromOrder(orderId, products);
      if (lines.length === 0) {
        toast(missing.length ? `Not available right now: ${missing.join(", ")}` : "There was nothing in that order to add.", { tone: "error" });
        return;
      }
      lines.forEach((l) => addItem(l.variant, l.productName, l.quantity));
      toast(missing.length ? `Added, except ${missing.join(", ")}, which isn't available right now` : "Same order is in your cart", {
        tone: missing.length ? "info" : "success",
        duration: missing.length ? 8000 : 4500,
      });
      navigate("/cart");
    } catch (err) {
      toast(apiErrorMessage(err, "Couldn't open that order. Please try again."), { tone: "error" });
    } finally {
      setBusyId(null);
    }
  };

  return { orderAgain, busyId, ready: Boolean(products) };
}
