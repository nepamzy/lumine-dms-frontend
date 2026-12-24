import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { Icon } from "../ui";

// Makes it impossible to miss that this cart is for somebody else, and gives a
// way out of it.
export default function OrderingFor() {
  const { user } = useAuth();
  const { forCustomer, setForCustomer } = useCart();
  if (!user || !forCustomer) return null;
  return (
    <div className="rounded-card bg-gold-200 px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <Icon name="user-circle" size={26} />
      <p className="flex-1 min-w-[12rem] text-[15px] sm:text-base">
        {forCustomer.kind === "distributor" ? "Placing a restock order for " : "Ordering for "}
        <strong>{forCustomer.name}</strong>
      </p>
      <button type="button" onClick={() => setForCustomer(null)} className="font-bold text-[15px] underline underline-offset-4 min-h-[44px]">
        {user.role === "admin" ? "Stop" : "Order for myself instead"}
      </button>
    </div>
  );
}
