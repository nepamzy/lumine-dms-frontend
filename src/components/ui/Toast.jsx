import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "./Icon";

const ToastContext = createContext(() => {});

const TONE = {
  success: { icon: "check-circle-fill", cls: "text-[#7be29d]" },
  error: { icon: "warning-circle-fill", cls: "text-[#ff9d94]" },
  info: { icon: "info", cls: "text-gold-400" },
};

// Short confirmation that slides up after an action ("Added to your cart").
// Announced to screen readers, goes away by itself. A new one takes the place
// of the last, and on a phone it moves to the top while a pop-up is open.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const show = useCallback(
    (message, { tone = "success", action, duration = 4500 } = {}) => {
      const id = nextId.current++;
      setToasts([{ id, message, tone, action }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  const value = useMemo(() => show, [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="toasts pinned fixed z-[130] flex flex-col items-center gap-2 px-4 pointer-events-none lg:items-end lg:px-8"
        role="status"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const tone = TONE[t.tone] || TONE.info;
          return (
            <div
              key={t.id}
              className="pointer-events-auto anim-toast w-full max-w-md bg-navy-950 text-white rounded-card shadow-float pl-4 pr-2 py-2.5 flex items-center gap-3"
            >
              <Icon name={tone.icon} size={22} className={tone.cls} />
              <p className="flex-1 text-[15px] leading-snug py-1">{t.message}</p>
              {t.action &&
                (t.action.to ? (
                  <Link to={t.action.to} onClick={() => dismiss(t.id)} className="font-bold text-gold-500 text-[15px] px-2 py-2 whitespace-nowrap">
                    {t.action.label}
                  </Link>
                ) : (
                  <button type="button" onClick={() => { t.action.onClick?.(); dismiss(t.id); }} className="font-bold text-gold-500 text-[15px] px-2 py-2 whitespace-nowrap">
                    {t.action.label}
                  </button>
                ))}
              <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)} className="p-2 text-white/60 hover:text-white">
                <Icon name="x" size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
