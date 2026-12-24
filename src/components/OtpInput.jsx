import { useEffect, useRef, useState } from "react";
import { Icon } from "./ui";

const LENGTH = 6;
const EMPTY = Array(LENGTH).fill("");

// Six boxes for the code. It goes off by itself when the last digit is in, and
// a pasted code fills every box.
//   status: idle | verifying | success | error (the page puts it back to idle)
//   first: digits to start with, when the code came in a link
export default function OtpInput({ status = "idle", onComplete, resetKey, first }) {
  const [digits, setDigits] = useState(EMPTY);
  const boxes = useRef([]);
  const focus = (i) => boxes.current[Math.max(0, Math.min(i, LENGTH - 1))]?.focus();

  useEffect(() => {
    setDigits(EMPTY);
    focus(0);
  }, [resetKey]);

  // Puts digits in from box `at` on, then sends the code or moves along.
  const put = (at, text) => {
    const next = [...digits];
    let i = at;
    for (const ch of text) {
      if (i >= LENGTH) break;
      next[i++] = ch;
    }
    setDigits(next);
    if (next.every(Boolean)) onComplete(next.join(""));
    else focus(i);
  };

  useEffect(() => {
    if (first) put(0, first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = (i, raw) => {
    const typed = raw.replace(/\D/g, "");
    if (!typed) setDigits((d) => d.map((v, at) => (at === i ? "" : v)));
    else put(i, typed.length > 1 && typed[0] === digits[i] ? typed.slice(1) : typed);
  };
  const keyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i]) focus(i - 1);
    if (e.key === "ArrowLeft") focus(i - 1);
    if (e.key === "ArrowRight") focus(i + 1);
  };
  const paste = (e) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!text) return;
    e.preventDefault();
    put(0, text);
  };

  const look = {
    idle: "border-frost-300 bg-white focus:border-navy-700",
    verifying: "border-gold-500 bg-gold-100",
    success: "border-status-success bg-status-success-soft text-status-success",
    error: "border-status-danger bg-status-danger-soft text-status-danger otp-shake",
  }[status];

  return (
    <div role="group" aria-label="6-digit code">
      <div className="grid grid-cols-6 gap-2 sm:gap-2.5" onPaste={paste}>
        {digits.map((digit, i) => (
          <div key={i} className="otp-flip" data-status={status} style={{ animationDelay: `${i * 60}ms` }}>
            <input
              ref={(el) => { boxes.current[i] = el; }}
              value={digit}
              onChange={(e) => change(i, e.target.value)}
              onKeyDown={(e) => keyDown(i, e)}
              onFocus={(e) => e.target.select()}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              disabled={status === "verifying" || status === "success"}
              aria-label={`Digit ${i + 1} of ${LENGTH}`}
              className={`price w-full h-16 text-center text-3xl rounded-ctl border-2 transition-colors duration-300 disabled:opacity-100 ${look}`}
            />
          </div>
        ))}
      </div>
      {status === "success" && (
        <div className="flex justify-center mt-5 otp-pop-in">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-status-success text-white"><Icon name="check" size={26} /></span>
        </div>
      )}
    </div>
  );
}
