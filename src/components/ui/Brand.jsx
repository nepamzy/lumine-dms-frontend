import { COW_PATH, COW_VIEWBOX, WORDMARK_PATH, WORDMARK_VIEWBOX } from "./brandPaths";

export function Cow({ className = "", ...rest }) {
  return (
    <svg viewBox={COW_VIEWBOX} fill="currentColor" className={className} aria-hidden="true" {...rest}>
      <path fillRule="evenodd" d={COW_PATH} />
    </svg>
  );
}

export function Wordmark({ className = "", title = "Lumine", style }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} fill="currentColor" className={className} style={style} role="img" aria-label={title}>
      <path fillRule="evenodd" d={WORDMARK_PATH} />
    </svg>
  );
}

// The round cow badge from the top of the label.
export function Roundel({ size = 40, className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full bg-white text-navy-900 border-navy-900 shrink-0 ${className}`}
      style={{ width: size, height: size, borderWidth: Math.max(2, Math.round(size * 0.085)) }}
    >
      <Cow style={{ width: "76%" }} />
    </span>
  );
}

export function Logo({ onDark = false, size = 40 }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Roundel size={size} className={onDark ? "ring-2 ring-white/25" : ""} />
      <Wordmark className={`w-auto shrink-0 ${onDark ? "text-white" : "text-navy-900"}`} style={{ height: Math.round(size * 0.62) }} />
    </span>
  );
}
