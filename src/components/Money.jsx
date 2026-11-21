import { usePrivacy, MASK } from "../context/PrivacyContext";

// Renders a naira amount, or a mask when the privacy eye is switched on.
export default function Money({ value }) {
  const { hidden } = usePrivacy();
  if (hidden) return <span aria-label="Amount hidden">₦{MASK}</span>;
  return <>₦{Number(value ?? 0).toLocaleString()}</>;
}
