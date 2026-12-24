import { Link } from "react-router-dom";
import Icon from "./Icon";

const BASE =
  "inline-flex items-center justify-center gap-2 font-bold rounded-ctl transition-[background-color,border-color,transform,color] duration-150 active:translate-y-px disabled:opacity-50 disabled:active:translate-y-0 text-center select-none";

const VARIANTS = {
  // The one gold button per screen: the thing we want people to do.
  primary: "bg-gold-500 text-navy-900 hover:bg-gold-400 shadow-[inset_0_-2px_0_rgba(10,35,87,0.16)]",
  navy: "bg-navy-900 text-white hover:bg-navy-700",
  outline: "bg-white text-navy-900 border border-frost-300 hover:border-navy-700 hover:text-navy-700",
  quiet: "bg-frost-100 text-navy-900 hover:bg-frost-200",
  ghost: "text-navy-700 hover:bg-frost-100",
  danger: "bg-status-danger text-white hover:bg-[#94201a]",
  "danger-outline": "bg-white text-status-danger border border-status-danger/35 hover:bg-status-danger-soft",
  success: "bg-status-success text-white hover:bg-[#125b2f]",
  "on-dark": "bg-white/10 text-white border border-white/25 hover:bg-white/20",
};

const SIZES = {
  sm: "text-sm px-3 min-h-[44px] lg:min-h-[38px]",
  md: "text-[15px] px-4 min-h-[46px]",
  lg: "text-base sm:text-lg px-6 min-h-[54px]",
};

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="w-4 h-4 rounded-full border-2 border-current border-r-transparent animate-spin"
    />
  );
}

export default function Button({
  variant = "primary",
  size = "md",
  to,
  href,
  icon,
  iconRight,
  loading = false,
  full = false,
  className = "",
  children,
  disabled,
  type,
  ...rest
}) {
  const cls = `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${full ? "w-full" : ""} ${className}`;
  const inner = (
    <>
      {loading ? <Spinner /> : icon ? <Icon name={icon} size={size === "sm" ? 16 : 20} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={size === "sm" ? 16 : 20} /> : null}
    </>
  );
  if (to) return <Link to={to} className={cls} {...rest}>{inner}</Link>;
  if (href) return <a href={href} className={cls} {...rest}>{inner}</a>;
  return (
    <button type={type || "button"} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {inner}
    </button>
  );
}

export function IconButton({ name, label, size = 40, iconSize = 20, className = "", ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center rounded-ctl transition-colors disabled:opacity-40 ${className}`}
      style={{ width: size, height: size }}
      {...rest}
    >
      <Icon name={name} size={iconSize} />
    </button>
  );
}
