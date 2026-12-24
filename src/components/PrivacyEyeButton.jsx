import { usePrivacy } from "../context/PrivacyContext";
import { IconButton } from "./ui/Button";

// The "eye": hides or shows every money figure across the app, for when
// somebody is looking over your shoulder.
export default function PrivacyEyeButton({ className = "" }) {
  const { hidden, toggle } = usePrivacy();
  return (
    <IconButton
      name={hidden ? "eye-slash" : "eye"}
      label={hidden ? "Show money values" : "Hide money values"}
      aria-pressed={hidden}
      onClick={toggle}
      size={44}
      iconSize={22}
      className={`${hidden ? "bg-gold-200 text-navy-900" : "text-navy-900 hover:bg-frost-100"} ${className}`}
    />
  );
}
