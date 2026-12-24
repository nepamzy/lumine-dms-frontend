// Everything that depends on which flavour a product is: its shelf colours,
// its cap colour and the name we show people. The product names in the
// database are typed by hand ("FULL CREAM", "SUGAR-FREE"), so match loosely.
export const FLAVOURS = {
  full: {
    key: "full",
    name: "Full Cream",
    field: "radial-gradient(110% 100% at 50% 100%, #2a5fd6 0%, #17409f 42%, #0d2a72 74%, #0a2357 100%)",
    solid: "#0A2357",
    tint: "#E3EBFB",
    cap: ["#2340c0", "#5d78ea", "#13237a"],
  },
  lite: {
    key: "lite",
    name: "Lite",
    field: "radial-gradient(110% 100% at 50% 100%, #5fb6f6 0%, #2b8fde 42%, #1069b8 76%, #0b569b 100%)",
    solid: "#0D5BA6",
    tint: "#E0F0FD",
    cap: ["#f1f5fa", "#ffffff", "#c3cfdd"],
  },
  sf: {
    key: "sf",
    name: "Sugar Free",
    field: "radial-gradient(110% 100% at 50% 100%, #3fa95c 0%, #1f7f39 42%, #125c28 76%, #0c481d 100%)",
    solid: "#17652B",
    tint: "#E1F3E6",
    cap: ["#1c8a35", "#4cc069", "#0d541d"],
  },
  plain: {
    key: "plain",
    name: "",
    field: "radial-gradient(110% 100% at 50% 100%, #8ea2ce 0%, #6278ab 42%, #40548a 76%, #2c3d6e 100%)",
    solid: "#465680",
    tint: "#E9EDF6",
    cap: ["#d99a2b", "#f6cd78", "#93610f"],
  },
};

export function flavourKey(name = "") {
  const n = String(name).toLowerCase().replace(/[^a-z]/g, "");
  if (n.includes("sugarfree")) return "sf";
  if (n.includes("lite")) return "lite";
  if (n.includes("fullcream")) return "full";
  return "plain";
}

export function flavourOf(name) {
  return FLAVOURS[flavourKey(name)];
}

// "FULL CREAM" -> "Full Cream". Unknown products keep their own words.
export function prettyName(name = "") {
  const f = flavourOf(name);
  if (f.name) return f.name;
  const s = String(name).trim();
  if (s !== s.toUpperCase()) return s;
  return s.toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
}

// "FULL CREAM, LITE" -> "Full Cream and Lite"
export function flavourList(names) {
  const list = String(names || "").split(",").map((n) => prettyName(n.trim())).filter(Boolean);
  return list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0] || "";
}

export const SIZE_ORDER = ["35cl", "50cl", "1L"];
export function sizeLabel(size) {
  return size === "1L" ? "1 litre" : size;
}
export function bySize(a, b) {
  const i = SIZE_ORDER.indexOf(a.size);
  const j = SIZE_ORDER.indexOf(b.size);
  return (i < 0 ? 99 : i) - (j < 0 ? 99 : j);
}

// Shelf order: Full Cream, Lite, Sugar Free, then anything new.
const FLAVOUR_ORDER = ["full", "lite", "sf", "plain"];
export function byFlavour(a, b) {
  return FLAVOUR_ORDER.indexOf(flavourKey(a.name)) - FLAVOUR_ORDER.indexOf(flavourKey(b.name)) || a.name.localeCompare(b.name);
}
