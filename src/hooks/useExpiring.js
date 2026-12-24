import { listExpiringOrders } from "../api/orders";
import { worthWarning } from "../utils/expiry";
import useLoad from "./useLoad";

// Orders that have left us and how long their yoghurt has. `soon` is only the
// ones worth a warning.
export default function useExpiring() {
  const load = useLoad(listExpiringOrders);
  const soon = worthWarning(load.data);
  return { ...load, soon, urgent: soon.some((r) => r.band === "red") };
}
