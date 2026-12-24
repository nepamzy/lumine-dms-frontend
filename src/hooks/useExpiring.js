import { listExpiringOrders } from "../api/orders";
import useLoad from "./useLoad";

// Orders that have left us and how long their yoghurt has. `soon` leaves out
// the green ones: more than 40 of their 50 days left isn't news.
export default function useExpiring() {
  const load = useLoad(listExpiringOrders);
  const soon = (load.data || []).filter((r) => r.band !== "green").sort((a, b) => a.daysRemaining - b.daysRemaining);
  return { ...load, soon, urgent: soon.some((r) => r.band === "red") };
}
