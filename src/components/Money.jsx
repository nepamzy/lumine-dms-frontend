import { usePrivacy, MASK } from "../context/PrivacyContext";
import { naira } from "../utils/naira";

// A naira amount, or a mask when the privacy eye is switched on. `whole`
// drops stray kobo, for totals added up from many orders.
export default function Money({ value, whole = false }) {
  const { hidden } = usePrivacy();
  if (hidden) return <span aria-label="Amount hidden">₦{MASK}</span>;
  return <>{naira(whole ? Math.round(Number(value || 0)) : value)}</>;
}
