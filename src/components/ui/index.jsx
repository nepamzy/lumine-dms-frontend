import { useId } from "react";
import Icon from "./Icon";
import Button, { IconButton } from "./Button";
import Modal, { ConfirmModal } from "./Modal";
import { useToast } from "./Toast";

export { Icon, Button, IconButton, Modal, ConfirmModal, useToast };

const BADGE = {
  neutral: "bg-frost-100 text-navy-900/80",
  info: "bg-status-info-soft text-status-info",
  success: "bg-status-success-soft text-status-success",
  warning: "bg-status-warning-soft text-status-warning",
  danger: "bg-status-danger-soft text-status-danger",
  gold: "bg-gold-200 text-gold-700",
  navy: "bg-navy-900 text-white",
};

export function Badge({ tone = "neutral", icon, className = "", children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[13px] font-semibold whitespace-nowrap ${BADGE[tone]} ${className}`}>
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}

const NOTICE = {
  info: { cls: "bg-status-info-soft text-navy-900", icon: "info", ic: "text-status-info" },
  success: { cls: "bg-status-success-soft text-navy-900", icon: "check-circle", ic: "text-status-success" },
  warning: { cls: "bg-status-warning-soft text-navy-900", icon: "warning-circle", ic: "text-status-warning" },
  danger: { cls: "bg-status-danger-soft text-navy-900", icon: "warning-circle", ic: "text-status-danger" },
  gold: { cls: "bg-gold-100 text-navy-900", icon: "info", ic: "text-gold-700" },
};

export function Notice({ tone = "info", icon, title, children, action, className = "", role }) {
  const n = NOTICE[tone];
  return (
    <div role={role || (tone === "danger" ? "alert" : undefined)} className={`rounded-card px-4 py-3.5 flex gap-3 text-[15px] leading-relaxed ${n.cls} ${className}`}>
      <Icon name={icon || n.icon} size={22} className={`mt-0.5 ${n.ic}`} />
      <div className="flex-1 min-w-0">
        {title && <p className="font-bold">{title}</p>}
        {children}
        {action && <div className="mt-2.5">{action}</div>}
      </div>
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return <span aria-hidden="true" className={`skeleton block ${className}`} />;
}

export function SkeletonRows({ rows = 3, className = "h-20" }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={`${className} !rounded-card`} />
      ))}
    </div>
  );
}

export function EmptyState({ icon = "package", title, children, action }) {
  return (
    <div className="panel px-6 py-10 text-center">
      <span className="inline-flex w-14 h-14 rounded-full bg-frost-100 text-navy-700 items-center justify-center mb-3">
        <Icon name={icon} size={28} />
      </span>
      <h3 className="text-xl">{title}</h3>
      {children && <p className="text-[15px] text-navy-900/75 mt-1.5 max-w-sm mx-auto">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

// Label + control + hint/error, wired together for screen readers.
export function Field({ label, hint, error, optional = false, children, className = "" }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const control = typeof children === "function" ? children({ id, "aria-describedby": hint || error ? hintId : undefined, "aria-invalid": error ? "true" : undefined }) : children;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={typeof children === "function" ? id : undefined} className="block text-[15px] font-semibold mb-1.5">
          {label}
          {optional && <span className="font-normal text-navy-900/70"> (optional)</span>}
        </label>
      )}
      {control}
      {(error || hint) && (
        <p id={hintId} role={error ? "alert" : undefined} className={`text-sm mt-1.5 ${error ? "text-status-danger font-semibold" : "text-navy-900/70"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function PageTitle({ title, children, actions, className = "" }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-6 ${className}`}>
      <div className="min-w-0">
        <h1 className="text-[1.9rem] sm:text-4xl leading-[1.05]">{title}</h1>
        {children && <p className="text-[15px] sm:text-base text-navy-900/75 mt-2 max-w-prose">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ title, children, actions, className = "" }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-3 ${className}`}>
      <div className="min-w-0">
        <h2 className="text-xl sm:text-[1.35rem] leading-tight">{title}</h2>
        {children && <p className="text-[15px] text-navy-900/70 mt-0.5">{children}</p>}
      </div>
      {actions}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = "Search", label, autoFocus = false, className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <Icon name="magnifying-glass" size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-900/50 pointer-events-none" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label || placeholder}
        data-autofocus={autoFocus || undefined}
        className="input !pl-11"
      />
    </div>
  );
}

// A row of buttons where one is on. Used for sizes, views and filters.
export function Segmented({ options, value, onChange, label, className = "", size = "md" }) {
  return (
    <div role="group" aria-label={label} className={`inline-flex bg-frost-100 rounded-ctl p-1 gap-1 ${className}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={`flex-1 rounded-[7px] font-semibold whitespace-nowrap transition-colors inline-flex items-center justify-center gap-1.5 ${
              size === "sm" ? "text-sm px-3 min-h-[42px] lg:min-h-[36px]" : "text-[15px] px-3.5 min-h-[42px]"
            } ${on ? "bg-white text-navy-900 shadow-[0_1px_3px_rgba(5,20,58,0.18)]" : "text-navy-900/70 hover:text-navy-900"}`}
          >
            {o.icon && <Icon name={o.icon} size={18} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// On or off, straight away. `label` says what it controls.
export function Switch({ on, onChange, label, busy = false, className = "" }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} aria-busy={busy || undefined} disabled={busy} onClick={() => onChange(!on)}
      className={`shrink-0 inline-flex items-center justify-center min-w-[56px] min-h-[44px] rounded-ctl disabled:opacity-60 ${className}`}>
      <span className={`relative w-[52px] h-[30px] rounded-full transition-colors ${on ? "bg-status-success" : "bg-frost-400"}`}>
        <span className={`absolute top-[3px] left-[3px] w-6 h-6 rounded-full bg-[#fff] shadow-[0_1px_3px_rgba(5,20,58,0.35)] transition-transform ${on ? "translate-x-[22px]" : ""}`} />
      </span>
    </button>
  );
}

// One number with its name. `onClick` turns it into a shortcut.
export function Stat({ label, value, hint, icon, tone = "plain", onClick, className = "" }) {
  const tones = {
    plain: "bg-white border-frost-200",
    navy: "bg-navy-900 text-white border-navy-900",
    warning: "bg-status-warning-soft border-transparent",
    danger: "bg-status-danger-soft border-transparent",
    success: "bg-status-success-soft border-transparent",
  };
  const El = onClick ? "button" : "div";
  return (
    <El
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`border rounded-card p-4 text-left ${tones[tone]} ${onClick ? "hover:border-navy-700 transition-colors" : ""} ${className}`}
    >
      <p className={`text-sm font-semibold flex items-center gap-1.5 ${tone === "navy" ? "text-white/80" : "text-navy-900/75"}`}>
        {icon && <Icon name={icon} size={17} />}
        {label}
      </p>
      <div className="price text-[1.7rem] sm:text-[1.9rem] leading-tight mt-1 break-words">{value}</div>
      {hint && <p className={`text-sm mt-0.5 ${tone === "navy" ? "text-white/75" : "text-navy-900/70"}`}>{hint}</p>}
    </El>
  );
}

export function ProgressBar({ percent, tone, className = "", label }) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0));
  const color = tone || (p >= 100 ? "bg-status-success" : p >= 70 ? "bg-gold-500" : "bg-status-danger");
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(p)}
      aria-label={label || "Progress"}
      className={`h-2.5 rounded-full bg-frost-200 overflow-hidden ${className}`}
    >
      <div className={`h-full rounded-full ${color}`} style={{ width: `${p}%` }} />
    </div>
  );
}
