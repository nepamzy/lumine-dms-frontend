import { ICON_PATHS } from "./iconPaths";

// Decorative by default (hidden from screen readers). Pass `label` when the
// icon is the only thing explaining a control.
export default function Icon({ name, size = 20, className = "", label }) {
  const d = ICON_PATHS[name];
  if (!d) return null;
  return (
    <svg
      viewBox="0 0 256 256"
      width={size}
      height={size}
      fill="currentColor"
      className={`shrink-0 ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={d} />
    </svg>
  );
}
