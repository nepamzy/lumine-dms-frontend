import { flavourKey, prettyName, sizeLabel } from "../../utils/flavours";

const FILES = import.meta.glob("../../assets/bottles/*.webp", { eager: true, import: "default", query: "?url" });
const url = (key, size, small) => FILES[`../../assets/bottles/${key}-${size}${small ? "-s" : ""}.webp`];

// Real proportions in centimetres, so a 1 litre stands taller than a 35cl
// wherever bottles are shown side by side.
export const BOTTLE_CM = {
  "35cl": { w: 6.4, h: 17.34 },
  "50cl": { w: 6.81, h: 20.4 },
  "1L": { w: 8.19, h: 26.53 },
};

export function bottleSrc(name, size, small = false) {
  const s = BOTTLE_CM[size] ? size : "50cl";
  return url(flavourKey(name), s, small) || url("plain", s, small);
}

// `cm` = pixels per centimetre. Use it on shelves so sizes stay in scale.
export default function Bottle({ name, size, image, cm, small = false, className = "", eager = false, alt, style }) {
  const d = BOTTLE_CM[size] || BOTTLE_CM["50cl"];
  const src = image || bottleSrc(name, size, small);
  const label = alt ?? `Lumine ${prettyName(name)} yoghurt, ${sizeLabel(size)} bottle`;
  return (
    <img
      src={src}
      alt={label}
      width={Math.round(d.w * 32)}
      height={Math.round(d.h * 32)}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable="false"
      className={`select-none object-contain object-bottom ${className}`}
      style={cm ? { width: `calc(${d.w} * ${cm})`, height: `calc(${d.h} * ${cm})`, ...style } : style}
    />
  );
}
