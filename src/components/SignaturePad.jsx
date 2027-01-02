import { useRef, useState } from "react";

const WIDTH = 600;
const HEIGHT = 200;

// A box to sign in with a finger or a mouse. onChange gets a PNG of the
// signature, or "" while there's not enough of one.
export default function SignaturePad({ onChange }) {
  const canvas = useRef(null);
  const last = useRef(null);
  const length = useRef(0);
  const [used, setUsed] = useState(false);

  const point = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return [((e.clientX - r.left) * WIDTH) / r.width, ((e.clientY - r.top) * HEIGHT) / r.height];
  };
  const draw = (from, to) => {
    const ctx = canvas.current.getContext("2d");
    ctx.strokeStyle = "#0A2357";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
  };
  const down = (e) => {
    e.preventDefault();
    canvas.current.setPointerCapture(e.pointerId);
    last.current = point(e);
    setUsed(true);
  };
  const move = (e) => {
    if (!last.current) return;
    const next = point(e);
    draw(last.current, next);
    length.current += Math.hypot(next[0] - last.current[0], next[1] - last.current[1]);
    last.current = next;
  };
  const up = () => {
    if (!last.current) return;
    last.current = null;
    // A dot or a slip isn't a signature.
    onChange(length.current > 80 ? canvas.current.toDataURL("image/png") : "");
  };
  const clear = () => {
    canvas.current.getContext("2d").clearRect(0, 0, WIDTH, HEIGHT);
    length.current = 0;
    setUsed(false);
    onChange("");
  };

  return (
    <div>
      <canvas
        ref={canvas}
        width={WIDTH}
        height={HEIGHT}
        role="img"
        aria-label="Signature box. Sign with your finger or mouse."
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="w-full rounded-ctl border-2 border-dashed border-frost-300 bg-[#fff] touch-none cursor-crosshair"
        style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-navy-900/70">Sign inside the box</p>
        <button type="button" onClick={clear} disabled={!used} className="link text-[15px] min-h-[44px] disabled:opacity-40">Clear</button>
      </div>
    </div>
  );
}
