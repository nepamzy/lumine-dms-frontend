import { useEffect } from "react";
import { naira, packsText } from "../../utils/pricing";

// Total and main button, always in reach just above the phone's tab bar.
export default function StickyBar({ packs, total, note, children, className = "" }) {
  // Tells the pop-up messages to sit above this bar instead of on top of it.
  const phoneOnly = className.includes("lg:hidden");
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.bar = phoneOnly ? "phone" : "all";
    return () => {
      delete root.dataset.bar;
    };
  }, [phoneOnly]);

  return (
    <>
      {/* Keeps the bar from covering the end of the page. */}
      <div aria-hidden="true" className={`h-24 ${className}`} />
      <div className={`no-print pinned fixed z-30 px-3 sm:px-6 pb-3 pointer-events-none ${className}`} style={{ bottom: "var(--tabbar)" }}>
        <div className="pointer-events-auto max-w-2xl mx-auto bg-navy-950 text-white rounded-card shadow-float pl-5 pr-3 py-3 flex items-center gap-4 anim-toast">
          <p className="flex-1 min-w-0">
            <span className="price block text-2xl leading-none">
              {naira(Math.round(total))}
            </span>
            <span className="block text-[14px] text-white/80 mt-1 truncate">{note || packsText(packs)}</span>
          </p>
          {children}
        </div>
      </div>
    </>
  );
}
