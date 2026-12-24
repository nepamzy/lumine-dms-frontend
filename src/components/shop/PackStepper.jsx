import { useEffect, useRef, useState } from "react";
import Icon from "../ui/Icon";
import { packsText } from "../../utils/pricing";

// Quantity in packs, moving a quarter at a time (nothing smaller can be
// ordered). Tap the number to type a big order instead of tapping + 40 times.
export default function PackStepper({ quarters, onChange, min = 1, max = 4000, size = "md", label = "Quantity", className = "" }) {
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const input = useRef(null);

  useEffect(() => {
    if (typing) input.current?.select();
  }, [typing]);

  const commit = () => {
    const n = parseFloat(String(text).replace(",", "."));
    if (Number.isFinite(n) && n >= 0) onChange(Math.max(min, Math.min(max, Math.round(n * 4))));
    setTyping(false);
  };

  const box = size === "sm" ? "w-10 h-10" : "w-12 h-12";
  const mid = size === "sm" ? "min-w-[5.4rem] h-10 text-[15px]" : "min-w-[7rem] h-12 text-lg";

  return (
    <div role="group" aria-label={label} className={`inline-flex items-center rounded-ctl border border-frost-300 bg-white ${className}`}>
      <button
        type="button"
        aria-label="A quarter pack less"
        disabled={quarters <= min}
        onClick={() => onChange(Math.max(min, quarters - 1))}
        className={`${box} inline-flex items-center justify-center text-navy-900 disabled:text-navy-900/25 rounded-l-ctl hover:enabled:bg-frost-100`}
      >
        <Icon name="minus" size={18} />
      </button>
      {typing ? (
        <input
          ref={input}
          type="text"
          inputMode="decimal"
          aria-label="Number of packs"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); commit(); }
            if (e.key === "Escape") { e.stopPropagation(); setTyping(false); }
          }}
          className={`${mid} w-0 flex-1 text-center font-bold tnum bg-gold-100 border-x border-frost-300 !outline-none`}
        />
      ) : (
        <button
          type="button"
          title="Tap to type a number of packs"
          onClick={() => { setText(String(quarters / 4)); setTyping(true); }}
          className={`${mid} flex-1 px-2 text-center font-bold tnum border-x border-frost-300 hover:bg-frost-50`}
        >
          <span aria-live="polite">{packsText(quarters / 4)}</span>
        </button>
      )}
      <button
        type="button"
        aria-label="A quarter pack more"
        disabled={quarters >= max}
        onClick={() => onChange(Math.min(max, quarters + 1))}
        className={`${box} inline-flex items-center justify-center text-navy-900 disabled:text-navy-900/25 rounded-r-ctl hover:enabled:bg-frost-100`}
      >
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}
