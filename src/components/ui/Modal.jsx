import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "./Button";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// How many dialogs are open, so closing an inner one doesn't unlock the page
// behind an outer one, and Escape only closes the one on top.
const stack = [];

// Slides up from the bottom on phones, sits in the middle on bigger screens.
// Keeps keyboard focus inside, closes on Escape or a tap outside unless
// `dismissible` is false.
export default function Modal({
  open = true,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  dismissible = true,
  hideHeader = false,
  z = 100,
  bodyClassName = "",
}) {
  const ref = useRef(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const me = {};
    stack.push(me);
    const opener = document.activeElement;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    const node = ref.current;
    const first = node?.querySelector("[data-autofocus]") || node;
    first?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (stack[stack.length - 1] !== me) return;
      if (e.key === "Escape" && dismissible) {
        e.stopPropagation();
        closeRef.current?.();
        return;
      }
      if (e.key !== "Tab" || !node) return;
      const items = [...node.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const a = items[0];
      const b = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === node)) {
        e.preventDefault();
        b.focus();
      } else if (!e.shiftKey && document.activeElement === b) {
        e.preventDefault();
        a.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      stack.splice(stack.indexOf(me), 1);
      if (stack.length === 0) root.style.overflow = prevOverflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [open, dismissible]);

  if (!open) return null;

  const WIDTH = { sm: "sm:max-w-sm", md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" }[size];

  return createPortal(
    <div className="fixed inset-0 flex items-end sm:items-center justify-center sm:p-6" style={{ zIndex: z }}>
      <div
        className="absolute inset-0 bg-navy-950/60 anim-fade"
        onClick={dismissible ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={`relative bg-white w-full ${WIDTH} max-h-[92dvh] sm:max-h-[88dvh] rounded-t-[20px] sm:rounded-card shadow-float flex flex-col anim-sheet !outline-none focus-visible:!shadow-float overflow-hidden`}
      >
        {!hideHeader && (title || dismissible) && (
          <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
            <div className="min-w-0">
              {title && (
                <h2 id={titleId} className="text-xl sm:text-2xl leading-tight">
                  {title}
                </h2>
              )}
              {description && <p className="text-[15px] text-navy-900/75 mt-1">{description}</p>}
            </div>
            {dismissible && onClose && (
              <IconButton name="x" label="Close" onClick={onClose} className="-mr-2 -mt-1.5 hover:bg-frost-100 text-navy-900/70" />
            )}
          </div>
        )}
        <div className={`overflow-y-auto overscroll-contain px-5 pb-5 ${hideHeader ? "pt-5" : "pt-1"} ${bodyClassName}`}>{children}</div>
        {footer && (
          <div className="border-t border-frost-200 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white">{footer}</div>
        )}
      </div>
    </div>,
    document.body
  );
}

// Replaces window.confirm(): says what will happen and names the action on
// the button.
export function ConfirmModal({ title, children, confirmLabel, cancelLabel = "Go back", danger = false, busy = false, error, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose} size="sm" dismissible={!busy}
      footer={
        <div className="flex gap-2.5">
          <button type="button" data-autofocus={danger || undefined} onClick={onClose} disabled={busy} className="flex-1 min-h-[46px] rounded-ctl border border-frost-300 font-bold text-[15px] hover:border-navy-700 disabled:opacity-50">
            {cancelLabel}
          </button>
          <button
            type="button"
            data-autofocus={!danger || undefined}
            onClick={onConfirm}
            disabled={busy}
            className={`flex-1 min-h-[46px] rounded-ctl font-bold text-[15px] disabled:opacity-50 ${danger ? "bg-status-danger text-white hover:bg-[#94201a]" : "bg-gold-500 text-navy-900 hover:bg-gold-400"}`}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="text-[15px] text-navy-900/80 leading-relaxed">{children}</div>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-status-danger">{error}</p>}
    </Modal>
  );
}
