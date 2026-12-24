export function naira(n) {
  const v = Math.round(Number(n || 0) * 100) / 100;
  return `₦${v.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
}
